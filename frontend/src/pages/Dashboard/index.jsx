import { useEffect, useState } from 'react'
import { Row, Col, Card, Statistic, Typography, Skeleton, Tag } from 'antd'
import {
  AppstoreOutlined,
  ApartmentOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons'
import { modelApi, skeletonApi, taskApi } from '../../api'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/auth'

const { Title, Text } = Typography

const StatCard = ({ title, value, icon, color, loading, onClick }) => (
  <Card
    className="glass-card"
    style={{ cursor: onClick ? 'pointer' : 'default', border: 'none' }}
    onClick={onClick}
    hoverable={!!onClick}
  >
    {loading ? (
      <Skeleton active paragraph={{ rows: 1 }} />
    ) : (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <Text style={{ color: '#94a3b8', fontSize: 13 }}>{title}</Text>
          <div style={{ fontSize: 32, fontWeight: 700, color: '#e2e8f0', marginTop: 4 }}>{value}</div>
        </div>
        <div style={{
          width: 52, height: 52, borderRadius: 14,
          background: `${color}22`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 22, color,
        }}>
          {icon}
        </div>
      </div>
    )}
  </Card>
)

const statusMap = {
  pending: { label: '排队中', color: '#f59e0b', icon: <ClockCircleOutlined /> },
  processing: { label: '处理中', color: '#6366f1', icon: <ThunderboltOutlined /> },
  done: { label: '已完成', color: '#10b981', icon: <CheckCircleOutlined /> },
  failed: { label: '失败', color: '#ef4444', icon: <ExclamationCircleOutlined /> },
}

export default function Dashboard() {
  const [data, setData] = useState({ models: 0, skeletons: 0, tasks: [], loading: true })
  const navigate = useNavigate()
  const { user } = useAuthStore()

  useEffect(() => {
    Promise.all([modelApi.list(), skeletonApi.list(), taskApi.list()])
      .then(([models, skeletons, tasks]) => {
        setData({ models: models.length, skeletons: skeletons.length, tasks, loading: false })
      })
      .catch(() => setData(d => ({ ...d, loading: false })))
  }, [])

  const doneTasks = data.tasks.filter(t => t.status === 'done').length
  const processingTasks = data.tasks.filter(t => t.status === 'processing' || t.status === 'pending').length

  return (
    <div className="fade-in-up">
      {/* 欢迎语 */}
      <div style={{
        marginBottom: 28,
        padding: '28px 32px',
        background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(167,139,250,0.1))',
        border: '1px solid rgba(99,102,241,0.2)',
        borderRadius: 16,
      }}>
        <Title level={2} style={{ color: '#e2e8f0', margin: 0 }}>
          你好，<span className="gradient-text">{user?.username}</span> 👋
        </Title>
        <Text style={{ color: '#94a3b8', fontSize: 15, marginTop: 4, display: 'block' }}>
          欢迎使用角色骨骼绑定自动化智能处理平台，开始上传你的3D模型吧。
        </Text>
      </div>

      {/* 统计卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 28 }}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="角色模型" value={data.models} icon={<AppstoreOutlined />} color="#6366f1"
            loading={data.loading} onClick={() => navigate('/models')} />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="骨骼文件" value={data.skeletons} icon={<ApartmentOutlined />} color="#a78bfa"
            loading={data.loading} onClick={() => navigate('/skeletons')} />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="已完成绑定" value={doneTasks} icon={<CheckCircleOutlined />} color="#10b981"
            loading={data.loading} onClick={() => navigate('/tasks')} />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="处理中任务" value={processingTasks} icon={<ThunderboltOutlined />} color="#f59e0b"
            loading={data.loading} onClick={() => navigate('/tasks')} />
        </Col>
      </Row>

      {/* 最近任务 */}
      <Card
        className="glass-card"
        title={<Text style={{ color: '#e2e8f0', fontWeight: 600 }}>最近绑定任务</Text>}
        style={{ border: 'none' }}
        extra={
          <Text style={{ color: '#6366f1', cursor: 'pointer' }} onClick={() => navigate('/tasks')}>
            查看全部 →
          </Text>
        }
      >
        {data.loading ? (
          <Skeleton active />
        ) : data.tasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
            <ThunderboltOutlined style={{ fontSize: 36, marginBottom: 12, display: 'block' }} />
            <Text style={{ color: '#94a3b8' }}>暂无任务，去提交第一个绑定任务吧</Text>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {data.tasks.slice(0, 5).map(task => {
              const s = statusMap[task.status] || statusMap.pending
              return (
                <div key={task.id} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 16px',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 10,
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                }}
                  onClick={() => task.status === 'done' && navigate(`/preview/${task.id}`)}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(99,102,241,0.08)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                >
                  <div>
                    <Text style={{ color: '#e2e8f0', fontWeight: 500 }}>{task.model_name || '未知模型'}</Text>
                    <Text style={{ color: '#94a3b8', fontSize: 12, marginLeft: 8 }}>× {task.skeleton_name || '未知骨骼'}</Text>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {task.status === 'processing' && (
                      <Text style={{ color: '#6366f1', fontSize: 12 }}>{task.progress}%</Text>
                    )}
                    <Tag color={s.color} style={{ borderRadius: 20, border: 'none', background: `${s.color}22` }}>
                      <span style={{ color: s.color }}>{s.icon} {s.label}</span>
                    </Tag>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}
