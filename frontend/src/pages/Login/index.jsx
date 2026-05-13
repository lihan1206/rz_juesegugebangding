import { useState } from 'react'
import { Form, Input, Button, Typography, App, Divider } from 'antd'
import { UserOutlined, LockOutlined, ArrowRightOutlined } from '@ant-design/icons'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../../api'
import { useAuthStore } from '../../store/auth'

const { Title, Text } = Typography

export default function Login() {
  const [loading, setLoading] = useState(false)
  const { message } = App.useApp()
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()

  const onFinish = async (values) => {
    setLoading(true)
    try {
      const res = await authApi.login(values)
      setAuth(res.access_token, res.user)
      message.success('登录成功，欢迎回来！')
      navigate('/dashboard')
    } catch {
      // 错误已由拦截器处理
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at 20% 50%, rgba(99,102,241,0.15) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(167,139,250,0.1) 0%, transparent 50%), #0f0f1a',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
    }}>
      <div className="fade-in-up" style={{
        width: '100%',
        maxWidth: 420,
        background: 'rgba(26,26,46,0.8)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 20,
        padding: '40px',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
      }}>
        {/* Logo & Title */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            width: 64, height: 64, borderRadius: 18,
            background: 'linear-gradient(135deg, #6366f1, #a78bfa)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 32, margin: '0 auto 16px',
            boxShadow: '0 8px 24px rgba(99,102,241,0.4)',
          }}>🦴</div>
          <Title level={2} style={{ color: '#e2e8f0', margin: 0, fontWeight: 700 }}>欢迎回来</Title>
          <Text style={{ color: '#94a3b8' }}>角色骨骼绑定自动化智能处理平台</Text>
        </div>

        <Form layout="vertical" onFinish={onFinish} size="large">
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input
              prefix={<UserOutlined style={{ color: '#6366f1' }} />}
              placeholder="用户名"
              style={{ background: '#12121f', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#e2e8f0' }}
            />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password
              prefix={<LockOutlined style={{ color: '#6366f1' }} />}
              placeholder="密码"
              style={{ background: '#12121f', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#e2e8f0' }}
            />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
            size="large"
            icon={<ArrowRightOutlined />}
            style={{
              background: 'linear-gradient(135deg, #6366f1, #a78bfa)',
              border: 'none',
              borderRadius: 10,
              height: 48,
              fontWeight: 600,
              boxShadow: '0 4px 16px rgba(99,102,241,0.4)',
            }}
          >
            登录
          </Button>
        </Form>

        <Divider style={{ borderColor: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}>或</Divider>
        <div style={{ textAlign: 'center' }}>
          <Text style={{ color: '#94a3b8' }}>还没有账号？</Text>
          <Link to="/register" style={{ color: '#6366f1', fontWeight: 600, marginLeft: 6 }}>立即注册</Link>
        </div>

       
      </div>
    </div>
  )
}
