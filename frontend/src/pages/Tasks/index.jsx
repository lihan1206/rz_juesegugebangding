import { useEffect, useState, useRef } from 'react'
import {
  Button, Table, Space, Form, Select, App,
  Typography, Tag, Tooltip, Progress, Modal, Badge,
} from 'antd'
import {
  ThunderboltOutlined, PlusOutlined, EyeOutlined,
  DeleteOutlined, ReloadOutlined, CheckCircleOutlined,
  ClockCircleOutlined, ExclamationCircleOutlined, SyncOutlined,
} from '@ant-design/icons'
import { taskApi, modelApi, skeletonApi } from '../../api'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'

const { Title, Text } = Typography

const STATUS_CONFIG = {
  pending: { label: '排队中', color: '#f59e0b', icon: <ClockCircleOutlined spin /> },
  processing: { label: '处理中', color: '#6366f1', icon: <SyncOutlined spin /> },
  done: { label: '已完成', color: '#10b981', icon: <CheckCircleOutlined /> },
  failed: { label: '失败', color: '#ef4444', icon: <ExclamationCircleOutlined /> },
}

export default function Tasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [createVisible, setCreateVisible] = useState(false)
  const [creating, setCreating] = useState(false)
  const [models, setModels] = useState([])
  const [skeletons, setSkeletons] = useState([])
  const [form] = Form.useForm()
  const { message, modal } = App.useApp()
  const navigate = useNavigate()
  const pollingRef = useRef(null)

  const fetchTasks = async () => {
    try {
      const res = await taskApi.list()
      setTasks(res)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTasks()
    pollingRef.current = setInterval(fetchTasks, 5000)
    return () => clearInterval(pollingRef.current)
  }, [])

  const openCreate = async () => {
    setCreateVisible(true)
    form.resetFields()
    const [m, s] = await Promise.all([modelApi.list(), skeletonApi.list()])
    setModels(m)
    setSkeletons(s)
  }

  const handleCreate = async (values) => {
    setCreating(true)
    try {
      await taskApi.create(values)
      message.success('绑定任务已提交，正在排队处理')
      setCreateVisible(false)
      fetchTasks()
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = (record) => {
    modal.confirm({
      title: '确认删除任务',
      icon: null,
      content: (
        <div style={{ padding: '12px 0' }}>
          <div style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: 12, padding: '16px',
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <span style={{ fontSize: 24 }}>⚡</span>
            <div>
              <div style={{ color: '#ef4444', fontWeight: 600, marginBottom: 4 }}>即将删除绑定任务</div>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>
                该绑定任务记录将被永久删除，此操作不可撤销。
              </div>
            </div>
          </div>
        </div>
      ),
      okText: '确认删除',
      okButtonProps: { danger: true, style: { background: '#ef4444', borderColor: '#ef4444' } },
      cancelText: '取消',
      onOk: async () => {
        await taskApi.delete(record.id)
        message.success('删除成功')
        fetchTasks()
      },
    })
  }

  const columns = [
    {
      title: '角色模型', dataIndex: 'model_name', key: 'model_name',
      render: (name) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>🎭</span>
          <Text style={{ color: '#e2e8f0' }}>{name || '-'}</Text>
        </div>
      ),
    },
    {
      title: '骨骼文件', dataIndex: 'skeleton_name', key: 'skeleton_name',
      render: (name) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>🦴</span>
          <Text style={{ color: '#e2e8f0' }}>{name || '-'}</Text>
        </div>
      ),
    },
    {
      title: '状态', dataIndex: 'status', key: 'status',
      render: (status, record) => {
        const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending
        return (
          <div>
            <Tag
              icon={cfg.icon}
              style={{
                background: `${cfg.color}18`,
                border: `1px solid ${cfg.color}44`,
                color: cfg.color,
                borderRadius: 20,
                padding: '2px 10px',
              }}
            >
              {cfg.label}
            </Tag>
            {status === 'processing' && (
              <Progress
                percent={record.progress || 0}
                size="small"
                showInfo={false}
                strokeColor="#6366f1"
                style={{ marginTop: 6, width: 120 }}
              />
            )}
          </div>
        )
      },
    },
    {
      title: '错误信息', dataIndex: 'error_message', key: 'error_message',
      render: (msg) => msg
        ? <Text style={{ color: '#ef4444', fontSize: 12 }} ellipsis={{ tooltip: msg }}>{msg}</Text>
        : <Text style={{ color: '#475569', fontSize: 12 }}>-</Text>,
    },
    {
      title: '提交时间', dataIndex: 'created_at', key: 'created_at',
      render: (t) => <Text style={{ color: '#94a3b8' }}>{dayjs(t).format('MM-DD HH:mm')}</Text>,
    },
    {
      title: '操作', key: 'action',
      render: (_, record) => (
        <Space>
          {record.status === 'done' && (
            <Tooltip title="查看结果">
              <Button
                type="text" icon={<EyeOutlined />} size="small"
                style={{ color: '#10b981' }}
                onClick={() => navigate(`/preview/${record.id}`)}
              />
            </Tooltip>
          )}
          <Tooltip title="删除">
            <Button
              type="text" icon={<DeleteOutlined />} size="small"
              style={{ color: '#ef4444' }}
              onClick={() => handleDelete(record)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ]

  const pendingCount = tasks.filter(t => t.status === 'pending' || t.status === 'processing').length

  return (
    <div className="fade-in-up">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <Title level={3} style={{ color: '#e2e8f0', margin: 0 }}>
            <ThunderboltOutlined style={{ marginRight: 10, color: '#f59e0b' }} />绑定任务
            {pendingCount > 0 && (
              <Badge count={pendingCount} style={{ marginLeft: 10, background: '#6366f1' }} />
            )}
          </Title>
          <Text style={{ color: '#94a3b8' }}>自动骨骼绑定任务队列（每5秒自动刷新）</Text>
        </div>
        <Space>
          <Button
            icon={<ReloadOutlined />}
            onClick={fetchTasks}
            style={{ borderColor: 'rgba(255,255,255,0.15)', color: '#94a3b8', borderRadius: 10, height: 40 }}
          >
            刷新
          </Button>
          <Button
            type="primary" icon={<PlusOutlined />}
            onClick={openCreate}
            style={{ background: 'linear-gradient(135deg,#f59e0b,#f97316)', border: 'none', borderRadius: 10, height: 40 }}
          >
            新建绑定
          </Button>
        </Space>
      </div>

      <div className="glass-card" style={{ padding: 0, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)' }}>
        <Table
          columns={columns}
          dataSource={tasks}
          loading={loading}
          rowKey="id"
          pagination={{ pageSize: 15, showSizeChanger: false, style: { padding: '12px 16px' } }}
          locale={{ emptyText: <div style={{ padding: '40px 0', color: '#94a3b8', textAlign: 'center' }}>暂无任务，点击新建绑定开始</div> }}
          style={{ background: 'transparent' }}
        />
      </div>

      {/* 新建任务弹窗 */}
      <Modal
        title={<Text style={{ color: '#e2e8f0', fontWeight: 600, fontSize: 16 }}>🚀 新建骨骼绑定任务</Text>}
        open={createVisible}
        onCancel={() => setCreateVisible(false)}
        footer={null}
        width={480}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate} style={{ marginTop: 16 }}>
          <Form.Item
            label={<Text style={{ color: '#94a3b8' }}>选择角色模型</Text>}
            name="model_id"
            rules={[{ required: true, message: '请选择角色模型' }]}
          >
            <Select
              placeholder="请选择已上传的角色模型"
              style={{ borderRadius: 8 }}
              options={models.map(m => ({ label: `🎭 ${m.name}`, value: m.id }))}
              listHeight={200}
            />
          </Form.Item>
          <Form.Item
            label={<Text style={{ color: '#94a3b8' }}>选择骨骼文件</Text>}
            name="skeleton_id"
            rules={[{ required: true, message: '请选择骨骼文件' }]}
          >
            <Select
              placeholder="请选择已上传的骨骼文件"
              style={{ borderRadius: 8 }}
              options={skeletons.map(s => ({ label: `🦴 ${s.name}`, value: s.id }))}
              listHeight={200}
            />
          </Form.Item>

          <div style={{
            background: 'rgba(99,102,241,0.08)',
            border: '1px solid rgba(99,102,241,0.2)',
            borderRadius: 10, padding: '12px 16px', marginBottom: 16,
          }}>
            <Text style={{ color: '#a78bfa', fontSize: 13 }}>
              ⚡ 系统将使用 NumPy + SciPy 算法自动完成骨骼绑定，预计耗时 30秒 ~ 3分钟，完成后可在任务列表查看并预览结果。
            </Text>
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button onClick={() => setCreateVisible(false)}>取消</Button>
            <Button
              type="primary" htmlType="submit" loading={creating}
              icon={<ThunderboltOutlined />}
              style={{ background: 'linear-gradient(135deg,#f59e0b,#f97316)', border: 'none', borderRadius: 8 }}
            >
              开始绑定
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  )
}
