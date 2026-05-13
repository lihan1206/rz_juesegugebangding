import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button, Skeleton, Typography, Tag, Descriptions, App } from 'antd'
import { ArrowLeftOutlined, DownloadOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { taskApi } from '../../api'
import dayjs from 'dayjs'

const { Title, Text } = Typography

export default function Preview() {
  const { taskId: id } = useParams()
  const navigate = useNavigate()
  const [task, setTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const { message } = App.useApp()

  useEffect(() => {
    taskApi.get(id)
      .then(setTask)
      .catch(() => message.error('任务不存在或加载失败'))
      .finally(() => setLoading(false))
  }, [id])

  const handleDownload = () => {
    if (!task?.result_url) return
    const a = document.createElement('a')
    a.href = task.result_url
    a.download = `binding_result_${task.id}.fbx`
    a.click()
  }

  return (
    <div className="fade-in-up">
      {/* 顶部导航 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/tasks')}
          style={{ borderColor: 'rgba(255,255,255,0.15)', color: '#94a3b8', borderRadius: 10 }}
        >
          返回任务列表
        </Button>
        <Title level={3} style={{ color: '#e2e8f0', margin: 0 }}>绑定结果预览</Title>
      </div>

      {loading ? (
        <div className="glass-card"><Skeleton active /></div>
      ) : !task ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '60px 0' }}>
          <Text style={{ color: '#94a3b8', fontSize: 16 }}>任务不存在</Text>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* 任务信息 */}
          <div className="glass-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: 'linear-gradient(135deg, #10b981, #6366f1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
                }}>✅</div>
                <div>
                  <Text style={{ color: '#e2e8f0', fontWeight: 600, fontSize: 16, display: 'block' }}>
                    骨骼绑定完成
                  </Text>
                  <Text style={{ color: '#94a3b8', fontSize: 13 }}>
                    完成时间：{task.updated_at ? dayjs(task.updated_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
                  </Text>
                </div>
              </div>
              {task.result_url && (
                <Button
                  type="primary" icon={<DownloadOutlined />}
                  onClick={handleDownload}
                  style={{ background: 'linear-gradient(135deg,#10b981,#059669)', border: 'none', borderRadius: 10, height: 40 }}
                >
                  下载结果文件
                </Button>
              )}
            </div>

            <Descriptions
              column={2}
              labelStyle={{ color: '#94a3b8' }}
              contentStyle={{ color: '#e2e8f0' }}
            >
              <Descriptions.Item label="角色模型">{task.model_name || '-'}</Descriptions.Item>
              <Descriptions.Item label="骨骼文件">{task.skeleton_name || '-'}</Descriptions.Item>
              <Descriptions.Item label="任务状态">
                <Tag color="success" icon={<CheckCircleOutlined />}>已完成</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {task.created_at ? dayjs(task.created_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Descriptions.Item>
              {task.bone_count && (
                <Descriptions.Item label="绑定骨骼数">
                  {task.bone_count} 根
                </Descriptions.Item>
              )}
            </Descriptions>
          </div>

          {/* 3D 预览区 */}
          <div className="glass-card">
            <Text style={{ color: '#e2e8f0', fontWeight: 600, fontSize: 15, display: 'block', marginBottom: 16 }}>
              📐 绑定结果预览
            </Text>
            <div style={{
              width: '100%',
              height: 480,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #0f0f1a, #1a1a3e)',
              border: '1px solid rgba(99,102,241,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              gap: 16,
              position: 'relative',
              overflow: 'hidden',
            }}>
              {/* 装饰性网格背景 */}
              <div style={{
                position: 'absolute', inset: 0,
                backgroundImage: 'linear-gradient(rgba(99,102,241,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.05) 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }} />

              {task.result_url ? (
                <>
                  <div style={{ fontSize: 64, position: 'relative', zIndex: 1 }}>🦴</div>
                  <div style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
                    <Text style={{ color: '#e2e8f0', fontSize: 16, fontWeight: 600, display: 'block', marginBottom: 8 }}>
                      绑定文件已生成
                    </Text>
                    <Text style={{ color: '#94a3b8', fontSize: 13 }}>
                      3D 实时渲染预览需要 WebGL 环境，请下载文件在 Blender / Maya 中查看
                    </Text>
                  </div>
                  <Button
                    type="primary" icon={<DownloadOutlined />}
                    onClick={handleDownload}
                    style={{
                      background: 'linear-gradient(135deg,#6366f1,#a78bfa)',
                      border: 'none', borderRadius: 10,
                      position: 'relative', zIndex: 1,
                    }}
                  >
                    下载 FBX 文件
                  </Button>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 64, position: 'relative', zIndex: 1 }}>🔧</div>
                  <Text style={{ color: '#94a3b8', position: 'relative', zIndex: 1 }}>
                    结果文件暂未生成，请稍后刷新
                  </Text>
                </>
              )}
            </div>
          </div>

          {/* 绑定日志 */}
          {task.log && (
            <div className="glass-card">
              <Text style={{ color: '#e2e8f0', fontWeight: 600, fontSize: 15, display: 'block', marginBottom: 12 }}>
                📋 处理日志
              </Text>
              <pre style={{
                background: '#0a0a14',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 10,
                padding: '16px',
                color: '#94a3b8',
                fontSize: 13,
                fontFamily: '"JetBrains Mono", "Fira Code", monospace',
                overflow: 'auto',
                maxHeight: 300,
                margin: 0,
                whiteSpace: 'pre-wrap',
              }}>
                {task.log}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
