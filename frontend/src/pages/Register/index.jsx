import { useState } from 'react'
import { Form, Input, Button, Typography, App, Divider } from 'antd'
import { UserOutlined, LockOutlined, MailOutlined, ArrowRightOutlined } from '@ant-design/icons'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../../api'
import { useAuthStore } from '../../store/auth'

const { Title, Text } = Typography

export default function Register() {
  const [loading, setLoading] = useState(false)
  const { message } = App.useApp()
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()

  const onFinish = async ({ username, email, password }) => {
    setLoading(true)
    try {
      const res = await authApi.register({ username, email, password })
      setAuth(res.access_token, res.user)
      message.success('注册成功！')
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
      background: 'radial-gradient(ellipse at 80% 50%, rgba(99,102,241,0.15) 0%, transparent 50%), radial-gradient(ellipse at 20% 80%, rgba(167,139,250,0.1) 0%, transparent 50%), #0f0f1a',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
    }}>
      <div className="fade-in-up" style={{
        width: '100%', maxWidth: 440,
        background: 'rgba(26,26,46,0.8)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 20, padding: '40px',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            width: 64, height: 64, borderRadius: 18,
            background: 'linear-gradient(135deg, #10b981, #6366f1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 32, margin: '0 auto 16px',
            boxShadow: '0 8px 24px rgba(99,102,241,0.4)',
          }}>✨</div>
          <Title level={2} style={{ color: '#e2e8f0', margin: 0, fontWeight: 700 }}>创建账号</Title>
          <Text style={{ color: '#94a3b8' }}>开始你的骨骼绑定之旅</Text>
        </div>

        <Form layout="vertical" onFinish={onFinish} size="large">
          <Form.Item name="username" rules={[
            { required: true, message: '请输入用户名' },
            { min: 2, message: '用户名至少2个字符' },
          ]}>
            <Input
              prefix={<UserOutlined style={{ color: '#6366f1' }} />}
              placeholder="用户名（至少2个字符）"
              style={{ background: '#12121f', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#e2e8f0' }}
            />
          </Form.Item>
          <Form.Item name="email" rules={[
            { required: true, message: '请输入邮箱' },
            { type: 'email', message: '邮箱格式不正确' },
          ]}>
            <Input
              prefix={<MailOutlined style={{ color: '#6366f1' }} />}
              placeholder="邮箱地址"
              style={{ background: '#12121f', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#e2e8f0' }}
            />
          </Form.Item>
          <Form.Item name="password" rules={[
            { required: true, message: '请输入密码' },
            { min: 6, message: '密码至少6位' },
          ]}>
            <Input.Password
              prefix={<LockOutlined style={{ color: '#6366f1' }} />}
              placeholder="密码（至少6位）"
              style={{ background: '#12121f', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#e2e8f0' }}
            />
          </Form.Item>
          <Form.Item name="confirm" dependencies={['password']} rules={[
            { required: true, message: '请确认密码' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('password') === value) return Promise.resolve()
                return Promise.reject(new Error('两次密码不一致'))
              },
            }),
          ]}>
            <Input.Password
              prefix={<LockOutlined style={{ color: '#6366f1' }} />}
              placeholder="确认密码"
              style={{ background: '#12121f', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#e2e8f0' }}
            />
          </Form.Item>
          <Button
            type="primary" htmlType="submit" loading={loading} block size="large"
            icon={<ArrowRightOutlined />}
            style={{
              background: 'linear-gradient(135deg, #6366f1, #a78bfa)',
              border: 'none', borderRadius: 10, height: 48, fontWeight: 600,
              boxShadow: '0 4px 16px rgba(99,102,241,0.4)',
            }}
          >
            注册
          </Button>
        </Form>

        <Divider style={{ borderColor: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}>或</Divider>
        <div style={{ textAlign: 'center' }}>
          <Text style={{ color: '#94a3b8' }}>已有账号？</Text>
          <Link to="/login" style={{ color: '#6366f1', fontWeight: 600, marginLeft: 6 }}>立即登录</Link>
        </div>
      </div>
    </div>
  )
}
