import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Button, Drawer, Tooltip } from 'antd'
import {
  ArrowLeft, ArrowRight, BookOpenText, ChartNoAxesCombined, ChevronRight,
  GraduationCap, Home, Menu, NotepadText, Sparkles,
} from 'lucide-react'
import { lectures, neighbours, noteLectures, slideLectures, type Lecture } from '../catalog'

function NavGroup({ label, items, icon }: {
  label: string; items: Lecture[]; icon: React.ReactNode
}) {
  return (
    <div className="nav-group">
      <div className="nav-group-title">{icon}{label}</div>
      {items.map((l) => (
        <NavLink
          key={l.id} to={l.route}
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <span className="nav-num">{l.number}</span>
          <span className="nav-label">
            <strong>{l.title}</strong>
            <small>{l.enTitle}</small>
          </span>
          <ChevronRight size={14} className="nav-chevron" />
        </NavLink>
      ))}
    </div>
  )
}

export default function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const current = lectures.find((l) => l.route === location.pathname)
  const { prev, next } = neighbours(location.pathname)
  const nav = (
    <>
      <Link to="/" className="brand" onClick={() => setOpen(false)}>
        <span className="brand-mark"><GraduationCap size={22} /></span>
        <span><strong>COMP2119</strong><small>算法与数据结构 · 交互课堂</small></span>
      </Link>
      <div className="nav-scroll">
        <NavLink to="/" className={({ isActive }) => `nav-item home-link ${isActive ? 'active' : ''}`} onClick={() => setOpen(false)}>
          <Home size={17} /><span className="nav-label"><strong>课程首页</strong><small>Course Home</small></span>
        </NavLink>
        <NavGroup label="课程讲义 · Slides" items={slideLectures} icon={<BookOpenText size={14} />} />
        <NavGroup label="补充笔记 · Notes" items={noteLectures} icon={<NotepadText size={14} />} />
      </div>
      <div className="nav-footer"><Sparkles size={14} /> 点开任意一节，边玩边学</div>
    </>
  )

  return (
    <div className="app-shell">
      <aside className="sidebar">{nav}</aside>
      <div className="main-column">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setOpen(true)} aria-label="打开目录"><Menu size={20} /></button>
          <div className="crumb">
            <span>{current ? (current.group === 'slide' ? '课程讲义' : '补充笔记') : '课程概览'}</span>
            <ChevronRight size={14} />
            <strong>{current ? `${current.title} · ${current.enTitle}` : 'Intro to Algorithms and Data Structures'}</strong>
          </div>
          <div className="topbar-actions">
            <Tooltip title="课程首页"><Button type="text" icon={<Home size={17} />} onClick={() => navigate('/')} /></Tooltip>
            <Button size="small" disabled={!prev} icon={<ArrowLeft size={14} />} onClick={() => prev && navigate(prev.route)}>上一节</Button>
            <Button size="small" type="primary" disabled={!next} onClick={() => next && navigate(next.route)}>
              下一节 <ArrowRight size={14} />
            </Button>
          </div>
        </header>
        <main className="content"><Outlet /></main>
        <footer className="site-footer">
          <ChartNoAxesCombined size={14} /> COMP2119 · Intro to Algorithms and Data Structures · 中文交互学习版
        </footer>
      </div>
      <Drawer open={open} onClose={() => setOpen(false)} placement="left" width={290} className="mobile-drawer" styles={{ body: { padding: 0 } }}>
        {nav}
      </Drawer>
    </div>
  )
}
