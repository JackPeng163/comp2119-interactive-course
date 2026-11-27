import { useMemo, useState } from 'react'
import { Button, Input, InputNumber } from 'antd'
import { motion } from 'motion/react'
import { Shuffle, Check, Route, Search, RotateCcw } from 'lucide-react'
import {
  Formula, LectureHero, Section, Panel, Note, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable, DataArray,
} from '../../components/Teach'

const five = [
  { id: 'finite', zh: '有穷性', en: 'Finiteness', desc: '必须在有限步后终止，不能无限循环。' },
  { id: 'definite', zh: '确定性', en: 'Definiteness', desc: '每一步的含义唯一明确，没有歧义。' },
  { id: 'input', zh: '输入', en: 'Input', desc: '有零个或多个来自规定域的输入。' },
  { id: 'output', zh: '输出', en: 'Output', desc: '有一个或多个与输入相关的结果。' },
  { id: 'effective', zh: '可行性', en: 'Effectiveness', desc: '每一步都是可精确执行的基本操作。' },
]

const candidates = [
  { name: '欧几里得算法求 GCD', detail: '反复取模，余数严格变小，必然终止', ok: ['finite', 'definite', 'input', 'output', 'effective'] },
  { name: 'while true: pass', detail: '永远不停机', ok: ['definite', 'input', 'effective'] },
  { name: '把数字“稍微变大一点”', detail: '指令含义模糊不清', ok: ['finite', 'input', 'output', 'effective'] },
]

function FeatureChecker() {
  const [checked, setChecked] = useState<string[]>(five.map((f) => f.id))
  const [idx, setIdx] = useState(0)
  const cand = candidates[idx]
  const pass = cand.ok.every((k) => checked.includes(k))
  return (
    <Panel title="算法五特征判定器" hint="Knuth 的五个条件" accent="violet">
      <p className="prose">勾选你认为一个合法算法必须具备的特征，再切换候选过程，看看它是否通过判定。</p>
      <div className="grid-3" style={{ marginTop: 14 }}>
        {five.map((f) => (
          <button key={f.id} className={`toggle-btn ${checked.includes(f.id) ? 'on' : ''}`}
            style={{ border: '1px solid #dde3f0', textAlign: 'left' }}
            onClick={() => setChecked((c) => c.includes(f.id) ? c.filter((x) => x !== f.id) : [...c, f.id])}>
            <strong>{f.zh}</strong><br /><small>{f.en}</small>
          </button>
        ))}
      </div>
      <div className="toggle-row" style={{ marginTop: 16 }}>
        {candidates.map((c, i) => <button key={c.name} className={`toggle-btn ${i === idx ? 'on' : ''}`} onClick={() => setIdx(i)}>{c.name}</button>)}
      </div>
      <motion.div key={idx} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="step-caption">
        <strong>{cand.detail}</strong><br />
        判断结果：{pass ? <span style={{ color: '#0d9488', fontWeight: 700 }}>✓ 满足全部 5 个特征，是算法</span>
          : <span style={{ color: '#e11d48', fontWeight: 700 }}>✗ 缺少：{five.filter((f) => !cand.ok.includes(f.id)).map((f) => f.zh).join('、')}</span>}
      </motion.div>
    </Panel>
  )
}

function gcdSteps(a0: number, b0: number) {
  const out: { a: number; b: number; r: number; done: boolean }[] = []
  let a = a0, b = b0
  for (let i = 0; i < 24; i++) {
    const r = a % b
    out.push({ a, b, r, done: r === 0 })
    if (r === 0) break
    a = b; b = r
  }
  return out
}

function GcdLab() {
  const [a, setA] = useState(544)
  const [b, setB] = useState(119)
  const steps = useMemo(() => gcdSteps(a, Math.max(1, b)), [a, b])
  const ctrl = useSteps(steps.length, 1000)
  const cur = steps[Math.min(ctrl.step, steps.length - 1)]
  const lines = [
    { text: 'procedure Euclid(a, b)', indent: 0 },
    { text: 'while b ≠ 0 do', indent: 1 },
    { text: 'r ← a mod b;  a ← b;  b ← r', indent: 2 },
    { text: 'return a', indent: 1 },
  ]
  const active = cur.done ? 3 : ctrl.step === 0 ? 0 : 2
  return (
    <Panel title="欧几里得算法：有限步真的会停" hint="输入 a, b 并播放">
      <div className="slider-row">
        <label>a =</label><InputNumber min={1} max={9999} value={a} onChange={(v) => { setA(v ?? 1); ctrl.reset() }} />
        <label>b =</label><InputNumber min={1} max={9999} value={b} onChange={(v) => { setB(v ?? 1); ctrl.reset() }} />
        <Button icon={<RotateCcw size={14} />} onClick={ctrl.reset}>重置</Button>
      </div>
      <Formula tex={String.raw`\gcd(a,b)=\gcd(b,a\bmod b),\qquad a=qb+r,\ 0\le r<b`} block caption="每一步余数 r 严格变小，因此过程必然终止（有穷性）。" />
      <div className="grid-2" style={{ marginTop: 8 }}>
        <div>
          <PseudoCode lines={lines} active={active} />
          <StepControls ctrl={ctrl} total={steps.length} labels={steps.map((s) => `${s.a} mod ${s.b} = ${s.r}`)} />
        </div>
        <div>
          <MiniTable head={['轮次', 'a', 'b', 'r = a mod b', '说明']}
            rows={steps.slice(0, ctrl.step + 1).map((s, i) => [
              i + 1, s.a, s.b, s.r, s.done ? '余数为 0，返回 a' : `令 a←${s.b}, b←${s.r}`,
            ])} />
          <div className="step-caption">
            当前：<Formula tex={`${cur.a}\\bmod ${cur.b}=${cur.r}`} /> · 最终 <Formula tex={`\\gcd(${a},${b})=${steps[steps.length - 1].a}`} />
          </div>
        </div>
      </div>
    </Panel>
  )
}

function SortContract() {
  const [arr, setArr] = useState<number[]>([5, 2, 8, 2])
  const [pick, setPick] = useState<number | null>(null)
  const sorted = [...arr].sort((x, y) => x - y)
  const ok = arr.every((v, i) => i === 0 || arr[i - 1] <= v)
  const swap = (i: number) => {
    if (pick === null) { setPick(i); return }
    const next = [...arr]; [next[pick], next[i]] = [next[i], next[pick]]
    setArr(next); setPick(null)
  }
  return (
    <Panel title="排序问题的契约：什么才算正确？" hint="点击两个方块交换它们" accent="green">
      <p className="prose">问题（Problem）定义的是<strong>输入 / 输出关系</strong>，而不是具体做法。排序的契约只要求输出是输入的某种排列且非递减。</p>
      <Formula tex={String.raw`\text{Input: }A=\langle a_1,\ldots,a_n\rangle;\quad \text{Output: }B=\langle b_1,\ldots,b_n\rangle,\ b_1\le\cdots\le b_n`} block />
      <DataArray values={arr} highlight={pick === null ? [] : [pick]} sorted={ok ? arr.map((_, i) => i) : []} label="当前排列（点击两次交换位置）" onCellClick={swap} />
      <div className="metric-row">
        <div className="metric"><strong>{arr.join(', ')}</strong><span>当前输入 A</span></div>
        <div className="metric"><strong>{sorted.join(', ')}</strong><span>一个正确输出 B</span></div>
        <div className="metric"><strong style={{ color: ok ? '#0d9488' : '#e11d48' }}>{ok ? '✓ 合法' : '✗ 未排序'}</strong><span>是否满足契约</span></div>
      </div>
      <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
        <Button icon={<Shuffle size={14} />} onClick={() => setArr([...arr].sort(() => Math.random() - 0.5))}>打乱</Button>
        <Button type="primary" icon={<Check size={14} />} onClick={() => setArr(sorted)}>给出正确输出</Button>
      </div>
      <Note tone="info">同一个问题可以有许多算法：插入排序、归并排序、快速排序……它们都满足同一个契约。</Note>
    </Panel>
  )
}

const nodes: Record<string, { x: number; y: number }> = {
  A: { x: 60, y: 120 }, B: { x: 230, y: 55 }, C: { x: 230, y: 185 },
  D: { x: 390, y: 120 }, E: { x: 540, y: 120 },
}
const edges: [string, string, number][] = [
  ['A', 'B', 5], ['A', 'C', 4], ['B', 'D', 4], ['C', 'D', 3], ['D', 'E', 5], ['C', 'E', 9],
]

function ShortestPath() {
  const [path, setPath] = useState<string[]>(['A'])
  const cost = path.slice(1).reduce((sum, n, i) => {
    const e = edges.find(([u, v]) => (u === path[i] && v === n) || (v === path[i] && u === n))
    return sum + (e?.[2] ?? 0)
  }, 0)
  const click = (n: string) => {
    const last = path[path.length - 1]
    if (edges.some(([u, v]) => (u === last && v === n) || (v === last && u === n))) setPath([...path, n])
    else setPath([n])
  }
  return (
    <Panel title="最短路径：把地图变成计算问题" hint="依次点击相邻城市构造路径">
      <div className="svg-stage">
        <svg width="620" height="240" viewBox="0 0 620 240">
          {edges.map(([u, v, w]) => {
            const active = path.some((n, i) => i < path.length - 1 && ((n === u && path[i + 1] === v) || (n === v && path[i + 1] === u)))
            return (
              <g key={`${u}${v}`}>
                <line x1={nodes[u].x} y1={nodes[u].y} x2={nodes[v].x} y2={nodes[v].y}
                  stroke={active ? '#f59e0b' : '#b9c6df'} strokeWidth={active ? 5 : 2.5} strokeLinecap="round" />
                <text x={(nodes[u].x + nodes[v].x) / 2} y={(nodes[u].y + nodes[v].y) / 2 - 7}
                  textAnchor="middle" fontSize="12" fontWeight="700" fill={active ? '#b45309' : '#52607a'}>{w} km</text>
              </g>
            )
          })}
          {Object.entries(nodes).map(([n, p]) => (
            <g key={n} onClick={() => click(n)} style={{ cursor: 'pointer' }}>
              <circle cx={p.x} cy={p.y} r="21" fill={path.includes(n) ? '#4f46e5' : '#fff'} stroke={path.includes(n) ? '#4338ca' : '#94a3b8'} strokeWidth="2" />
              <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill={path.includes(n) ? '#fff' : '#16213b'}>{n}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="metric-row">
        <div className="metric"><strong>{path.join(' → ')}</strong><span>你选择的路径</span></div>
        <div className="metric"><strong>{cost} km</strong><span>总长度</span></div>
        <div className="metric"><strong>12 km</strong><span>最短：A → C → D → E</span></div>
      </div>
      <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
        <Button icon={<Route size={14} />} onClick={() => setPath(['A', 'C', 'D', 'E'])}>展示最短路线</Button>
        <Button onClick={() => setPath(['A'])}>清空</Button>
      </div>
      <Note tone="success">同一张地图是一个实例；最短路问题还可以使用 Dijkstra、Bellman–Ford、A* 等不同算法求解。</Note>
    </Panel>
  )
}

function TextSearch() {
  const text = 'ABRACADABRA'
  const [pat, setPat] = useState('ABRA')
  const hits: number[] = []
  for (let i = 0; i + pat.length <= text.length; i++) if (text.slice(i, i + pat.length) === pat) hits.push(i + 1)
  return (
    <Panel title="文本查找：位置也是数据" hint="修改查找词 P">
      <div className="slider-row"><label>查找词 P =</label>
        <Input value={pat} onChange={(e) => setPat(e.target.value.toUpperCase().slice(0, 6))} style={{ maxWidth: 180 }} />
        <Button icon={<Search size={14} />} onClick={() => setPat('ABRA')}>示例 ABRA</Button>
      </div>
      <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', marginTop: 8 }}>
        {text.split('').map((c, i) => (
          <motion.div key={i} animate={{ scale: hits.some((h) => i + 1 >= h && i + 1 < h + pat.length) ? 1.14 : 1 }}
            style={{
              position: 'relative', width: 34, height: 40, display: 'grid', placeItems: 'center', borderRadius: 7,
              background: hits.some((h) => i + 1 >= h && i + 1 < h + pat.length) ? '#fbbf24' : '#eef2ff',
              fontWeight: 700, fontFamily: 'ui-monospace, monospace',
            }}>
            {c}<small style={{ position: 'absolute', marginTop: 46, color: '#8591a8', fontSize: 9 }}>{i + 1}</small>
          </motion.div>
        ))}
      </div>
      <div className="step-caption" style={{ marginTop: 46 }}>
        文本 T = {text}（编号从 1 开始）；P = {pat || '∅'}；可接受输出 = <strong>{hits.length ? `{${hits.join(', ')}}` : '∅'}</strong>
      </div>
    </Panel>
  )
}

export default function L00() {
  return (
    <div>
      <LectureHero number="00" title="什么是算法？" en="What Is an Algorithm? · Introduction to Algorithms"
        keywords={['算法 Algorithm', '问题 Problem', '实例 Instance', '正确性 Correctness', '数据结构 Data Structure', '抽象 Abstraction']}
        intro="计算机只是工具；本课程研究的是问题（Problem）、表示（Representation）与算法（Algorithm）。一个算法是输入到输出的有限、明确、可执行的规则序列。" />
      <Section index="01" title="算法的五个特征" en="Knuth's five features">
        <p className="lead">Knuth 用五个特征刻画算法；注意这份刻画<strong>既没有提到编程语言，也没有提到计算机</strong>。算法比计算机更古老：欧几里得（约公元前 300 年）的 GCD 算法就是一个例子。</p>
        <FeatureChecker />
      </Section>
      <Section index="02" title="先定义问题，再谈正确" en="Define the problem first">
        <div className="grid-2">
          <SortContract />
          <Panel title="算法 ≠ 程序" hint="Algorithm vs Program">
            <MiniTable head={['算法 Algorithm', '程序 Program']} rows={[
              ['抽象的方法（abstract method）', '具体的实现（concrete implementation）'],
              ['文字、伪代码、图示', 'Python、C++、Java …'],
              ['取决于问题与假设', '取决于语言与运行环境'],
            ]} />
            <Note tone="info">一个算法可以用不同程序实现；AI 可以高效帮助实现，但问题建模与正确性判断仍由人负责。</Note>
            <PseudoCode title="伪代码 InsertionSort(A)" lines={[
              { text: 'for i ← 2 to n do', indent: 0 },
              { text: 'x ← A[i];  j ← i − 1', indent: 1 },
              { text: 'while j ≥ 1 and A[j] > x do', indent: 1 },
              { text: 'A[j+1] ← A[j];  j ← j − 1', indent: 2 },
              { text: 'A[j+1] ← x', indent: 1 },
              { text: 'return A', indent: 0 },
            ]} />
          </Panel>
        </div>
      </Section>
      <Section index="03" title="可执行的规则：GCD" en="Euclid's algorithm in action">
        <GcdLab />
      </Section>
      <Section index="04" title="从现实世界到计算问题" en="Modeling: map, text and data">
        <div className="grid-2"><ShortestPath /><TextSearch /></div>
        <Note tone="info">数据结构（Data Structure）是对值与关系的一种组织方式：顺序记录了“位置”，连线记录了“关系”。算法能利用的组织方式，决定了它能高效看到什么。</Note>
      </Section>
      <Section index="05" title="这门课学什么" en="What should students learn?">
        <MiniTable head={['环节', '英文', '要点']} rows={[
          ['① 抽象与建模', 'Abstraction & Modeling', '把现实问题变成计算问题'],
          ['② 算法设计', 'Algorithm Design', '提出解决问题的步骤'],
          ['③ 数据表示', 'Data Representation', '选择适合算法的数据结构'],
          ['④ 分析', 'Analysis', '证明正确性，分析时间与空间'],
          ['⑤ 实现', 'Implementation', '用编程语言落地（本课不重点覆盖）'],
          ['⑥ AI 协作', 'AI assistance', 'AI 可辅助各阶段，人类负责验证与决策'],
        ]} />
        <Note tone="warn">课程作业鼓励使用 LaTeX 与 AI，但需在提交中说明 AI 使用情况；期中与期末为闭卷，不允许使用 AI。</Note>
      </Section>
      <Section index="06" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz question="排序问题（Sorting Problem）规定的是什么？"
            options={['必须使用插入排序', '输出是输入的排列且非递减', '输入必须互不相同', '每一步都必须由计算机执行']}
            answer={1} explanation="问题只规定合法输入与输出关系；具体算法可以自由选择。" />
          <Quiz question="下面哪一项最可能违反 Knuth 的“有穷性”？"
            options={['while true: pass', 'gcd(544,119)', 'A[j+1] ← x', 'return A']}
            answer={0} explanation="永不终止的过程不满足 Finiteness，因此不是算法。" />
        </div>
      </Section>
    </div>
  )
}
