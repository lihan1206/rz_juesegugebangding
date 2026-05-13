import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider, App as AntApp } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import App from './App'
import './styles/global.css'

const theme = {
  token: {
    colorPrimary: '#6366f1',
    colorSuccess: '#10b981',
    colorWarning: '#f59e0b',
    colorError: '#ef4444',
    colorInfo: '#3b82f6',
    borderRadius: 10,
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: 14,
    colorBgBase: '#0f0f1a',
    colorTextBase: '#e2e8f0',
  },
  components: {
    Layout: {
      siderBg: '#12121f',
      headerBg: '#12121f',
      bodyBg: '#0f0f1a',
    },
    Menu: {
      darkItemBg: '#12121f',
      darkSubMenuItemBg: '#0f0f1a',
      darkItemSelectedBg: 'rgba(99,102,241,0.15)',
      darkItemHoverBg: 'rgba(99,102,241,0.08)',
    },
    Card: {
      colorBgContainer: '#1a1a2e',
      colorBorderSecondary: 'rgba(255,255,255,0.06)',
    },
    Table: {
      colorBgContainer: '#1a1a2e',
      headerBg: '#12121f',
      rowHoverBg: 'rgba(99,102,241,0.06)',
    },
    Modal: {
      contentBg: '#1a1a2e',
      headerBg: '#1a1a2e',
    },
    Input: {
      colorBgContainer: '#12121f',
      colorBorder: 'rgba(255,255,255,0.12)',
      activeBorderColor: '#6366f1',
    },
    Button: {
      defaultBg: 'transparent',
      defaultBorderColor: 'rgba(255,255,255,0.15)',
    },
  },
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ConfigProvider locale={zhCN} theme={theme}>
      <AntApp>
        <App />
      </AntApp>
    </ConfigProvider>
  </React.StrictMode>
)
