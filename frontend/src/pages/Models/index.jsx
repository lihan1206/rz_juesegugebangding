import { useEffect, useState, useRef } from 'react'
import {
  Button, Table, Space, Modal, Form, Input, Upload, App,
  Typography, Tag, Tooltip, Progress,
} from 'antd'
import {
  UploadOutlined, EditOutlined, DeleteOutlined,
  InboxOutlined, AppstoreOutlined, PlusOutlined,
} from '@ant-design/icons'
import { modelApi } from '../../api'
import dayjs from 'dayjs'

const { Title, Text } = Typography
const { Dragger } = Upload

export default function Models() {
  const [models, setModels] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploadVisible, setUploadVisible] = useState(false)
  const [renameVisible, setRenameVisible] = useState(false)
  const [deleteVisible, setDeleteVisible] = useState(false)
  const [current, setCurrent] = useState(null)
  const [uploadLoading, setUploadLoading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [form] = Form.useForm()
  const { message, modal } = App.useApp()

  const fetchModels = async () => {
    setLoading(true)
    try {
      const res = await modelApi.list()
      setModels(res)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchModels() }, [])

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

    // 模拟进度（真实进度需要 axios onUploadProgress）
    const timer = setInterval(() => setUploadProgress(p => Math.min(p + 10, 90)), 300)
    try {
      await modelApi.upload(formData)
      clearInterval(timer)
      setUploadProgress(100)
      setTimeout(() => {
        message.success('上传成功！')
        setUploadVisible(false)
        form.resetFields()
        setUploadProgress(0)
        fetchModels()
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
      await modelApi.rename(current.id, values.name)
      message.success('重命名成功')
      setRenameVisible(false)
      fetchModels()
    } catch {}
  }

  const handleDelete = () => {
    modal.confirm({
      title: '确认删除',
      icon: null,
      content: (
        <div style={{ padding: '12px 0' }}>
          <div style={{
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: 12, padding: '16px', marginBottom: 12,
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <span style={{ fontSize: 24 }}>🗑️</span>
            <div>
              <div style={{ color: '#ef4444', fontWeight: 600, marginBottom: 4 }}>即将删除角色模型</div>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>「{current?.name}」将被永久删除，此操作不可撤销。</div>
            </div>
          </div>
        </div>
      ),
      okText: '确认删除',
      okButtonProps: { danger: true, style: { background: '#ef4444', borderColor: '#ef4444' } },
      cancelText: '取消',
      onOk: async () => {
        await modelApi.delete(current.id)
        message.success('删除成功')
        fetchModels()
      },
    })
  }

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  const columns = [
    {
      title: '模型名称', dataIndex: 'name', key: 'name',
      render: (name) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            background: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(167,139,250,0.2))',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
          }}>🎭</div>
          <Text style={{ color: '#e2e8f0', fontWeight: 500 }}>{name}</Text>
        </div>
      ),
    },
    {
      title: '格式', dataIndex: 'format', key: 'format',
      render: (fmt) => (
        <Tag style={{ background: 'rgba(99,102,241,0.15)', border: 'none', color: '#a78bfa', borderRadius: 6, textTransform: 'uppercase' }}>
          {fmt}
        </Tag>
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
              onClick={() => { setCurrent(record); form.setFieldsValue({ name: record.name }); setRenameVisible(true) }}
            />
          </Tooltip>
          <Tooltip title="删除">
            <Button
              type="text" icon={<DeleteOutlined />} size="small"
              style={{ color: '#ef4444' }}
              onClick={() => { setCurrent(record); handleDelete() }}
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
            <AppstoreOutlined style={{ marginRight: 10, color: '#6366f1' }} />角色模型
          </Title>
          <Text style={{ color: '#94a3b8' }}>管理你的3D角色模型文件</Text>
        </div>
        <Button
          type="primary" icon={<PlusOutlined />}
          onClick={() => { setUploadVisible(true); form.resetFields() }}
          style={{ background: 'linear-gradient(135deg,#6366f1,#a78bfa)', border: 'none', borderRadius: 10, height: 40 }}
        >
          上传模型
        </Button>
      </div>

      <div className="glass-card" style={{ padding: 0, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)' }}>
        <Table
          columns={columns}
          dataSource={models}
          loading={loading}
          rowKey="id"
          pagination={{ pageSize: 10, showSizeChanger: false, style: { padding: '12px 16px' } }}
          locale={{ emptyText: <div style={{ padding: '40px 0', color: '#94a3b8', textAlign: 'center' }}>暂无模型，点击上传按钮开始</div> }}
          style={{ background: 'transparent' }}
        />
      </div>

      {/* 上传弹窗 */}
      <Modal
        title={<Text style={{ color: '#e2e8f0', fontWeight: 600, fontSize: 16 }}>上传角色模型</Text>}
        open={uploadVisible}
        onCancel={() => { setUploadVisible(false); setUploadProgress(0) }}
        footer={null}
        width={500}
      >
        <Form form={form} layout="vertical" onFinish={handleUpload} style={{ marginTop: 16 }}>
          <Form.Item label={<Text style={{ color: '#94a3b8' }}>模型名称（可选）</Text>} name="name">
            <Input placeholder="留空则使用文件名" style={{ background: '#12121f', borderColor: 'rgba(255,255,255,0.1)', color: '#e2e8f0', borderRadius: 8 }} />
          </Form.Item>
          <Form.Item name="file" valuePropName="fileList" getValueFromEvent={e => Array.isArray(e) ? e : e?.fileList}
            rules={[{ required: true, message: '请选择文件' }]}>
            <Dragger
              accept=".fbx,.obj"
              maxCount={1}
              beforeUpload={() => false}
              className="upload-dragger"
            >
              <p style={{ fontSize: 32, marginBottom: 8 }}><InboxOutlined style={{ color: '#6366f1' }} /></p>
              <p style={{ color: '#e2e8f0', fontWeight: 500 }}>拖拽文件到此处或点击选择</p>
              <p style={{ color: '#94a3b8', fontSize: 12 }}>支持 .fbx / .obj 格式，最大 200MB</p>
            </Dragger>
          </Form.Item>
          {uploadProgress > 0 && <Progress percent={uploadProgress} status={uploadProgress === 100 ? 'success' : 'active'} style={{ marginBottom: 12 }} />}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button onClick={() => setUploadVisible(false)}>取消</Button>
            <Button type="primary" htmlType="submit" loading={uploadLoading}
              style={{ background: 'linear-gradient(135deg,#6366f1,#a78bfa)', border: 'none', borderRadius: 8 }}>
              上传
            </Button>
          </div>
        </Form>
      </Modal>

      {/* 重命名弹窗 */}
      <Modal
        title={<Text style={{ color: '#e2e8f0', fontWeight: 600 }}>重命名模型</Text>}
        open={renameVisible}
        onCancel={() => setRenameVisible(false)}
        footer={null}
        width={400}
      >
        <Form form={form} layout="vertical" onFinish={handleRename} style={{ marginTop: 16 }}>
          <Form.Item name="name" rules={[{ required: true, message: '请输入名称' }]}>
            <Input style={{ background: '#12121f', borderColor: 'rgba(255,255,255,0.1)', color: '#e2e8f0', borderRadius: 8 }} />
          </Form.Item>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button onClick={() => setRenameVisible(false)}>取消</Button>
            <Button type="primary" htmlType="submit"
              style={{ background: 'linear-gradient(135deg,#6366f1,#a78bfa)', border: 'none', borderRadius: 8 }}>
              确认
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  )
}
