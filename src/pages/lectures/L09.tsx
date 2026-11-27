import { useMemo, useState } from 'react'
import { Button, Input, Slider } from 'antd'
import { RotateCcw, Shuffle } from 'lucide-react'
import {
  Formula, LectureHero, Section, Panel, Note, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable, DataArray, Toggle,
} from '../../components/Teach'

type Line = { text: string; indent?: number; note?: string }
type Algo = 'bubble' | 'insertion' | 'selection'

function parseArray(text: string): number[] {
  return text.split(/[,，\s]+/).map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n)).slice(0, 10)
}
function inversions(a: number[]): number {
  let c = 0
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) c++
  return c
}

interface SortSnap {
  arr: number[]
  comparing: number[]
  swapping: number[]
  sorted: number[]
  line: number
  desc: string
  cmps: number
  swaps: number
  done?: boolean
}

function bubbleSnaps(input: number[]): SortSnap[] {
  const a = [...input]
  const out: SortSnap[] = []
  let cmps = 0
  let swaps = 0
  const sorted: number[] = []
  out.push({ arr: [...a], comparing: [], swapping: [], sorted: [], line: 0,
    desc: `冒泡排序：初始 ${a.join(', ')}`, cmps, swaps })
  for (let end = a.length - 1; end >= 1; end--) {
    out.push({ arr: [...a], comparing: [], swapping: [], sorted: [...sorted], line: 1,
      desc: `第 ${a.length - end} 趟：扫描 A[1..${end + 1}]`, cmps, swaps })
    let changed = false
    for (let j = 0; j < end; j++) {
      cmps++
      out.push({ arr: [...a], comparing: [j, j + 1], swapping: [], sorted: [...sorted], line: 3,
        desc: `比较 A[${j + 1}]=${a[j]} 与 A[${j + 2}]=${a[j + 1]}`, cmps, swaps })
      if (a[j] > a[j + 1]) {
        ;[a[j], a[j + 1]] = [a[j + 1], a[j]]
        swaps++
        changed = true
        out.push({ arr: [...a], comparing: [], swapping: [j, j + 1], sorted: [...sorted], line: 4,
          desc: `交换（严格逆序）→ ${a.slice(0, end + 1).join(', ')}`, cmps, swaps })
      }
    }
    sorted.unshift(end)
    out.push({ arr: [...a], comparing: [], swapping: [], sorted: [...sorted], line: 2,
      desc: `本趟最大值归位到 A[${end + 1}]${changed ? '' : '（无交换，可提前停止）'}`, cmps, swaps })
  }
  out.push({ arr: [...a], comparing: [], swapping: [], sorted: a.map((_, i) => i), line: 5,
    desc: '排序完成：后缀已全部有序', cmps, swaps, done: true })
  return out
}

function insertionSnaps(input: number[]): SortSnap[] {
  const a = [...input]
  const out: SortSnap[] = []
  let cmps = 0
  let swaps = 0
  out.push({ arr: [...a], comparing: [], swapping: [], sorted: a.length ? [0] : [], line: 0,
    desc: `插入排序：初始前缀 A[1] = ${a[0] ?? '—'} 已有序`, cmps, swaps })
  for (let i = 1; i < a.length; i++) {
    const prefix = Array.from({ length: i }, (_, k) => k)
    out.push({ arr: [...a], comparing: [], swapping: [], sorted: prefix, line: 1,
      desc: `把 A[${i + 1}]=${a[i]} 插入有序前缀 A[1..${i}]`, cmps, swaps })
    let j = i - 1
    while (j >= 0) {
      cmps++
      out.push({ arr: [...a], comparing: [j, j + 1], swapping: [], sorted: prefix, line: 3,
        desc: `比较 A[${j + 1}]=${a[j]} > A[${j + 2}]=${a[j + 1]} ?`, cmps, swaps })
      if (a[j] > a[j + 1]) {
        ;[a[j], a[j + 1]] = [a[j + 1], a[j]]
        swaps++
        out.push({ arr: [...a], comparing: [], swapping: [j, j + 1], sorted: prefix, line: 4,
          desc: `相邻交换，把 ${a[j + 1]} 左移到位置 ${j + 1}`, cmps, swaps })
        j--
      } else break
    }
    out.push({ arr: [...a], comparing: [], swapping: [], sorted: Array.from({ length: i + 1 }, (_, k) => k),
      line: 2, desc: `插入完成，有序前缀扩展到长度 ${i + 1}`, cmps, swaps })
  }
  out.push({ arr: [...a], comparing: [], swapping: [], sorted: a.map((_, i) => i), line: 5,
    desc: '排序完成：整个数组有序', cmps, swaps, done: true })
  return out
}

function selectionSnaps(input: number[]): SortSnap[] {
  const a = [...input]
  const out: SortSnap[] = []
  let cmps = 0
  let swaps = 0
  const sorted: number[] = []
  out.push({ arr: [...a], comparing: [], swapping: [], sorted: [], line: 0,
    desc: `选择排序：初始 ${a.join(', ')}`, cmps, swaps })
  for (let i = a.length - 1; i >= 1; i--) {
    out.push({ arr: [...a], comparing: [], swapping: [], sorted: [...sorted], line: 1,
      desc: `在 A[1..${i + 1}] 中寻找最大值`, cmps, swaps })
    let maxIdx = i
    for (let j = 0; j < i; j++) {
      cmps++
      out.push({ arr: [...a], comparing: [j, maxIdx], swapping: [], sorted: [...sorted], line: 3,
        desc: `比较 A[${j + 1}]=${a[j]} 与当前最大 A[${maxIdx + 1}]=${a[maxIdx]}`, cmps, swaps })
      if (a[j] > a[maxIdx]) maxIdx = j
    }
    out.push({ arr: [...a], comparing: [], swapping: [], sorted: [...sorted], line: 2,
      desc: `选定最大值 ${a[maxIdx]}（位置 ${maxIdx + 1}）`, cmps, swaps })
    if (maxIdx !== i) {
      ;[a[i], a[maxIdx]] = [a[maxIdx], a[i]]
      swaps++
      out.push({ arr: [...a], comparing: [], swapping: [i, maxIdx], sorted: [...sorted], line: 5,
        desc: `远距离交换：位置 ${i + 1} ↔ ${maxIdx + 1}`, cmps, swaps })
    }
    sorted.unshift(i)
    out.push({ arr: [...a], comparing: [], swapping: [], sorted: [...sorted], line: 6,
      desc: `A[${i + 1}] 归位，有序后缀增长`, cmps, swaps })
  }
  out.push({ arr: [...a], comparing: [], swapping: [], sorted: a.map((_, i) => i), line: 7,
    desc: '排序完成', cmps, swaps, done: true })
  return out
}

const codeBubble: Line[] = [
  { text: 'bubbleSort(A, n)', indent: 0 },
  { text: 'for end ← n downto 2 do', indent: 1 },
  { text: 'changed ← false', indent: 2 },
  { text: 'for j ← 1 to end−1 do', indent: 2 },
  { text: 'if A[j] > A[j+1]: swap(A[j], A[j+1])', indent: 3, note: '仅交换严格逆序对' },
  { text: 'if not changed: return', indent: 2, note: '提前停止变体' },
  { text: 'return A', indent: 1 },
]
const codeInsertion: Line[] = [
  { text: 'insertionSort(A, n)', indent: 0 },
  { text: 'for i ← 2 to n do', indent: 1 },
  { text: 'j ← i−1   // 有序前缀 A[1..i−1]', indent: 2 },
  { text: 'while j ≥ 1 and A[j] > A[j+1] do', indent: 2, note: '短路求值' },
  { text: 'swap(A[j], A[j+1]);  j ← j−1', indent: 3 },
  { text: 'return A', indent: 1 },
]
const codeSelection: Line[] = [
  { text: 'selectionSort(A, n)', indent: 0 },
  { text: 'for i ← n downto 2 do', indent: 1 },
  { text: 'maxIndex ← i', indent: 2 },
  { text: 'for j ← 1 to i−1 do', indent: 2 },
  { text: 'if A[j] > A[maxIndex]: maxIndex ← j', indent: 3 },
  { text: 'swap(A[i], A[maxIndex])', indent: 2, note: '远距离交换' },
  { text: '// A[i+1..n] 已有序且都在前缀最大值之上', indent: 2 },
  { text: 'return A', indent: 1 },
]

function BasicSortLab() {
  const [text, setText] = useState('34,8,64,51,32,21')
  const [algo, setAlgo] = useState<Algo>('bubble')
  const arr = useMemo(() => parseArray(text), [text])
  const snaps = useMemo(() => algo === 'bubble' ? bubbleSnaps(arr)
    : algo === 'insertion' ? insertionSnaps(arr) : selectionSnaps(arr), [algo, arr])
  const ctrl = useSteps(Math.max(1, snaps.length), 800)
  const cur = snaps[Math.min(ctrl.step, snaps.length - 1)]
  const inv = inversions(arr)
  const lines = algo === 'bubble' ? codeBubble : algo === 'insertion' ? codeInsertion : codeSelection
  const shuffle = () => {
    setText([...arr].sort(() => Math.random() - 0.5).join(','))
    ctrl.reset()
  }

  return (
    <Panel title="基础排序实验台：比较、交换与逆序对" hint="自定义数组并逐步播放" accent="blue">
      <p className="prose">橙色方块是正在比较的两个位置，金色是刚发生的交换，绿色是已确定的位置。注意区分<strong>比较次数</strong>与<strong>交换次数</strong>：前者由算法结构决定，后者常与输入有关。</p>
      <div className="toggle-row">
        <Toggle options={[
          { label: '冒泡 Bubble', value: 'bubble' },
          { label: '插入 Insertion', value: 'insertion' },
          { label: '选择 Selection', value: 'selection' },
        ]} value={algo} onChange={(v) => { setAlgo(v as Algo); ctrl.reset() }} />
      </div>
      <div className="slider-row">
        <label>数组 A =</label>
        <Input value={text} onChange={(e) => { setText(e.target.value); ctrl.reset() }} style={{ maxWidth: 340 }} />
        <Button icon={<Shuffle size={14} />} onClick={shuffle}>打乱</Button>
        <Button icon={<RotateCcw size={14} />} onClick={() => { setText('34,8,64,51,32,21'); ctrl.reset() }}>示例</Button>
      </div>
      <Formula tex={String.raw`I(A)=\#\{(p,q):p<q,\ A[p]>A[q]\}`} block
        caption="逆序对：冒泡与插入排序的交换次数恰好等于输入中的逆序对数。" />
      <div className="grid-2">
        <div>
          <DataArray values={cur.arr} highlight={[...cur.comparing, ...cur.swapping]}
            sorted={cur.sorted} label="当前数组（下标从 0 显示，讲解中记为 1..n）" />
          <div className="metric-row">
            <div className="metric"><strong>{cur.cmps}</strong><span>比较次数</span></div>
            <div className="metric"><strong>{cur.swaps}</strong><span>交换次数</span></div>
            <div className="metric"><strong>{inv}</strong><span>初始逆序对 I(A)</span></div>
          </div>
          <div className="step-caption">{cur.desc}</div>
        </div>
        <div>
          <PseudoCode lines={lines} active={cur.line}
            title={algo === 'bubble' ? '伪代码 bubbleSort(A, n)' : algo === 'insertion' ? '伪代码 insertionSort(A, n)' : '伪代码 selectionSort(A, n)'} />
          <StepControls ctrl={ctrl} total={snaps.length} labels={snaps.map((s) => s.desc)} />
        </div>
      </div>
      <Note tone="info">冒泡与选择都固定做 <Formula tex={String.raw`\frac{n(n-1)}{2}`} /> 次比较；插入排序做 <Formula tex={String.raw`I \le \#\text{cmps} \le I+n-1`} />，因此 <Formula tex={String.raw`T(n,I)=\Theta(n+I)`} />。少逆序时插入排序接近线性。</Note>
    </Panel>
  )
}

interface HeapSnap {
  arr: number[]
  size: number
  active: number
  path: number[]
  sorted: number[]
  line: number
  desc: string
  cmps: number
  swaps: number
  done?: boolean
}

function siftDownSnaps(a: number[], i: number, m: number, cmps: number, swaps: number,
  out: HeapSnap[], sorted: number[], base: number): { cmps: number; swaps: number } {
  while (2 * i <= m) {
    let c = 2 * i
    if (c + 1 <= m) {
      cmps++
      out.push({ arr: [...a], size: m, active: i, path: [i, c, c + 1], sorted: [...sorted],
        line: base + 1, desc: `比较左右孩子 A[${c}]=${a[c]} 与 A[${c + 1}]=${a[c + 1]}`, cmps, swaps })
      if (a[c + 1] > a[c]) c = c + 1
    }
    cmps++
    out.push({ arr: [...a], size: m, active: i, path: [i, c], sorted: [...sorted], line: base + 2,
      desc: `比较 A[${i}]=${a[i]} 与较大孩子 A[${c}]=${a[c]}`, cmps, swaps })
    if (a[i] >= a[c]) {
      out.push({ arr: [...a], size: m, active: i, path: [], sorted: [...sorted], line: base + 3,
        desc: `A[${i}] 不小于孩子，堆序满足，停止下滤`, cmps, swaps })
      return { cmps, swaps }
    }
    const x = a[i]
    ;[a[i], a[c]] = [a[c], a[i]]
    swaps++
    out.push({ arr: [...a], size: m, active: c, path: [i, c], sorted: [...sorted], line: base + 4,
      desc: `交换 ${x} 与 ${a[c]}，继续在位置 ${c} 下滤`, cmps, swaps })
    i = c
  }
  out.push({ arr: [...a], size: m, active: i, path: [], sorted: [...sorted], line: base + 5,
    desc: `位置 ${i} 是叶子，下滤结束`, cmps, swaps })
  return { cmps, swaps }
}

function heapSnaps(input: number[]): HeapSnap[] {
  const a = [0, ...input]
  const n = input.length
  const out: HeapSnap[] = []
  let cmps = 0
  let swaps = 0
  const sorted: number[] = []
  out.push({ arr: [...a], size: n, active: 0, path: [], sorted: [], line: 0,
    desc: `原始数组（1-based）：${input.join(', ')}`, cmps, swaps })
  for (let i = Math.floor(n / 2); i >= 1; i--) {
    out.push({ arr: [...a], size: n, active: i, path: [], sorted: [], line: 1,
      desc: `buildHeap：从内部节点 ${i} 开始下滤`, cmps, swaps })
    const r = siftDownSnaps(a, i, n, cmps, swaps, out, [], 1)
    cmps = r.cmps; swaps = r.swaps
  }
  out.push({ arr: [...a], size: n, active: 1, path: [], sorted: [], line: 2,
    desc: '初始大根堆构造完成：根节点是最大值', cmps, swaps })
  for (let m = n; m >= 2; m--) {
    out.push({ arr: [...a], size: m, active: 1, path: [], sorted: [...sorted], line: 3,
      desc: `m=${m}：堆顶 ${a[1]} 是当前最大值`, cmps, swaps })
    ;[a[1], a[m]] = [a[m], a[1]]
    swaps++
    sorted.unshift(m)
    out.push({ arr: [...a], size: m - 1, active: m, path: [], sorted: [...sorted], line: 4,
      desc: `交换堆顶与 A[${m}]，${a[m]} 进入有序后缀`, cmps, swaps })
    if (m - 1 > 0) {
      const r = siftDownSnaps(a, 1, m - 1, cmps, swaps, out, [...sorted], 3)
      cmps = r.cmps; swaps = r.swaps
    }
  }
  out.push({ arr: [...a], size: 1, active: 1, path: [], sorted: a.map((_, i) => i).slice(1),
    line: 5, desc: '堆排序完成：后缀非递减', cmps, swaps, done: true })
  return out
}

function HeapTreeSvg({ arr, size, path = [], active = 0, sorted = [] }: {
  arr: number[]; size: number; path?: number[]; active?: number; sorted?: number[]
}) {
  const nodes: { i: number; x: number; y: number }[] = []
  const depth = size > 0 ? Math.floor(Math.log2(size)) : 0
  const W = 560
  for (let i = 1; i <= size; i++) {
    const d = Math.floor(Math.log2(i))
    const posInLevel = i - Math.pow(2, d)
    nodes.push({ i, x: (posInLevel + 0.5) * (W / Math.pow(2, d)), y: 34 + d * 62 })
  }
  const pos = new Map(nodes.map((n) => [n.i, n]))
  const height = 34 + depth * 62 + 46
  return (
    <div className="svg-stage">
      <svg width={W} height={height} viewBox={`0 0 ${W} ${height}`}>
        {nodes.map((n) => {
          if (n.i === 1) return null
          const p = pos.get(Math.floor(n.i / 2))
          if (!p) return null
          const onPath = path.includes(n.i) && path.includes(p.i)
          return <line key={n.i} x1={p.x} y1={p.y} x2={n.x} y2={n.y}
            stroke={onPath ? '#6366f1' : '#c3cde3'} strokeWidth={onPath ? 3 : 2} strokeLinecap="round" />
        })}
        {nodes.map((n) => {
          const isActive = active === n.i
          const onPath = path.includes(n.i)
          const inSorted = sorted.includes(n.i)
          const fill = isActive ? '#f59e0b' : inSorted ? '#10b981' : onPath ? '#6366f1' : '#ffffff'
          return (
            <g key={n.i}>
              <circle cx={n.x} cy={n.y} r="19" fill={fill}
                stroke={isActive ? '#b45309' : '#94a3b8'} strokeWidth="2" />
              <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize="13" fontWeight="700"
                fill={isActive || onPath || inSorted ? '#fff' : '#16213b'}>{arr[n.i]}</text>
              <text x={n.x} y={n.y - 23} textAnchor="middle" fontSize="9" fill="#8591a8">{n.i}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

const codeSift: Line[] = [
  { text: 'siftDown(A, i, m)', indent: 0 },
  { text: 'while 2i ≤ m do', indent: 1 },
  { text: 'c ← 2i;  if c+1 ≤ m and A[c+1] > A[c]: c ← c+1', indent: 2, note: '选较大孩子' },
  { text: 'if A[i] ≥ A[c]: return', indent: 2 },
  { text: 'swap(A[i], A[c]);  i ← c', indent: 2 },
  { text: '// 到达叶子，结束', indent: 1 },
]
const codeHeap: Line[] = [
  { text: 'buildHeap(A, n)', indent: 0 },
  { text: 'for i ← ⌊n/2⌋ downto 1 do siftDown(A, i, n)', indent: 1 },
  { text: '// 自底向上，孩子子树已是堆', indent: 1 },
  { text: 'heapSort(A, n)', indent: 0 },
  { text: 'buildHeap(A, n)', indent: 1 },
  { text: 'for m ← n downto 2 do', indent: 1 },
  { text: 'swap(A[1], A[m]);  siftDown(A, 1, m−1)', indent: 2 },
  { text: 'return A', indent: 1 },
]

function HeapLab() {
  const [text, setText] = useState('16,14,10,8,7,9,3,2,4,1')
  const arr = useMemo(() => parseArray(text), [text])
  const snaps = useMemo(() => arr.length ? heapSnaps(arr) : [], [arr])
  const ctrl = useSteps(Math.max(1, snaps.length), 750)
  const cur = snaps[Math.min(ctrl.step, snaps.length - 1)] ?? {
    arr: [0], size: 0, active: 0, path: [], sorted: [], line: 0, desc: '请输入至少一个整数', cmps: 0, swaps: 0,
  }
  const activeLine = cur.line >= 3 ? Math.min(cur.line - 2, 7) : cur.line

  return (
    <Panel title="二叉堆与堆排序实验台" hint="buildHeap + extractMax 全过程" accent="violet">
      <p className="prose">大根堆满足：形状是完全二叉树，且每个父节点 ≥ 孩子。数组从下标 1 开始，父节点 ⌊i/2⌋，孩子 2i 与 2i+1。下滤总是与<strong>较大</strong>孩子比较。</p>
      <div className="slider-row">
        <label>数组 A =</label>
        <Input value={text} onChange={(e) => { setText(e.target.value); ctrl.reset() }} style={{ maxWidth: 360 }} />
        <Button icon={<RotateCcw size={14} />} onClick={() => { setText('16,14,10,8,7,9,3,2,4,1'); ctrl.reset() }}>示例</Button>
      </div>
      <Formula tex={String.raw`\mathrm{parent}(i)=\lfloor i/2\rfloor,\quad \mathrm{left}(i)=2i,\quad \mathrm{right}(i)=2i+1`} block
        caption="堆高 ⌊log₂ m⌋，一次下滤最多下降这么多层。" />
      <div className="grid-2">
        <div>
          <HeapTreeSvg arr={cur.arr} size={cur.size} path={cur.path} active={cur.active} sorted={cur.sorted} />
          <DataArray values={cur.arr.slice(1)} highlight={cur.path.map((i) => i - 1)}
            sorted={cur.arr.slice(1).map((_, i) => i + 1).filter((i) => i > cur.size || cur.sorted.includes(i)).map((i) => i - 1)}
            label="数组表示（绿色为已确定的后缀）" />
          <div className="metric-row">
            <div className="metric"><strong>{cur.size}</strong><span>当前堆大小 m</span></div>
            <div className="metric"><strong>{cur.cmps}</strong><span>比较次数</span></div>
            <div className="metric"><strong>{cur.swaps}</strong><span>交换次数</span></div>
          </div>
        </div>
        <div>
          <PseudoCode lines={codeSift} active={cur.line >= 3 ? Math.min(cur.line - 2, 5) : undefined}
            title="伪代码 siftDown(A, i, m)" />
          <PseudoCode lines={codeHeap} active={activeLine} title="伪代码 buildHeap / heapSort" />
          <StepControls ctrl={ctrl} total={snaps.length} labels={snaps.map((s) => s.desc)} />
          <div className="step-caption">{cur.desc}</div>
        </div>
      </div>
      <Note tone="success">自底向上建堆不是 Θ(n log n)：各节点可下降层数之和 <Formula tex={String.raw`\sum_{k\ge 1}\lfloor n/2^k\rfloor \le n`} />，加上 Θ(n) 调用开销共 Θ(n)。移除最大值 n−1 次、每次 O(log n)，总时间 Θ(n log n)，额外空间 O(1)。堆排序不稳定。</Note>
    </Panel>
  )
}

function ComplexityChart() {
  const [n, setN] = useState(16)
  const W = 560
  const H = 230
  const maxY = n * n
  const fns: { label: string; color: string; f: (x: number) => number; tex: string }[] = [
    { label: 'n', color: '#0d9488', f: (x) => x, tex: String.raw`n` },
    { label: 'n log n', color: '#7c3aed', f: (x) => x * Math.log2(Math.max(2, x)), tex: String.raw`n\log n` },
    { label: 'n² / 2', color: '#e11d48', f: (x) => x * (x - 1) / 2, tex: String.raw`\frac{n(n-1)}{2}` },
  ]
  const pt = (x: number, y: number) => `${40 + ((x - 1) / Math.max(1, n - 1)) * (W - 70)},${H - 28 - (y / maxY) * (H - 48)}`
  return (
    <Panel title="比较次数与增长曲线" hint="拖动 n 观察增长差距" accent="green">
      <div className="slider-row">
        <label>输入规模 n =</label>
        <div style={{ flex: 1, minWidth: 180, maxWidth: 420 }}>
          <Slider min={4} max={64} value={n} onChange={(v) => setN(v)} />
        </div>
        <strong style={{ color: '#4f46e5' }}>{n}</strong>
      </div>
      <div className="svg-stage">
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <g key={t}>
              <line x1="40" y1={H - 28 - t * (H - 48)} x2={W - 20} y2={H - 28 - t * (H - 48)}
                stroke="#e3e8f2" strokeWidth="1" />
              <text x="34" y={H - 24 - t * (H - 48)} textAnchor="end" fontSize="10" fill="#8591a8">
                {Math.round(t * maxY)}
              </text>
            </g>
          ))}
          {fns.map((fn) => (
            <polyline key={fn.label} fill="none" stroke={fn.color} strokeWidth="2.5" strokeLinejoin="round"
              points={Array.from({ length: n }, (_, k) => k + 1).map((x) => pt(x, fn.f(x))).join(' ')} />
          ))}
          <text x="40" y={H - 8} fontSize="10" fill="#8591a8">1</text>
          <text x={W - 20} y={H - 8} textAnchor="end" fontSize="10" fill="#8591a8">{n}</text>
        </svg>
      </div>
      <div className="legend">
        {fns.map((fn) => <span key={fn.label}><i style={{ background: fn.color }} />
          <Formula tex={fn.tex} /> ≈ {fn.f(n).toFixed(0)}</span>)}
      </div>
      <MiniTable head={['规模 n', '固定比较 n(n−1)/2', '堆排序 ≈ n log₂ n', '插入最好 n−1']}
        rows={[[n, String(n * (n - 1) / 2), String(Math.round(n * Math.log2(Math.max(2, n)))), String(n - 1)]]} />
      <Note tone="info">固定比较算法在 n=64 时需要 2016 次比较，而 n log₂ n 级别约 384 次。<Formula tex={String.raw`\Theta(n^2)`} /> 与 <Formula tex={String.raw`\Theta(n\log n)`} /> 的差距随 n 迅速放大。</Note>
    </Panel>
  )
}

export default function L09() {
  return (
    <div>
      <LectureHero number="09" title="排序 I" en="Sorting I · Elementary Sorts and Heaps"
        keywords={['排序问题 Sorting Problem', '比较模型 Comparison Model', '逆序对 Inversion', '冒泡排序 Bubble Sort', '插入排序 Insertion Sort', '选择排序 Selection Sort', '二叉堆 Binary Heap', '堆排序 Heapsort', '优先队列 Priority Queue']}
        intro="把数组重排成非递减序列，是算法学的第一个系统性案例。我们先用逆序对衡量「相邻交换」的工作量，再引入二叉堆与优先队列，得到最坏情况 Θ(n log n) 的原地排序。" />
      <Section index="01" title="问题契约与比较模型" en="The sorting problem and comparison model">
        <p className="lead">输入 A[1..n]，输出必须包含<strong>完全相同的元素</strong>且满足 A[1] ≤ A[2] ≤ ⋯ ≤ A[n]。有序数据支持二分查找，并让相等键连续出现。</p>
        <div className="grid-2">
          <Panel title="比较模型的约定" hint="Counting comparisons & moves">
            <MiniTable head={['约定', '含义']} rows={[
              ['比较', '一次键比较 O(1)'],
              ['访问', '一次数组访问 O(1)'],
              ['交换', '交换两个定长记录 O(1)'],
              ['统计', '比较次数与数据移动分开计数'],
              ['相等键', '算法允许相等键；平均值假设随机排列'],
            ]} />
            <Note tone="info">稳定（Stable）：相等键记录的相对顺序保持不变。原地（In-place）：除输入数组只用 O(1) 额外空间。</Note>
          </Panel>
          <Panel title="逆序对：相邻交换的代价下界" hint="Inversions">
            <Formula tex={String.raw`I(A)=\#\{(p,q):p<q,\ A[p]>A[q]\},\quad I_{\max}=\binom{n}{2}`} block />
            <p className="prose">交换一个相邻的逆序对 (x&gt;y) 恰好让 I 减少 1。因此任何只靠相邻交换的排序至少需要 I(A) 次交换；随机排列下 <Formula tex={String.raw`\mathbb{E}[I]=\frac{n(n-1)}{4}`} />，得到 Ω(n²) 的下界。</p>
            <Formula tex={String.raw`\mathbb{E}[I(A)]=\tfrac12\big(\mathbb{E}[I(A)]+\mathbb{E}[I(A^R)]\big)=\tfrac12\binom{n}{2}`} block
              caption="反转排列是双射：每对键恰有一边产生逆序。" />
          </Panel>
        </div>
      </Section>
      <Section index="02" title="三种基础排序：逐步播放" en="Bubble, insertion and selection sort">
        <BasicSortLab />
        <MiniTable head={['性质', '冒泡（固定趟）', '插入', '选择']} rows={[
          ['比较次数', 'n(n−1)/2 固定', 'I ≤ C ≤ I+n−1', 'n(n−1)/2 固定'],
          ['交换次数', 'I', 'I（交换版）', 'n−1 次调用'],
          ['最好 / 平均 / 最坏', 'Θ(n²) / Θ(n²) / Θ(n²)', 'Θ(n) / Θ(n²) / Θ(n²)', 'Θ(n²) / Θ(n²) / Θ(n²)'],
          ['稳定 / 在线', '是 / 否', '是 / 是', '否 / 否'],
        ]} />
      </Section>
      <Section index="03" title="优先队列与二叉堆" en="Priority queues and binary heaps">
        <p className="lead">选择排序每次重新扫描 Θ(m) 个元素找最大。若用一个集合支持「读最大」与「删除最大」，重复删除就能更快排序——这正是<strong>最大优先队列</strong> ADT，二叉堆是它的实现。</p>
        <div className="grid-2">
          <Panel title="ADT 与实现" hint="ADT vs Implementation">
            <MiniTable head={['操作', '含义', '大根堆代价']} rows={[
              ['insert(Q, x)', '加入一个记录', 'O(log(n+1))'],
              ['maximum(Q)', '返回最大但不变', 'Θ(1)'],
              ['extractMax(Q)', '删除并返回最大', 'O(log(n+1))'],
            ]} />
            <p className="prose">形状不变式：除最后一层外全满，最后一层从左到右填充。顺序不变式：父节点优先级 ≥ 孩子。沿任意向下路径优先级不增，因此根就是最大值。</p>
            <Formula tex={String.raw`h=\lfloor\log_2 m\rfloor,\quad \text{siftDown}=O(\log(m+1))`} block />
          </Panel>
          <Panel title="extractMax 与 insert 的修复" hint="Sift down / sift up">
            <p className="prose">extractMax：保存根 → 用最后一个叶子填根并缩小规模 → siftDown。insert：追加到末尾 → 若大于父节点则交换并向上继续（sift up）。</p>
            <PseudoCode lines={[
              { text: 'extractMax(H)', indent: 0 },
              { text: 'result ← H.A[1]', indent: 1 },
              { text: 'H.A[1] ← H.A[H.size];  H.size ← H.size−1', indent: 1 },
              { text: 'siftDown(H.A, 1, H.size)', indent: 1 },
              { text: 'return result', indent: 1 },
            ]} title="伪代码 extractMax(H)" />
            <Note tone="warn">siftDown 必须先检查右孩子是否存在，再比较左右孩子大小；只跟左孩子换可能仍小于右孩子。</Note>
          </Panel>
        </div>
      </Section>
      <Section index="04" title="建堆与堆排序全过程" en="buildHeap and heapsort">
        <HeapLab />
      </Section>
      <Section index="05" title="复杂度曲线对照" en="Growth of comparison counts">
        <ComplexityChart />
      </Section>
      <Section index="06" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz question="数组 [3,1,4,2] 的逆序对数量与固定趟冒泡排序的交换次数分别是？"
            options={['2 次逆序对，2 次交换', '3 次逆序对，3 次交换', '3 次逆序对，6 次交换', '4 次逆序对，3 次交换']}
            answer={1} explanation="逆序对为 (3,1)、(3,2)、(4,2) 共 3 个；每次相邻交换减少 1 个逆序对，所以交换 3 次；固定趟比较次数 n(n−1)/2 = 6。" />
          <Quiz question="为什么自底向上建堆是 Θ(n) 而不是 Θ(n log n)？"
            options={['因为叶子不需要移动', '因为大部分节点高度很小，可下降层数之和不超过 n', '因为比较不计入代价', '因为堆总是完全二叉树']}
            answer={1} explanation="高度至少 k 的节点最多 ⌊n/2^k⌋ 个，总可下降层数 ∑⌊n/2^k⌋ ≤ n，加上调用开销为 Θ(n)。" />
        </div>
      </Section>
    </div>
  )
}
