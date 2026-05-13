"""
骨骼绑定核心服务
使用 Distance-based Weighting（基于骨骼距离的权重分配算法）
流程：
  1. 用 trimesh 解析模型文件，获取顶点坐标
  2. 读取或生成骨骼关节位置
  3. 对每个顶点计算到各关节的 Inverse Distance Weight
  4. 归一化权重（各骨骼权重之和=1）
  5. 将权重写入 glTF skin 数据，输出 .glb 文件
"""
import os
import json
import struct
import base64
import tempfile
from pathlib import Path
from typing import Callable

import numpy as np
import trimesh
from loguru import logger


# ─────────── 预设骨架关节位置（标准化比例坐标，相对于模型包围盒）───────────
PRESET_JOINTS = {
    "humanoid": {
        "骨盆": [0.5, 0.0, 0.5],
        "脊椎_下": [0.5, 0.2, 0.5],
        "脊椎_中": [0.5, 0.4, 0.5],
        "脊椎_上": [0.5, 0.55, 0.5],
        "头部": [0.5, 0.9, 0.5],
        "左肩": [0.25, 0.55, 0.5],
        "左肘": [0.1, 0.4, 0.5],
        "左腕": [0.05, 0.25, 0.5],
        "右肩": [0.75, 0.55, 0.5],
        "右肘": [0.9, 0.4, 0.5],
        "右腕": [0.95, 0.25, 0.5],
        "左髋": [0.35, 0.0, 0.5],
        "左膝": [0.35, -0.3, 0.5],
        "左踝": [0.35, -0.6, 0.5],
        "右髋": [0.65, 0.0, 0.5],
        "右膝": [0.65, -0.3, 0.5],
        "右踝": [0.65, -0.6, 0.5],
    },
    "quadruped": {
        "骨盆": [0.5, 0.5, 0.5],
        "脊椎_后": [0.5, 0.5, 0.3],
        "脊椎_前": [0.5, 0.5, 0.7],
        "头部": [0.5, 0.6, 0.95],
        "左前肩": [0.25, 0.5, 0.75],
        "左前肘": [0.2, 0.3, 0.75],
        "左前腕": [0.2, 0.1, 0.75],
        "右前肩": [0.75, 0.5, 0.75],
        "右前肘": [0.8, 0.3, 0.75],
        "右前腕": [0.8, 0.1, 0.75],
        "左后髋": [0.25, 0.5, 0.25],
        "左后膝": [0.2, 0.3, 0.25],
        "左后踝": [0.2, 0.1, 0.25],
        "右后髋": [0.75, 0.5, 0.25],
        "右后膝": [0.8, 0.3, 0.25],
        "右后踝": [0.8, 0.1, 0.25],
    },
    "hand": {
        "腕部": [0.5, 0.0, 0.5],
        "拇指_根": [0.1, 0.15, 0.5],
        "拇指_中": [0.05, 0.3, 0.5],
        "拇指_尖": [0.02, 0.45, 0.5],
        "食指_根": [0.25, 0.2, 0.5],
        "食指_中": [0.22, 0.5, 0.5],
        "食指_尖": [0.2, 0.8, 0.5],
        "中指_根": [0.45, 0.2, 0.5],
        "中指_中": [0.43, 0.55, 0.5],
        "中指_尖": [0.41, 0.9, 0.5],
        "无名指_根": [0.65, 0.2, 0.5],
        "无名指_中": [0.63, 0.5, 0.5],
        "无名指_尖": [0.61, 0.8, 0.5],
        "小指_根": [0.8, 0.15, 0.5],
        "小指_中": [0.78, 0.4, 0.5],
        "小指_尖": [0.76, 0.65, 0.5],
    },
}


def _get_joint_positions(
    mesh: trimesh.Trimesh,
    preset_type: str,
) -> tuple[list[str], np.ndarray]:
    """
    将预设关节的比例坐标映射到模型的实际世界坐标。
    返回 (关节名列表, 关节坐标数组 shape=[N,3])
    """
    bounds = mesh.bounds  # [[min_x,min_y,min_z],[max_x,max_y,max_z]]
    extent = bounds[1] - bounds[0]  # 包围盒尺寸

    joints_def = PRESET_JOINTS.get(preset_type, PRESET_JOINTS["humanoid"])
    names = list(joints_def.keys())
    positions = []
    for ratio in joints_def.values():
        world_pos = bounds[0] + np.array(ratio) * extent
        positions.append(world_pos)
    return names, np.array(positions, dtype=np.float32)


def _idw_weights(
    vertices: np.ndarray,      # [V, 3]
    joint_positions: np.ndarray,  # [J, 3]
    power: float = 2.0,
    max_influences: int = 4,
) -> np.ndarray:
    """
    Inverse Distance Weighting 蒙皮权重计算。
    返回 weights [V, J]，每行归一化（和=1）。
    """
    # 距离矩阵 [V, J]
    diff = vertices[:, np.newaxis, :] - joint_positions[np.newaxis, :, :]  # [V,J,3]
    dist = np.linalg.norm(diff, axis=2) + 1e-8  # 防止除零

    # 只保留最近的 max_influences 个关节影响
    weights = 1.0 / (dist ** power)

    # 保留 top-k 影响
    if max_influences < joint_positions.shape[0]:
        sorted_idx = np.argsort(dist, axis=1)
        mask = np.zeros_like(weights, dtype=bool)
        for v in range(weights.shape[0]):
            mask[v, sorted_idx[v, :max_influences]] = True
        weights[~mask] = 0.0

    # 归一化
    row_sums = weights.sum(axis=1, keepdims=True)
    weights = weights / (row_sums + 1e-8)
    return weights.astype(np.float32)


def _build_glb_with_skin(
    mesh: trimesh.Trimesh,
    joint_names: list[str],
    joint_positions: np.ndarray,  # [J, 3]
    weights: np.ndarray,           # [V, J]
    output_path: str,
    progress_cb: Callable[[int], None],
) -> str:
    """
    构建带 skin 数据的 glTF (.glb) 文件。
    使用简化的 glTF binary 格式，包含顶点、法线、索引、
    骨骼绑定（JOINTS_0 / WEIGHTS_0）数据。
    """
    progress_cb(40)

    vertices = np.array(mesh.vertices, dtype=np.float32)     # [V, 3]
    normals = np.array(mesh.vertex_normals, dtype=np.float32)  # [V, 3]
    indices = np.array(mesh.faces, dtype=np.uint32).flatten()  # [F*3]

    num_joints = len(joint_names)
    max_inf = min(4, num_joints)

    # 取 top-4 影响关节索引和权重
    top4_idx = np.argsort(-weights, axis=1)[:, :4].astype(np.uint8)  # [V, 4]
    top4_w = np.take_along_axis(weights, top4_idx.astype(np.int32), axis=1)[:, :4]
    # 如果关节数 < 4，补零
    if top4_idx.shape[1] < 4:
        pad = 4 - top4_idx.shape[1]
        top4_idx = np.pad(top4_idx, ((0, 0), (0, pad)), mode="constant")
        top4_w = np.pad(top4_w, ((0, 0), (0, pad)), mode="constant")

    # 权重重归一化
    w_sum = top4_w.sum(axis=1, keepdims=True)
    top4_w = (top4_w / (w_sum + 1e-8)).astype(np.float32)

    progress_cb(60)

    # ── 打包 binary buffer ──
    def align(buf: bytes) -> bytes:
        rem = len(buf) % 4
        return buf + b"\x00" * ((4 - rem) % 4)

    # 各 accessor 数据
    vert_bytes = align(vertices.tobytes())
    norm_bytes = align(normals.tobytes())
    idx_bytes = align(indices.tobytes())
    jnt_bytes = align(top4_idx.astype(np.uint8).tobytes())
    wgt_bytes = align(top4_w.tobytes())
    # 关节逆绑定矩阵（单位矩阵）
    inv_bind = np.tile(np.eye(4, dtype=np.float32), (num_joints, 1, 1))
    inv_bytes = align(inv_bind.tobytes())

    # buffer 偏移
    off_vert = 0
    off_norm = off_vert + len(vert_bytes)
    off_idx = off_norm + len(norm_bytes)
    off_jnt = off_idx + len(idx_bytes)
    off_wgt = off_jnt + len(jnt_bytes)
    off_inv = off_wgt + len(wgt_bytes)
    total_buf = off_inv + len(inv_bytes)

    bin_data = vert_bytes + norm_bytes + idx_bytes + jnt_bytes + wgt_bytes + inv_bytes

    n_v = len(vertices)
    n_i = len(indices)

    # ── 构建 glTF JSON ──
    gltf = {
        "asset": {"version": "2.0", "generator": "角色骨骼绑定自动化智能处理平台 v1.0"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [
            {"mesh": 0, "skin": 0, "name": "角色模型"},
            *[{"name": n, "translation": joint_positions[i].tolist()} for i, n in enumerate(joint_names)],
        ],
        "meshes": [{
            "name": "mesh",
            "primitives": [{
                "attributes": {
                    "POSITION": 0,
                    "NORMAL": 1,
                    "JOINTS_0": 3,
                    "WEIGHTS_0": 4,
                },
                "indices": 2,
                "mode": 4,
            }]
        }],
        "skins": [{
            "name": "Armature",
            "inverseBindMatrices": 5,
            "joints": list(range(1, num_joints + 1)),
        }],
        "accessors": [
            # 0 POSITION
            {"bufferView": 0, "byteOffset": 0, "componentType": 5126, "count": n_v, "type": "VEC3",
             "min": vertices.min(axis=0).tolist(), "max": vertices.max(axis=0).tolist()},
            # 1 NORMAL
            {"bufferView": 1, "byteOffset": 0, "componentType": 5126, "count": n_v, "type": "VEC3"},
            # 2 INDICES
            {"bufferView": 2, "byteOffset": 0, "componentType": 5125, "count": n_i, "type": "SCALAR"},
            # 3 JOINTS_0
            {"bufferView": 3, "byteOffset": 0, "componentType": 5121, "count": n_v, "type": "VEC4"},
            # 4 WEIGHTS_0
            {"bufferView": 4, "byteOffset": 0, "componentType": 5126, "count": n_v, "type": "VEC4"},
            # 5 inverseBindMatrices
            {"bufferView": 5, "byteOffset": 0, "componentType": 5126, "count": num_joints, "type": "MAT4"},
        ],
        "bufferViews": [
            {"buffer": 0, "byteOffset": off_vert, "byteLength": len(vert_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_norm, "byteLength": len(norm_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_idx, "byteLength": len(idx_bytes), "target": 34963},
            {"buffer": 0, "byteOffset": off_jnt, "byteLength": len(jnt_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_wgt, "byteLength": len(wgt_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_inv, "byteLength": len(inv_bytes)},
        ],
        "buffers": [{"byteLength": total_buf}],
    }

    progress_cb(80)

    # ── 打包 GLB ──
    json_bytes = json.dumps(gltf, ensure_ascii=False).encode("utf-8")
    # GLB JSON chunk 对齐到 4 字节
    json_pad = (4 - len(json_bytes) % 4) % 4
    json_chunk = json_bytes + b" " * json_pad

    # 文件头
    total_len = 12 + 8 + len(json_chunk) + 8 + len(bin_data)
    header = struct.pack("<III", 0x46546C67, 2, total_len)  # magic, version, length
    json_header = struct.pack("<II", len(json_chunk), 0x4E4F534A)  # length, type=JSON
    bin_header = struct.pack("<II", len(bin_data), 0x004E4942)     # length, type=BIN

    Path(output_path).parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "wb") as f:
        f.write(header)
        f.write(json_header)
        f.write(json_chunk)
        f.write(bin_header)
        f.write(bin_data)

    progress_cb(95)
    logger.info(f"GLB 输出完成: {output_path}，顶点数={n_v}, 关节数={num_joints}")
    return output_path


def run_binding(
    model_path: str,
    skeleton_path: str | None,
    preset_type: str | None,
    output_dir: str,
    task_id: str,
    progress_cb: Callable[[int], None],
) -> str:
    """
    主入口：执行骨骼绑定并返回输出文件路径。
    """
    progress_cb(5)
    logger.info(f"[{task_id}] 开始骨骼绑定，模型={model_path}, 预设={preset_type}")

    # 1. 加载模型
    try:
        scene_or_mesh = trimesh.load(model_path, force="mesh", process=True)
        if isinstance(scene_or_mesh, trimesh.Scene):
            mesh = trimesh.util.concatenate(
                [g for g in scene_or_mesh.geometry.values() if isinstance(g, trimesh.Trimesh)]
            )
        else:
            mesh = scene_or_mesh
    except Exception as e:
        raise RuntimeError(f"模型文件加载失败: {e}")

    if not isinstance(mesh, trimesh.Trimesh) or len(mesh.vertices) == 0:
        raise RuntimeError("无法解析模型文件，请检查文件格式")

    progress_cb(15)
    logger.info(f"[{task_id}] 模型加载完成，顶点数={len(mesh.vertices)}, 面数={len(mesh.faces)}")

    # 2. 获取关节位置
    actual_preset = preset_type or "humanoid"
    joint_names, joint_positions = _get_joint_positions(mesh, actual_preset)
    progress_cb(25)

    # 3. 计算蒙皮权重
    logger.info(f"[{task_id}] 计算IDW权重，关节数={len(joint_names)}")
    vertices = np.array(mesh.vertices, dtype=np.float32)
    weights = _idw_weights(vertices, joint_positions, power=2.0, max_influences=4)
    progress_cb(35)

    # 4. 生成 GLB 输出
    output_path = os.path.join(output_dir, f"{task_id}_bound.glb")
    _build_glb_with_skin(mesh, joint_names, joint_positions, weights, output_path, progress_cb)

    progress_cb(100)
    logger.info(f"[{task_id}] 骨骼绑定完成，输出={output_path}")
    return output_path
