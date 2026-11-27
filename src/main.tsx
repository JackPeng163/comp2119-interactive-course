import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import 'antd/dist/reset.css'
import 'katex/dist/katex.min.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider theme={{ token: { colorPrimary: '#4f46e5', borderRadius: 9, fontFamily: "'Inter','PingFang SC','Microsoft YaHei',sans-serif" } }}>
      <BrowserRouter><App /></BrowserRouter>
    </ConfigProvider>
  </StrictMode>,
)
