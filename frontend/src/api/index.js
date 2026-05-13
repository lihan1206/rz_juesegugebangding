import axios from 'axios'
import { message } from 'antd'

const request = axios.create({
  baseURL: '/api',
  timeout: 60000,
})

// 请求拦截器 - 自动附加 Token
request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器 - 统一错误处理
request.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status
    const detail = error.response?.data?.detail

    if (status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      message.error('登录已过期，请重新登录')
      window.location.href = '/login'
    } else if (status === 403) {
      message.error('权限不足')
    } else if (status === 404) {
      message.error(detail || '资源不存在')
    } else if (status === 413) {
      message.error('文件太大，最大支持 200MB')
    } else if (status >= 500) {
      message.error('服务器异常，请稍后重试')
    } else {
      message.error(detail || error.message || '请求失败')
    }
    return Promise.reject(error)
  }
)

// ─── 认证 API ───
export const authApi = {
  register: (data) => request.post('/auth/register', data),
  login: (data) => request.post('/auth/login', data),
  me: () => request.get('/auth/me'),
}

// ─── 角色模型 API ───
export const modelApi = {
  upload: (formData) => request.post('/models/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  }),
  list: () => request.get('/models/'),
  rename: (id, name) => request.put(`/models/${id}/rename`, { name }),
  delete: (id) => request.delete(`/models/${id}`),
}

// ─── 骨骼 API ───
export const skeletonApi = {
  presets: () => request.get('/skeletons/presets'),
  upload: (formData) => request.post('/skeletons/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  usePreset: (presetId) => request.post(`/skeletons/use-preset?preset_id=${presetId}`),
  list: () => request.get('/skeletons/'),
  rename: (id, name) => request.put(`/skeletons/${id}/rename`, { name }),
  delete: (id) => request.delete(`/skeletons/${id}`),
}

// ─── 任务 API ───
export const taskApi = {
  create: (data) => request.post('/tasks/', data),
  list: () => request.get('/tasks/'),
  get: (id) => request.get(`/tasks/${id}`),
  download: (id) => `/api/tasks/${id}/download`,
  delete: (id) => request.delete(`/tasks/${id}`),
}

export default request
