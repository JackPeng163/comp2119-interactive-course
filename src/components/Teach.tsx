import { useEffect, useState, type ReactNode } from 'react'
import { Button, Slider, Tag, Tooltip } from 'antd'
import {
  ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Lightbulb,
  CheckCircle2, XCircle, BookOpen, Sigma,
} from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import katex from 'katex'

export function LectureHero({ number, title, en, keywords, intro }: {
  number: string; title: string; en: string; keywords: string[]; intro: ReactNode
}) {
  return (
    <div className="lec-hero" data-num={number}>
      <div className="lec-tag">Lecture {number} · 交互教学页面</div>
      <h1>{title}</h1>
      <div className="lec-en">{en}</div>
      <Keywords items={keywords} />
      <p className="lead" style={{ color: '#c9d7f2', marginTop: 16, marginBottom: 0 }}>{intro}</p>
    </div>
  )
}

export function Section({ index, title, en, children }: {
  index?: string; title: string; en?: string; children: ReactNode
}) {
  return (
    <section className="teach-section">
      <div className="section-head">
        {index && <span className="section-index">{index}</span>}
        <div>
          <h2>{title}</h2>
          {en && <p className="section-en">{en}</p>}
        </div>
      </div>
      {children}
    </section>
  )
}

export function Panel({ title, hint, children, accent = 'blue' }: {
  title: string; hint?: string; children: ReactNode; accent?: 'blue' | 'amber' | 'green' | 'violet'
}) {
  return (
    <div className={`panel panel-${accent}`}>
      <div className="panel-head">
        <span className="panel-dot" />
        <h3>{title}</h3>
        {hint && <span className="panel-hint">{hint}</span>}
      </div>
      <div className="panel-body">{children}</div>
    </div>
  )
}

export function Keywords({ items }: { items: string[] }) {
  return (
    <div className="keyword-row">
      <BookOpen size={15} className="keyword-icon" />
      {items.map((k) => <Tag key={k} color="blue" className="bilingual-tag">{k}</Tag>)}
    </div>
  )
}

export function Formula({ tex, block = false, caption }: {
  tex: string; block?: boolean; caption?: string
}) {
  const html = katex.renderToString(tex, {
    displayMode: block, throwOnError: false, strict: 'ignore', output: 'html',
  })
  return (
    <span className={block ? 'formula-block-wrap' : 'formula-inline'}>
      {block && <span className="formula-label"><Sigma size={13} /> 公式</span>}
      <span className={block ? 'formula-block' : ''} dangerouslySetInnerHTML={{ __html: html }} />
      {caption && <span className="formula-caption">{caption}</span>}
    </span>
  )
}

export function Note({ children, tone = 'info' }: {
  children: ReactNode; tone?: 'info' | 'warn' | 'success'
}) {
  const Icon = tone === 'warn' ? Lightbulb : tone === 'success' ? CheckCircle2 : BookOpen
  return (
    <div className={`note note-${tone}`}>
      <Icon size={17} />
      <div>{children}</div>
    </div>
  )
}

export function useSteps(total: number, delay = 1100) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  useEffect(() => {
    if (!playing) return
    if (step >= total - 1) { setPlaying(false); return }
    const t = window.setTimeout(() => setStep((s) => Math.min(total - 1, s + 1)), delay / speed)
    return () => window.clearTimeout(t)
  }, [playing, step, total, delay, speed])
  return {
    step, setStep, playing, setPlaying, speed, setSpeed,
    next: () => setStep((s) => Math.min(total - 1, s + 1)),
    prev: () => setStep((s) => Math.max(0, s - 1)),
    reset: () => { setPlaying(false); setStep(0) },
    toggle: () => { if (step >= total - 1) setStep(0); setPlaying((p) => !p) },
  }
}

export type StepControl = ReturnType<typeof useSteps>

export function StepControls({ ctrl, total, labels }: {
  ctrl: StepControl; total: number; labels?: string[]
}) {
  return (
    <div className="step-controls">
      <Button size="small" onClick={ctrl.reset} icon={<RotateCcw size={14} />}>重置</Button>
      <Button size="small" onClick={ctrl.prev} disabled={ctrl.step === 0} icon={<ChevronLeft size={14} />}>上一步</Button>
      <Button size="small" type="primary" onClick={ctrl.toggle} icon={ctrl.playing ? <Pause size={14} /> : <Play size={14} />}>
        {ctrl.playing ? '暂停' : '播放'}
      </Button>
      <Button size="small" onClick={ctrl.next} disabled={ctrl.step === total - 1} icon={<ChevronRight size={14} />}>下一步</Button>
      <div className="step-slider">
        <Slider
          min={0} max={total - 1} value={ctrl.step}
          onChange={(v) => { ctrl.setPlaying(false); ctrl.setStep(v) }}
          tooltip={{ formatter: (v) => labels?.[v ?? 0] ?? `步骤 ${(v ?? 0) + 1}` }}
        />
      </div>
      <span className="step-count">{ctrl.step + 1} / {total}</span>
    </div>
  )
}

export interface CodeLine { text: string; indent?: number; note?: string }

export function PseudoCode({ lines, active, title = '伪代码 Pseudocode' }: {
  lines: CodeLine[]; active?: number; title?: string
}) {
  return (
    <div className="pseudo">
      <div className="pseudo-head"><span className="pseudo-dots"><i /><i /><i /></span>{title}</div>
      <div className="pseudo-body">
        {lines.map((line, i) => (
          <motion.div
            key={i}
            className={`pseudo-line ${active === i ? 'active' : ''}`}
            animate={{ backgroundColor: active === i ? 'rgba(99,102,241,.14)' : 'transparent' }}
            transition={{ duration: 0.25 }}
          >
            <span className="pseudo-num">{String(i + 1).padStart(2, '0')}</span>
            <code style={{ paddingLeft: (line.indent ?? 0) * 20 }}>{line.text}</code>
            {line.note && <span className="pseudo-note">{line.note}</span>}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

export function Quiz({ question, options, answer, explanation }: {
  question: string; options: string[]; answer: number; explanation: string
}) {
  const [selected, setSelected] = useState<number | null>(null)
  return (
    <div className="quiz">
      <div className="quiz-q"><span className="quiz-badge">小测</span>{question}</div>
      <div className="quiz-options">
        {options.map((o, i) => (
          <button
            key={i}
            className={`quiz-option ${selected === null ? '' : i === answer ? 'correct' : i === selected ? 'wrong' : 'muted'}`}
            onClick={() => setSelected(i)}
          >
            <span className="quiz-letter">{String.fromCharCode(65 + i)}</span>{o}
            {selected !== null && i === answer && <CheckCircle2 size={16} />}
            {selected !== null && i === selected && i !== answer && <XCircle size={16} />}
          </button>
        ))}
      </div>
      <AnimatePresence>
        {selected !== null && (
          <motion.div className={`quiz-feedback ${selected === answer ? 'ok' : 'bad'}`}
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {selected === answer ? '✓ 回答正确！' : `✗ 正确答案是 ${String.fromCharCode(65 + answer)}。`} {explanation}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function DataArray({ values, highlight = [], sorted = [], label, unit, onCellClick }: {
  values: (number | string)[]; highlight?: number[]; sorted?: number[]; label?: string; unit?: string;
  onCellClick?: (i: number) => void
}) {
  const max = Math.max(...values.map((v) => Number(v) || 0), 1)
  return (
    <div className="data-array-wrap">
      {label && <div className="data-array-label">{label}</div>}
      <div className="data-array">
        {values.map((v, i) => (
          <motion.div
            key={`${i}-${v}`}
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`data-cell ${highlight.includes(i) ? 'hl' : ''} ${sorted.includes(i) ? 'done' : ''}`}
            onClick={onCellClick ? () => onCellClick(i) : undefined}
            style={{ height: `${Math.max(18, (Number(v) / max) * 68)}px`, cursor: onCellClick ? 'pointer' : 'default' }}
          >
            <span className="cell-val">{v}</span>
            <span className="cell-idx">{i}</span>
          </motion.div>
        ))}
      </div>
      {unit && <div className="data-array-unit">{unit}</div>}
    </div>
  )
}

export function CodeBlock({ code, language }: { code: string; language?: string }) {
  return (
    <div className="code-block">
      <div className="pseudo-head">{language ?? 'code'}</div>
      <pre><code>{code}</code></pre>
    </div>
  )
}

export function MiniTable({ head, rows, caption }: {
  head: string[]; rows: (string | ReactNode)[][]; caption?: string
}) {
  return (
    <div className="mini-table-wrap">
      {caption && <div className="mini-table-caption">{caption}</div>}
      <table className="mini-table">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  )
}

export function Toggle({ options, value, onChange }: {
  options: { label: string; value: string }[]; value: string; onChange: (v: string) => void
}) {
  return (
    <div className="toggle-row">
      {options.map((o) => (
        <Tooltip key={o.value} title={`切换到 ${o.label}`}>
          <button
            className={`toggle-btn ${value === o.value ? 'on' : ''}`}
            onClick={() => onChange(o.value)}
          >{o.label}</button>
        </Tooltip>
      ))}
    </div>
  )
}
