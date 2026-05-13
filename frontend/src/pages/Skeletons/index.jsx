import { useEffect, useState } from 'react'
import {
  Button, Table, Space, Form, Input, Upload, App,
  Typography, Tag, Tooltip, Progress, Modal,
} from 'antd'
import {
  UploadOutlined, EditOutlined, DeleteOutlined,
  InboxOutlined, ApartmentOutlined, PlusOutlined,
} from '@ant-design/icons'
import { skeletonApi } from '../../api'
import dayjs from 'dayjs'

const { Title, Text } = Typography
const { Dragger } = Upload

export default function Skeletons() {
  const [skeletons, setSkeletons] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploadVisible, setUploadVisible] = useState(false)
  const [renameVisible, setRenameVisible] = useState(false)
  const [current, setCurrent] = useState(null)
  const [uploadLoading, setUploadLoading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [form] = Form.useForm()
  const { message, modal } = App.useApp()

  const fetchSkeletons = async () => {
    setLoading(true)
    try {
      const res = await skeletonApi.list()
      setSkeletons(res)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchSkeletons() }, [])

  const handleUpload = async (values) => {
    if (!values.file?.[0]?.originFileObj) {
      message.warning('请选择要上传的文件')
      return
    }
    setUploadLoading(true)
    setUploadProgress(0)
    const formData = new FormData()
    formData.append('name', values.name || values.file[0].name)
    formData.append('file', values.file[0].originFileObj)
    const timer = setInterval(() => setUploadProgress(p => Math.min(p + 10, 90)), 300)
    try {
      await skeletonApi.upload(formData)
      clearInterval(timer)
      setUploadProgress(100)
      setTimeout(() => {
        message.success('骨骼文件上传成功！')
        setUploadVisible(false)
        form.resetFields()
        setUploadProgress(0)
        fetchSkeletons()
      }, 300)
    } catch {
      clearInterval(timer)
      setUploadProgress(0)
    } finally {
      setUploadLoading(false)
    }
  }

  const handleRename = async (values) => {
    try {
      await skeletonApi.rename(current.id, values.name)
      message.success('重命名成功')
      setRenameVisible(false)
      fetchSkeletons()
    } catch {}
  }

  const handleDelete = (record) => {
    modal.confirm({
      title: '确认删除骨骼文件',
      icon: null,
      content: (
        <div style={{ padding: '12px 0' }}>
          <div style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: 12, padding: '16px',
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <span style={{ fontSize: 24 }}>🦴</span>
            <div>
              <div style={{ color: '#ef4444', fontWeight: 600, marginBottom: 4 }}>即将删除骨骼文件</div>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>
                「{record.name}」将被永久删除，此操作不可撤销。
              </div>
            </div>
          </div>
        </div>
      ),
      okText: '确认删除',
      okButtonProps: { danger: true, style: { background: '#ef4444', borderColor: '#ef4444' } },
      cancelText: '取消',
      onOk: async () => {
        await skeletonApi.delete(record.id)
        message.success('删除成功')
        fetchSkeletons()
      },
    })
  }

  const formatSize = (bytes) => {
    if (!bytes) return '-'
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  const columns = [
    {
      title: '骨骼名称', dataIndex: 'name', key: 'name',
      render: (name) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            background: 'linear-gradient(135deg, rgba(167,139,250,0.3), rgba(99,102,241,0.2))',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
          }}>🦴</div>
          <Text style={{ color: '#e2e8f0', fontWeight: 500 }}>{name}</Text>
        </div>
      ),
    },
    {
      title: '格式', dataIndex: 'format', key: 'format',
      render: (fmt) => (
        <Tag style={{ background: 'rgba(167,139,250,0.15)', border: 'none', color: '#c4b5fd', borderRadius: 6, textTransform: 'uppercase' }}>
          {fmt}
        </Tag>
      ),
    },
    {
      title: '骨骼数量', dataIndex: 'bone_count', key: 'bone_count',
      render: (count) => (
        <Text style={{ color: '#94a3b8' }}>{count ?? '-'} 根</Text>
      ),
    },
    {
      title: '文件大小', dataIndex: 'file_size', key: 'file_size',
      render: (size) => <Text style={{ color: '#94a3b8' }}>{formatSize(size)}</Text>,
    },
    {
      title: '上传时间', dataIndex: 'created_at', key: 'created_at',
      render: (t) => <Text style={{ color: '#94a3b8' }}>{dayjs(t).format('YYYY-MM-DD HH:mm')}</Text>,
    },
    {
      title: '操作', key: 'action',
      render: (_, record) => (
        <Space>
          <Tooltip title="重命名">
            <Button
              type="text" icon={<EditOutlined />} size="small"
              style={{ color: '#6366f1' }}
              onClick={() => {
                setCurrent(record)
                form.setFieldsValue({ name: record.name })
                setRenameVisible(true)
              }}
            />
          </Tooltip>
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

  return (
    <div className="fade-in-up">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <Title level={3} style={{ color: '#e2e8f0', margin: 0 }}>
            <ApartmentOutlined style={{ marginRight: 10, color: '#a78bfa' }} />骨骼管理
          </Title>
          <Text style={{ color: '#94a3b8' }}>管理你的角色骨骼文件（.fbx / .dae）</Text>
        </div>
        <Button
          type="primary" icon={<PlusOutlined />}
          onClick={() => { setUploadVisible(true); form.resetFields() }}
          style={{ background: 'linear-gradient(135deg,#a78bfa,#6366f1)', border: 'none', borderRadius: 10, height: 40 }}
        >
          上传骨骼
        </Button>
      </div>

      <div className="glass-card" style={{ padding: 0, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)' }}>
        <Table
          columns={columns}
          dataSource={skeletons}
          loading={loading}
          rowKey="id"
          pagination={{ pageSize: 10, showSizeChanger: false, style: { padding: '12px 16px' } }}
          locale={{ emptyText: <div style={{ padding: '40px 0', color: '#94a3b8', textAlign: 'center' }}>暂无骨骼文件，点击上传按钮开始</div> }}
          style={{ background: 'transparent' }}
        />
      </div>

      {/* 上传弹窗 */}
      <Modal
        title={<Text style={{ color: '#e2e8f0', fontWeight: 600, fontSize: 16 }}>上传骨骼文件</Text>}
        open={uploadVisible}
        onCancel={() => { setUploadVisible(false); setUploadProgress(0) }}
        footer={null}
        width={500}
      >
        <Form form={form} layout="vertical" onFinish={handleUpload} style={{ marginTop: 16 }}>
          <Form.Item label={<Text style={{ color: '#94a3b8' }}>骨骼名称（可选）</Text>} name="name">
            <Input
              placeholder="留空则使用文件名"
              style={{ background: '#12121f', borderColor: 'rgba(255,255,255,0.1)', color: '#e2e8f0', borderRadius: 8 }}
            />
          </Form.Item>
          <Form.Item
            name="file"
            valuePropName="fileList"
            getValueFromEvent={e => Array.isArray(e) ? e : e?.fileList}
            rules={[{ required: true, message: '请选择文件' }]}
          >
            <Dragger accept=".fbx,.dae" maxCount={1} beforeUpload={() => false}>
              <p style={{ fontSize: 32, marginBottom: 8 }}><InboxOutlined style={{ color: '#a78bfa' }} /></p>
              <p style={{ color: '#e2e8f0', fontWeight: 500 }}>拖拽骨骼文件到此处或点击选择</p>
              <p style={{ color: '#94a3b8', fontSize: 12 }}>支持 .fbx / .dae 格式，最大 100MB</p>
            </Dragger>
          </Form.Item>
          {uploadProgress > 0 && (
            <Progress percent={uploadProgress} status={uploadProgress === 100 ? 'success' : 'active'} style={{ marginBottom: 12 }} />
          )}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button onClick={() => setUploadVisible(false)}>取消</Button>
            <Button
              type="primary" htmlType="submit" loading={uploadLoading}
              style={{ background: 'linear-gradient(135deg,#a78bfa,#6366f1)', border: 'none', borderRadius: 8 }}
            >
              上传
            </Button>
          </div>
        </Form>
      </Modal>

      {/* 重命名弹窗 */}
      <Modal
        title={<Text style={{ color: '#e2e8f0', fontWeight: 600 }}>重命名骨骼</Text>}
        open={renameVisible}
        onCancel={() => setRenameVisible(false)}
        footer={null}
        width={400}
      >
        <Form form={form} layout="vertical" onFinish={handleRename} style={{ marginTop: 16 }}>
          <Form.Item name="name" rules={[{ required: true, message: '请输入名称' }]}>
            <Input
              style={{ background: '#12121f', borderColor: 'rgba(255,255,255,0.1)', color: '#e2e8f0', borderRadius: 8 }}
            />
          </Form.Item>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button onClick={() => setRenameVisible(false)}>取消</Button>
            <Button
              type="primary" htmlType="submit"
              style={{ background: 'linear-gradient(135deg,#a78bfa,#6366f1)', border: 'none', borderRadius: 8 }}
            >
              确认
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  )
}
