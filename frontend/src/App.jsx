import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import { Spin } from 'antd'
import MainLayout from './components/MainLayout'
import AuthGuard from './components/AuthGuard'

const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Models = lazy(() => import('./pages/Models'))
const Skeletons = lazy(() => import('./pages/Skeletons'))
const Tasks = lazy(() => import('./pages/Tasks'))
const Preview = lazy(() => import('./pages/Preview'))

const PageLoader = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#0f0f1a' }}>
    <Spin size="large" />
  </div>
)

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<AuthGuard><MainLayout /></AuthGuard>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="models" element={<Models />} />
            <Route path="skeletons" element={<Skeletons />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="preview/:taskId" element={<Preview />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
