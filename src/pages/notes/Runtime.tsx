import { useMemo, useState } from 'react'
import { Button, InputNumber, Slider } from 'antd'
import { motion } from 'motion/react'
import { RotateCcw, Search } from 'lucide-react'
import {
  LectureHero, Section, Panel, Note, Formula, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable, Toggle,
} from '../../components/Teach'

type Scale = 'linear' | 'log'

const series = [
  { name: 'log₂ n', color: '#0d9488', fn: (x: number) => Math.log2(Math.max(1, x)) },
  { name: 'n', color: '#4f46e5', fn: (x: number) => x },
  { name: 'n log₂ n', color: '#7c3aed', fn: (x: number) => x * Math.log2(Math.max(1, x)) },
  { name: 'n²', color: '#f59e0b', fn: (x: number) => x * x },
  { name: '2ⁿ', color: '#e11d48', fn: (x: number) => 2 ** x },
]

function fmt(v: number): string {
  if (!isFinite(v)) return '∞'
  if (v === 0) return '0'
  if (v >= 1e6 || v < 0.01) return v.toExponential(2)
  return Number(v.toFixed(2)).toLocaleString()
}

function ComplexityLab() {
  const [n, setN] = useState(20)
  const [scale, setScale] = useState<Scale>('log')
  const W = 620
  const H = 250
  const x0 = 52
  const yTop = 18
  const y0 = 202
  const maxX = Math.max(2, n)
  const xs = useMemo(() => Array.from({ length: n }, (_, i) => i + 1), [n])
  const project = (v: number) => scale === 'log' ? Math.log10(Math.max(1, v)) : v
  const maxY = useMemo(() => Math.max(
    1, ...series.flatMap((s) => xs.map((x) => project(s.fn(x)))),
  ), [xs, scale])
  const px = (x: number) => x0 + ((x - 1) / (maxX - 1)) * (W - x0 - 16)
  const py = (v: number) => y0 - (project(v) / maxY) * (y0 - yTop)
  const points = (fn: (x: number) => number) => xs.map((x) => `${px(x)},${py(fn(x))}`).join(' ')
  const grid = useMemo(() => {
    if (scale === 'log') {
      const out: { y: number; label: string }[] = []
      for (let k = 0; k <= Math.floor(maxY); k++) out.push({ y: py(10 ** k), label: `10^${k}` })
      return out
    }
    return [0, 1, 2, 3, 4].map((k) => ({ y: y0 - (k / 4) * (y0 - yTop), label: fmt(maxY * k / 4) }))
  }, [scale, maxY, n])

  return (
    <Panel title="增长率对照台" hint="拖动 n，观察五条曲线分道扬镳" accent="violet">
      <div className="slider-row">
        <label>输入规模 n =</label><b style={{ color: '#4f46e5', minWidth: 30 }}>{n}</b>
        <Slider min={1} max={60} value={n} onChange={setN} />
      </div>
      <div className="slider-row">
        <label>纵轴</label>
        <Toggle value={scale} onChange={(v) => setScale(v as Scale)}
          options={[{ label: '线性坐标', value: 'linear' }, { label: '对数坐标', value: 'log' }]} />
        <Button size="small" icon={<RotateCcw size={13} />} onClick={() => { setN(20); setScale('log') }}>恢复</Button>
      </div>
      <p className="prose">同一规模 n 下，五个典型函数的取值如下。指数项 2ⁿ 在 n 稍大时迅速爆炸；线性坐标里其他曲线被“压扁”，切到对数坐标才能同时看清。</p>

      <div className="svg-stage">
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '100%', height: 'auto' }}>
          {grid.map((g, i) => (
            <g key={i}>
              <line x1={x0} y1={g.y} x2={W - 12} y2={g.y} stroke="#e3e8f2" strokeDasharray="4 4" />
              <text x={x0 - 7} y={g.y + 4} textAnchor="end" fontSize="9" fill="#8591a8">{g.label}</text>
            </g>
          ))}
          <line x1={x0} y1={y0} x2={W - 12} y2={y0} stroke="#94a3b8" />
          {[1, Math.max(2, Math.floor(n / 4)), Math.max(3, Math.floor(n / 2)), Math.max(4, Math.floor(3 * n / 4)), n]
            .filter((v, i, a) => a.indexOf(v) === i && v <= maxX)
            .map((v) => (
              <text key={v} x={px(v)} y={y0 + 15} textAnchor="middle" fontSize="10" fill="#52607a">{v}</text>
            ))}
          {series.map((s) => (
            <g key={s.name}>
              <polyline points={points(s.fn)} fill="none" stroke={s.color} strokeWidth="2.6" strokeLinejoin="round" />
              <circle cx={px(n)} cy={py(s.fn(n))} r="4" fill={s.color} stroke="#fff" strokeWidth="1.5" />
            </g>
          ))}
          <line x1={px(n)} y1={yTop - 6} x2={px(n)} y2={y0} stroke="#6366f1" strokeDasharray="3 3" strokeWidth="1.2" />
        </svg>
        <div className="legend">
          {series.map((s) => <span key={s.name}><i style={{ background: s.color }} /> {s.name}</span>)}
        </div>
      </div>

      <MiniTable head={['增长函数', `n = ${n} 时的值`, '含义 / 典型来源']} rows={[
        ['log₂ n', fmt(Math.log2(Math.max(1, n))), '二分查找的循环轮数'],
        ['n', fmt(n), '数组求和的加法次数'],
        ['n log₂ n', fmt(n * Math.log2(Math.max(1, n))), '归并排序等量级'],
        ['n²', fmt(n * n), '两层嵌套循环的量级'],
        ['2ⁿ', fmt(2 ** n), '枚举全部子集'],
      ]} caption="数值按双精度浮点计算；超过 10⁶ 自动改用科学计数法，避免大数溢出显示。" />

      <MiniTable head={['讲义算法', '实际工作量', `n = ${n}`]} rows={[
        ['SUM 数组求和', 'n 次加法', fmt(n)],
        ['COUNT EQUAL PAIRS', 'n(n−1)/2 次比较', fmt(n * (n - 1) / 2)],
        ['BINARY SEARCH', '≤ ⌊log₂ n⌋+1 轮', Math.floor(Math.log2(Math.max(1, n))) + 1],
        ['SEARCH 子集枚举', '2ⁿ⁺¹ − 1 次调用', fmt(2 ** (n + 1) - 1)],
      ]} caption="这些上界描述的是“给出的那个算法”，不是问题本身；同一问题换算法可能有不同运行时间。" />
    </Panel>
  )
}

const ARR = [2, 5, 8, 12, 16, 23, 38]

type SearchFrame = {
  l: number
  r: number
  m: number | null
  found: boolean
  note: string
  activeLine: number
  dead: number[]
}

function searchTrace(target: number): SearchFrame[] {
  const frames: SearchFrame[] = []
  let l = 0
  let r = ARR.length - 1
  const dead = new Set<number>()
  const push = (m: number | null, note: string, activeLine: number, found = false) => {
    frames.push({ l, r, m, found, note, activeLine, dead: [...dead] })
  }
  push(null, `初始候选区间 [0, ${r}]，共 ${r + 1} 个元素。`, 1)
  let iter = 0
  while (l <= r) {
    iter += 1
    const m = l + Math.floor((r - l) / 2)
    push(m, `第 ${iter} 轮：m = ${m}，A[m] = ${ARR[m]}。`, 4)
    if (ARR[m] === target) {
      push(m, `A[m] = ${target}，命中，返回下标 ${m}。`, 5, true)
      break
    }
    if (ARR[m] < target) {
      for (let k = l; k <= m; k++) dead.add(k)
      l = m + 1
      push(m, `A[m] < ${target}：丢弃下标 ≤ ${m}，新区间 [${l}, ${r}]。`, 7)
    } else {
      for (let k = m; k <= r; k++) dead.add(k)
      r = m - 1
      push(m, `A[m] > ${target}：丢弃下标 ≥ ${m}，新区间 [${l}, ${r}]。`, 9)
    }
  }
  if (!frames.some((f) => f.found)) push(null, `区间为空，${target} 不在数组中，返回 −1。`, 10)
  return frames
}

function BinarySearchLab() {
  const [target, setTarget] = useState(16)
  const frames = useMemo(() => searchTrace(target), [target])
  const ctrl = useSteps(frames.length, 900)
  const frame = frames[Math.min(ctrl.step, frames.length - 1)]
  const lines = [
    { text: 'function BINARY SEARCH(A, x)', indent: 0 },
    { text: 'ℓ ← 0;  r ← n − 1', indent: 1 },
    { text: 'while ℓ ≤ r do', indent: 1 },
    { text: 'm ← ℓ + ⌊(r − ℓ)/2⌋', indent: 2 },
    { text: 'if A[m] = x then', indent: 2 },
    { text: 'return m', indent: 3 },
    { text: 'else if A[m] < x then', indent: 2 },
    { text: 'ℓ ← m + 1', indent: 3 },
    { text: 'else', indent: 2 },
    { text: 'r ← m − 1', indent: 3 },
    { text: 'return −1', indent: 1 },
  ]
  return (
    <Panel title="二分查找：每轮砍掉一半" hint="改目标值并逐步播放" accent="green">
      <div className="slider-row">
        <label>目标 x =</label>
        <InputNumber min={0} max={50} value={target}
          onChange={(v) => { setTarget(v ?? 16); ctrl.reset() }} />
        <Button size="small" icon={<Search size={13} />} onClick={() => { setTarget(16); ctrl.reset() }}>示例 x=16</Button>
      </div>
      <Formula tex={String.raw`q\to\lfloor q/2\rfloor \Longrightarrow k>\log_2 n\ \text{后区间为空},\quad \text{轮数}\le\lfloor\log_2 n\rfloor+1`} block caption="有序数组让每次比较都能安全地丢弃一半候选。" />
      <div className="grid-2">
        <div>
          <PseudoCode lines={lines} active={frame.activeLine} title="BINARY SEARCH(A, x) · 有序数组" />
          <StepControls ctrl={ctrl} total={frames.length} labels={frames.map((f) => f.note)} />
        </div>
        <div>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {ARR.map((v, i) => {
              const isFound = frame.found && i === frame.m
              const isMid = i === frame.m && !isFound
              const isDead = frame.dead.includes(i)
              const live = !isDead && !isMid && !isFound
              return (
                <motion.div key={i} animate={{ scale: isMid || isFound ? 1.12 : 1 }}
                  style={{
                    width: 42, height: 44, display: 'grid', placeItems: 'center', borderRadius: 8,
                    fontWeight: 800,
                    background: isFound ? '#0d9488' : isMid ? '#f59e0b' : live ? '#eef2ff' : '#e2e8f0',
                    color: isFound ? '#fff' : isMid ? '#fff' : live ? '#4f46e5' : '#94a3b8',
                  }}>
                  {v}
                  <small style={{ position: 'absolute', marginTop: 56, fontSize: 9, color: '#8591a8' }}>{i}</small>
                </motion.div>
              )
            })}
          </div>
          <div className="legend" style={{ marginTop: 26 }}>
            <span><i style={{ background: '#eef2ff' }} /> 当前候选 [ℓ, r]</span>
            <span><i style={{ background: '#f59e0b' }} /> 中点 m</span>
            <span><i style={{ background: '#e2e8f0' }} /> 已丢弃</span>
            <span><i style={{ background: '#0d9488' }} /> 命中</span>
          </div>
          <div className="step-caption" style={{ marginTop: 12, borderLeftColor: frame.found ? '#0d9488' : '#4f46e5' }}>
            <strong>{frame.note}</strong><br />
            ℓ = {frame.l}, r = {frame.r}, m = {frame.m ?? '—'}　|　区间长度 {Math.max(0, frame.r - frame.l + 1)}　|　已用 {ctrl.step + 1} / {frames.length} 步
          </div>
        </div>
      </div>
      <Note tone="success">若目标大于所有元素，每轮恰好留下 ⌊q/2⌋ 个候选，因此 ⌊log₂ n⌋+1 轮的下界也能达到；最好情况第一次中点就命中，为 O(1)。</Note>
    </Panel>
  )
}

export default function Runtime() {
  return (
    <div>
      <LectureHero number="N2" title="典型运行时间" en="Some Typical Running Times · Growth Rates in Practice"
        keywords={['运行时间 Running Time', '输入规模 Input Size', '线性 Linear', '对数 Logarithmic', '平方 Quadratic', '指数 Exponential', 'O 记号 Big-O']}
        intro="同样是“上界 O(·)”，不同增长率在规模变大时天差地别。用统一成本模型数一数算法真正做了多少次基本操作：n 次、n(n−1)/2 次、log₂n 轮，还是 2ⁿ 次。" />

      <Section index="01" title="成本模型与四类算法" en="Cost model and four algorithms">
        <p className="lead">n 是数组 A[0…n−1] 的元素个数；假设数值、下标与中间和都能放进一个机器字，数组访问、算术、比较与布尔运算都是常数时间。下面的上界都用 <Formula tex={String.raw`O(\cdot)`} /> 表示。</p>
        <div className="grid-2">
          <Panel title="线性与平方" hint="O(n) / O(n²)">
            <p className="prose">数组求和恰好做 n 次加法；统计相等对要检查每一对 i&lt;j，共 <Formula tex={String.raw`\frac{n(n-1)}{2}`} /> 次比较——即使所有元素都不同也要照做。</p>
            <Formula tex={String.raw`\sum_{j=1}^{n-1} j=\frac{n(n-1)}{2}=O(n^2)`} block />
            <PseudoCode title="COUNT EQUAL PAIRS" lines={[
              { text: 'c ← 0', indent: 1 },
              { text: 'for i ← 0 to n−2 do', indent: 1 },
              { text: 'for j ← i+1 to n−1 do', indent: 2 },
              { text: 'if A[i] = A[j] then c ← c+1', indent: 3 },
              { text: 'return c', indent: 1 },
            ]} />
          </Panel>
          <Panel title="对数与指数" hint="O(log n) / O(2ⁿ)" accent="amber">
            <p className="prose">二分查找每轮把候选区间对半砍；子集枚举则把每个元素“选 / 不选”都试一遍，递归树在深度 d 有 2ᵈ 个节点。</p>
            <Formula tex={String.raw`1+2+4+\cdots+2^n=2^{n+1}-1=O(2^n)`} block />
            <Note tone="warn">二分查找要求数组<strong>已经有序</strong>；排序的代价不属于该算法。若数组无序，二分查找的前提就不成立。</Note>
          </Panel>
        </div>
      </Section>

      <Section index="02" title="交互：五条增长曲线" en="Compare log n, n, n log n, n² and 2ⁿ">
        <ComplexityLab />
      </Section>

      <Section index="03" title="交互：二分查找的区间收缩" en="Watch the interval halve">
        <BinarySearchLab />
      </Section>

      <Section index="04" title="把这些数字记在心里" en="What to remember">
        <MiniTable head={['实际工作量', '上界', '直觉', '典型算法']} rows={[
          ['n', 'O(n)', '每个元素看一次', '数组求和 SUM'],
          ['n(n−1)/2', 'O(n²)', '每一对都试一次', '统计相等对'],
          ['⌊log₂ n⌋+1', 'O(log n)', '反复对半', '二分查找 BINARY SEARCH'],
          ['2ⁿ⁺¹−1', 'O(2ⁿ)', '枚举所有子集', '子集和 SEARCH'],
        ]} />
        <Note tone="info">n=100 时：n=100，n²=4950，log₂n≈6.6，而 2¹⁰⁰≈1.3×10³⁰。指数增长很快让“精确算法”不可行——这正是后来要讨论复杂度分界的原因。</Note>
      </Section>

      <Section index="05" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz question="n = 1000 时，下列哪个增长函数的值最小？"
            options={['log₂ n', 'n', 'n log₂ n', 'n²']} answer={0}
            explanation="log₂1000≈10，远小于 n=1000、n log n≈10000、n²=10⁶。规模越大，对数越显得“几乎不增长”。" />
          <Quiz question="统计相等对的双重循环一共执行多少次 A[i]=A[j] 比较（n=100）？"
            options={['100', '4950', '10000', '5050']} answer={1}
            explanation="比较次数为 n(n−1)/2 = 100×99/2 = 4950；这是 O(n²) 而非 O(n)，即使元素全不同也照比。" />
        </div>
      </Section>
    </div>
  )
}
