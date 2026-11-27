import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, BookOpenText, NotepadText, Sparkles, Braces, Waypoints } from 'lucide-react'
import { lectures, noteLectures, slideLectures, type Lecture } from '../catalog'
import { Keywords } from '../components/Teach'

function LectureCard({ l, i }: { l: Lecture; i: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(i * 0.035, 0.4), duration: 0.4 }}
      whileHover={{ y: -4 }}
    >
      <Link to={l.route} className="course-card">
        <div className="course-card-top">
          <span className="course-num">{l.number}</span>
          <span className="course-type">{l.group === 'slide' ? <><BookOpenText size={12} /> 讲义</> : <><NotepadText size={12} /> 笔记</>}</span>
        </div>
        <h3>{l.title}</h3>
        <p className="course-en">{l.enTitle}</p>
        <p className="course-summary">{l.summary}</p>
        <div className="course-cta">开始学习 <ArrowRight size={14} /></div>
      </Link>
    </motion.div>
  )
}

export default function Home() {
  return (
    <div className="home">
      <motion.div className="hero" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="hero-badge"><Sparkles size={14} /> 交互式学习平台 · Interactive Learning</div>
        <h1>算法与数据结构<br /><em>看得见的逻辑</em></h1>
        <p>COMP2119 · Intro to Algorithms and Data Structures。每一节课件都被改造成可操作的实验台：拖动、点击、播放动画，让抽象概念变得可见。</p>
        <Keywords items={['算法 Algorithm', '数据结构 Data Structure', '复杂度 Complexity', '交互可视化 Interactive Visualization']} />
        <div className="hero-stats">
          <div><strong>{slideLectures.length}</strong><span>讲义 Slides</span></div>
          <div><strong>{noteLectures.length}</strong><span>笔记 Notes</span></div>
          <div><strong>40+</strong><span>交互演示 Demos</span></div>
          <div><strong>100%</strong><span>中文讲解 Chinese</span></div>
        </div>
      </motion.div>

      <section className="home-section">
        <div className="home-section-head"><Waypoints size={19} /><h2>课程讲义</h2><span>Lecture Slides · 00—11</span></div>
        <div className="course-grid">{slideLectures.map((l, i) => <LectureCard key={l.id} l={l} i={i} />)}</div>
      </section>

      <section className="home-section">
        <div className="home-section-head"><Braces size={19} /><h2>补充笔记</h2><span>Lecture Notes · 专题练习</span></div>
        <div className="course-grid">{noteLectures.map((l, i) => <LectureCard key={l.id} l={l} i={i + 12} />)}</div>
      </section>

      <div className="home-tip">
        <Sparkles size={16} />
        <span>建议按顺序学习；每页底部可以用「上一节 / 下一节」继续。页面内的滑块、按钮和自动播放都可以自由尝试。</span>
        <span className="home-tip-count">共 {lectures.length} 个课件页面</span>
      </div>
    </div>
  )
}
