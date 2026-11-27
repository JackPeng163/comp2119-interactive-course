import { useMemo, useState } from 'react'
import { Button, Input, InputNumber } from 'antd'
import { RotateCcw, Shuffle } from 'lucide-react'
import {
  Formula, LectureHero, Section, Panel, Note, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable, DataArray, Toggle,
} from '../../components/Teach'

type Line = { text: string; indent?: number; note?: string }

function parseArray(text: string, cap = 10): number[] {
  return text.split(/[,，\s]+/).map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n)).slice(0, cap)
}

interface MergeSnap {
  arr: number[]
  L: number[]
  R: number[]
  taken: number[]
  i: number
  j: number
  line: number
  desc: string
  cmps: number
  done?: boolean
}

function mergeSnaps(input: number[]): MergeSnap[] {
  const a = [...input]
  const out: MergeSnap[] = []
  let cmps = 0
  const range = (lo: number, hi: number) => Array.from({ length: Math.max(0, hi - lo + 1) }, (_, k) => lo + k)
  const merge = (lo: number, mid: number, hi: number) => {
    const L = a.slice(lo, mid + 1)
    const R = a.slice(mid + 1, hi + 1)
    let i = 0
    let j = 0
    let t = lo
    out.push({ arr: [...a], L, R, taken: [], i, j, line: 1,
      desc: `归并 A[${lo + 1}..${hi + 1}]：L=[${L.join(', ')}]，R=[${R.join(', ')}]`, cmps })
    while (i < L.length && j < R.length) {
      cmps++
      out.push({ arr: [...a], L, R, taken: range(lo, t - 1), i, j, line: 3,
        desc: `比较 L[${i}]=${L[i]} 与 R[${j}]=${R[j]}（相等取左边）`, cmps })
      const takeLeft = L[i] <= R[j]
      a[t++] = takeLeft ? L[i++] : R[j++]
      out.push({ arr: [...a], L, R, taken: range(lo, t - 1), i, j, line: 4,
        desc: `取${takeLeft ? '左' : '右'}端 ${a[t - 1]} 写入 A[${t}]`, cmps })
    }
    while (i < L.length) {
      a[t++] = L[i++]
      out.push({ arr: [...a], L, R, taken: range(lo, t - 1), i, j, line: 5, desc: '复制左半剩余尾部', cmps })
    }
    while (j < R.length) {
      a[t++] = R[j++]
      out.push({ arr: [...a], L, R, taken: range(lo, t - 1), i, j, line: 5, desc: '复制右半剩余尾部', cmps })
    }
    out.push({ arr: [...a], L, R, taken: range(lo, hi), i, j, line: 6,
      desc: `A[${lo + 1}..${hi + 1}] 归并完成`, cmps })
  }
  const rec = (lo: number, hi: number) => {
    if (lo >= hi) return
    const mid = Math.floor((lo + hi) / 2)
    rec(lo, mid)
    rec(mid + 1, hi)
    merge(lo, mid, hi)
  }
  out.push({ arr: [...a], L: [], R: [], taken: [], i: 0, j: 0, line: 0,
    desc: `原始数组：${a.join(', ')}`, cmps })
  rec(0, a.length - 1)
  out.push({ arr: [...a], L: [], R: [], taken: a.map((_, i) => i), i: 0, j: 0, line: 7,
    desc: '归并排序完成', cmps, done: true })
  return out
}

const codeMerge: Line[] = [
  { text: 'MergeSort(A, low, high)', indent: 0 },
  { text: 'if low ≥ high: return', indent: 1 },
  { text: 'mid ← ⌊(low+high)/2⌋', indent: 1 },
  { text: 'MergeSort(A, low, mid);  MergeSort(A, mid+1, high)', indent: 1 },
  { text: 'Merge(A, low, mid, high)', indent: 1 },
  { text: '// Merge: 从备份 B 读，写回 A', indent: 0 },
  { text: 'while i ≤ mid and j ≤ high:', indent: 1 },
  { text: '取 B[i] ≤ B[j] 的前端（相等取左）写入 A[t]', indent: 2, note: '保证稳定' },
  { text: '复制剩余尾部', indent: 1 },
  { text: 'return A', indent: 0 },
]

function MergeLab() {
  const [text, setText] = useState('24,13,1,26,28,15,27,2')
  const arr = useMemo(() => parseArray(text, 9), [text])
  const snaps = useMemo(() => mergeSnaps(arr), [arr])
  const ctrl = useSteps(Math.max(1, snaps.length), 780)
  const cur = snaps[Math.min(ctrl.step, snaps.length - 1)]
  const active = cur.line === 7 ? 9 : cur.line > 5 ? cur.line + 1 : cur.line

  return (
    <Panel title="归并排序实验台：分、治、合" hint="自定义数组并观察归并过程" accent="blue">
      <p className="prose">归并排序按<strong>位置</strong>对半分，递归排好两半后再合并。关键在 Merge：从备份 B 读、写回 A；每次取两个前端中较小者，相等时先取左边，因此稳定。</p>
      <div className="slider-row">
        <label>数组 A =</label>
        <Input value={text} onChange={(e) => { setText(e.target.value); ctrl.reset() }} style={{ maxWidth: 360 }} />
        <Button icon={<Shuffle size={14} />} onClick={() => { setText(parseArray(text, 9).sort(() => Math.random() - 0.5).join(',')); ctrl.reset() }}>打乱</Button>
        <Button icon={<RotateCcw size={14} />} onClick={() => { setText('24,13,1,26,28,15,27,2'); ctrl.reset() }}>示例</Button>
      </div>
      <Formula tex={String.raw`T(n)=T(\lceil n/2\rceil)+T(\lfloor n/2\rfloor)+\Theta(n)=\Theta(n\log n)`} block
        caption="递归树每层总工作量 Θ(n)，共 log₂ n 层；空间 Θ(n) 共享缓冲 + Θ(log n) 栈。" />
      <div className="grid-2">
        <div>
          <DataArray values={cur.arr} sorted={cur.taken} label="当前数组（绿色为本次已归并出的前缀）" />
          <div className="grid-2" style={{ marginTop: 8 }}>
            <DataArray values={cur.L.length ? cur.L : [0]} label="左半 L（已排序）" />
            <DataArray values={cur.R.length ? cur.R : [0]} label="右半 R（已排序）" />
          </div>
          <div className="metric-row">
            <div className="metric"><strong>{cur.cmps}</strong><span>累计比较次数</span></div>
            <div className="metric"><strong>{cur.i + 1}/{cur.L.length}</strong><span>左半已取</span></div>
            <div className="metric"><strong>{cur.j + 1}/{cur.R.length}</strong><span>右半已取</span></div>
          </div>
        </div>
        <div>
          <PseudoCode lines={codeMerge} active={active} title="伪代码 MergeSort / Merge" />
          <StepControls ctrl={ctrl} total={snaps.length} labels={snaps.map((s) => s.desc)} />
          <div className="step-caption">{cur.desc}</div>
        </div>
      </div>
    </Panel>
  )
}

interface PartSnap {
  arr: number[]
  i: number
  j: number
  v: number
  p: number
  r: number
  q: number | null
  line: number
  desc: string
  cmps: number
  swaps: number
  done?: boolean
}

function partitionSnaps(input: number[]): PartSnap[] {
  const a = [...input]
  const out: PartSnap[] = []
  let cmps = 0
  let swaps = 0
  const p = 0
  const r = a.length - 1
  const v = a[p]
  let i = p - 1
  let j = r + 1
  out.push({ arr: [...a], i, j, v, p, r, q: null, line: 1,
    desc: `Hoare 划分：p=${p + 1}, r=${r + 1}，pivot v=${v}`, cmps, swaps })
  for (let guard = 0; guard < 300; guard++) {
    do {
      j--
      if (j >= p) cmps++
      out.push({ arr: [...a], i, j, v, p, r, q: null, line: 2,
        desc: `j 左移到 ${j + 1}：A[${j + 1}]=${a[j] ?? '—'} ${j < p ? '越界' : a[j] <= v ? '≤ v，停' : '> v，继续'}`, cmps, swaps })
    } while (j > p && a[j] > v)
    do {
      i++
      if (i <= r) cmps++
      out.push({ arr: [...a], i, j, v, p, r, q: null, line: 3,
        desc: `i 右移到 ${i + 1}：A[${i + 1}]=${a[i] ?? '—'} ${i > r ? '越界' : a[i] >= v ? '≥ v，停' : '< v，继续'}`, cmps, swaps })
    } while (i < r && a[i] < v)
    if (i < j) {
      ;[a[i], a[j]] = [a[j], a[i]]
      swaps++
      out.push({ arr: [...a], i, j, v, p, r, q: null, line: 4,
        desc: `i < j：交换 A[${i + 1}] 与 A[${j + 1}] → ${a.join(', ')}`, cmps, swaps })
    } else {
      out.push({ arr: [...a], i, j, v, p, r, q: j, line: 5,
        desc: `i ≥ j：返回 q=${j + 1}；左段 [${p + 1}..${j + 1}]，右段 [${j + 2}..${r + 1}]`, cmps, swaps, done: true })
      break
    }
  }
  return out
}

const codePart: Line[] = [
  { text: 'Partition(A, p, r)   // p < r', indent: 0 },
  { text: 'v ← A[p].key;  i ← p−1;  j ← r+1', indent: 1 },
  { text: 'repeat j ← j−1 until A[j] ≤ v', indent: 1, note: '先移动，后测试' },
  { text: 'repeat i ← i+1 until A[i] ≥ v', indent: 1 },
  { text: 'if i < j: swap(A[i], A[j])', indent: 1 },
  { text: 'else: return j', indent: 1, note: 'q = j，左段 A[p..q]' },
]
const codeQuick: Line[] = [
  { text: 'QuickSort(A, p, r)', indent: 0 },
  { text: 'if p < r:', indent: 1 },
  { text: 'q ← Partition(A, p, r)', indent: 2 },
  { text: 'QuickSort(A, p, q)', indent: 2 },
  { text: 'QuickSort(A, q+1, r)', indent: 2, note: 'q 属于左段；无枢轴归位' },
]

function QuickLab() {
  const [text, setText] = useState('5,3,2,6,4,1,3,7')
  const arr = useMemo(() => parseArray(text, 10), [text])
  const snaps = useMemo(() => arr.length ? partitionSnaps(arr) : [], [arr])
  const ctrl = useSteps(Math.max(1, snaps.length), 720)
  const cur = snaps[Math.min(ctrl.step, snaps.length - 1)] ?? {
    arr: [], i: -1, j: 0, v: 0, p: 0, r: -1, q: null, line: 0, desc: '请输入至少一个整数', cmps: 0, swaps: 0,
  }
  const hi = (idx: number) => (idx >= 0 && idx < cur.arr.length ? [idx] : [])
  const left = cur.q === null ? [] : cur.arr.map((_, k) => k).filter((k) => k <= cur.q!)

  return (
    <Panel title="Hoare 划分实验台：先分区，再递归" hint="观察 i / j 双指针" accent="amber">
      <p className="prose">划分返回边界 q，使 A[p..q] ≤ A[q+1..r]。两个扫描都<strong>先移动再测试</strong>，并在相等键处停下；这保证 j 不会越过 p，也保证 q &lt; r（递归段严格变小）。</p>
      <div className="slider-row">
        <label>数组 A =</label>
        <Input value={text} onChange={(e) => { setText(e.target.value); ctrl.reset() }} style={{ maxWidth: 360 }} />
        <Button icon={<Shuffle size={14} />} onClick={() => { setText(parseArray(text, 10).sort(() => Math.random() - 0.5).join(',')); ctrl.reset() }}>打乱</Button>
        <Button icon={<RotateCcw size={14} />} onClick={() => { setText('5,3,2,6,4,1,3,7'); ctrl.reset() }}>示例</Button>
      </div>
      <Formula tex={String.raw`A[p..q].\mathrm{key}\le v \le A[q+1..r].\mathrm{key},\qquad T(n)=T(s)+T(n-s)+\Theta(n)`} block
        caption="划分代价 Θ(n)；s 为左段长度，1 ≤ s < n。" />
      <div className="grid-2">
        <div>
          <DataArray values={cur.arr} highlight={[...hi(cur.i), ...hi(cur.j)]} sorted={left}
            label={`pivot v=${cur.v}（橙色：i / j 指针；绿色：已确定的左段）`} />
          <div className="metric-row">
            <div className="metric"><strong>{cur.i + 1}</strong><span>i 位置</span></div>
            <div className="metric"><strong>{cur.j + 1}</strong><span>j 位置</span></div>
            <div className="metric"><strong>{cur.q === null ? '—' : cur.q + 1}</strong><span>返回边界 q</span></div>
            <div className="metric"><strong>{cur.cmps}</strong><span>比较次数</span></div>
          </div>
          <div className="step-caption">{cur.desc}</div>
        </div>
        <div>
          <PseudoCode lines={codePart} active={Math.min(cur.line, 5)} title="伪代码 Partition(A, p, r)" />
          <PseudoCode lines={codeQuick} title="伪代码 QuickSort(A, p, r)" />
          <StepControls ctrl={ctrl} total={snaps.length} labels={snaps.map((s) => s.desc)} />
        </div>
      </div>
      <Note tone="warn">首元素作枢轴时，严格递增数组每次划分出 1 与 n−1，得到 Θ(n²)。随机枢轴只对固定输入的<strong>期望</strong>给出 O(n log n)，最坏执行仍可能是平方级；原地 Hoare 快排不稳定。</Note>
    </Panel>
  )
}

interface CountSnap {
  arr: number[]
  C: number[]
  B: (number | null)[]
  phase: string
  j: number | null
  x: number | null
  line: number
  desc: string
  done?: boolean
}

function countingSnaps(input: number[], k: number): CountSnap[] {
  const C = Array(Math.max(1, k)).fill(0) as number[]
  const B: (number | null)[] = Array(input.length).fill(null)
  const out: CountSnap[] = []
  const copy = () => [...C]
  out.push({ arr: [...input], C: copy(), B: [...B], phase: 'init', j: null, x: null, line: 1,
    desc: `初始化计数器 C[0..${k - 1}] = 0`, done: false })
  for (let t = 0; t < input.length; t++) {
    const x = input[t]
    if (x < 0 || x >= k) continue
    C[x]++
    out.push({ arr: [...input], C: copy(), B: [...B], phase: 'count', j: t, x, line: 2,
      desc: `A[${t + 1}]=${x}：C[${x}] 增为 ${C[x]}` })
  }
  for (let x = 1; x < k; x++) {
    C[x] += C[x - 1]
    out.push({ arr: [...input], C: copy(), B: [...B], phase: 'prefix', j: null, x, line: 3,
      desc: `前缀和 C[${x}] ← C[${x}] + C[${x - 1}] = ${C[x]}` })
  }
  for (let t = input.length - 1; t >= 0; t--) {
    const x = input[t]
    if (x < 0 || x >= k) continue
    B[C[x] - 1] = input[t]
    const pos = C[x] - 1
    C[x]--
    out.push({ arr: [...input], C: copy(), B: [...B], phase: 'place', j: t, x, line: 4,
      desc: `从右向左：A[${t + 1}]=${input[t]} 放入 B[${pos + 1}]，C[${x}] 减 1` })
  }
  out.push({ arr: [...input], C: copy(), B: [...B], phase: 'done', j: null, x: null, line: 5,
    desc: `输出 B = [${B.join(', ')}]，稳定且键在 [0,${k - 1}]`, done: true })
  return out
}

interface RadixSnap {
  arr: number[]
  buckets: number[][]
  digit: number
  j: number | null
  line: number
  desc: string
  done?: boolean
}

function radixSnaps(input: number[], d: number): RadixSnap[] {
  let a = [...input]
  const out: RadixSnap[] = []
  const k = 10
  out.push({ arr: [...a], buckets: [], digit: -1, j: null, line: 0,
    desc: `基数排序：${d} 位十进制，从最低位开始`, done: false })
  for (let p = 0; p < d; p++) {
    const buckets: number[][] = Array.from({ length: k }, () => [])
    const name = ['个位', '十位', '百位', '千位'][p] ?? `第 ${p} 位`
    out.push({ arr: [...a], buckets: buckets.map((b) => [...b]), digit: p, j: null, line: 2,
      desc: `第 ${p + 1} 趟：按${name}分桶（稳定）` })
    for (let t = 0; t < a.length; t++) {
      const dg = Math.floor(a[t] / Math.pow(k, p)) % k
      buckets[dg].push(a[t])
      out.push({ arr: [...a], buckets: buckets.map((b) => [...b]), digit: p, j: t, line: 3,
        desc: `${a[t]} → 桶 ${dg}（追加到桶尾，保持到达顺序）` })
    }
    a = buckets.reduce<number[]>((acc, b) => acc.concat(b), [])
    out.push({ arr: [...a], buckets: buckets.map((b) => [...b]), digit: p, j: null, line: 4,
      desc: `拼接桶 0..9：低 ${p + 1} 位已有序 → ${a.join(', ')}` })
  }
  out.push({ arr: [...a], buckets: [], digit: d, j: null, line: 5,
    desc: `全部 ${d} 趟完成：${a.join(', ')}`, done: true })
  return out
}

const codeCount: Line[] = [
  { text: 'CountingSort(A, n, k)', indent: 0 },
  { text: 'for x ← 0 to k−1: C[x] ← 0', indent: 1 },
  { text: 'for j ← 1 to n: C[key(A[j])] ← C[key(A[j])] + 1', indent: 1 },
  { text: 'for x ← 1 to k−1: C[x] ← C[x] + C[x−1]', indent: 1, note: '前缀和' },
  { text: 'for j ← n downto 1: B[C[x]] ← A[j];  C[x] ← C[x]−1', indent: 1, note: '倒放保证稳定' },
  { text: 'return B', indent: 1 },
]
const codeRadix: Line[] = [
  { text: 'RadixSort(A, d, k)', indent: 0 },
  { text: 'for i ← 0 to d−1 do', indent: 1 },
  { text: 'prepare k empty buckets', indent: 2 },
  { text: 'for x in A, left to right: append x to bucket digit(x,i)', indent: 2 },
  { text: 'A ← concatenate buckets 0..k−1', indent: 2 },
  { text: 'return A', indent: 1 },
]

function IntegerSortLab() {
  const [mode, setMode] = useState('count')
  const [ctext, setCtext] = useState('2,1,2,0,1,2')
  const [kk, setKk] = useState(3)
  const [rtext, setRtext] = useState('413,213,313,111,242,412,301')
  const carr = useMemo(() => parseArray(ctext).filter((n) => n >= 0 && n < kk), [ctext, kk])
  const rarr = useMemo(() => parseArray(rtext, 9), [rtext])
  const d = useMemo(() => Math.max(1, ...rarr.map((n) => String(Math.abs(n)).length)), [rarr])
  const snaps = useMemo(() => mode === 'count' ? countingSnaps(carr, kk) : radixSnaps(rarr, d),
    [mode, carr, kk, rarr, d])
  const ctrl = useSteps(Math.max(1, snaps.length), 760)
  const cur = snaps[Math.min(ctrl.step, snaps.length - 1)]

  return (
    <Panel title="整数排序实验台：计数排序与基数排序" hint="跳过比较，直接访问键或数字位" accent="green">
      <p className="prose">当键是小范围整数时，可以把它当作数组下标，绕开比较决策树的 Ω(n log n) 下界。计数排序按频数定位输出块，基数排序逐位稳定分桶。</p>
      <div className="toggle-row">
        <Toggle options={[
          { label: '计数排序 Counting', value: 'count' },
          { label: '基数排序 Radix', value: 'radix' },
        ]} value={mode} onChange={(v) => { setMode(v); ctrl.reset() }} />
      </div>
      {mode === 'count' ? (
        <div className="slider-row">
          <label>数组 A（键 ∈ [0,k−1]）=</label>
          <Input value={ctext} onChange={(e) => { setCtext(e.target.value); ctrl.reset() }} style={{ maxWidth: 300 }} />
          <label>k =</label>
          <InputNumber min={1} max={12} value={kk} onChange={(v) => { setKk(v ?? 1); ctrl.reset() }} />
        </div>
      ) : (
        <div className="slider-row">
          <label>数组 A（十进制非负整数）=</label>
          <Input value={rtext} onChange={(e) => { setRtext(e.target.value); ctrl.reset() }} style={{ maxWidth: 360 }} />
          <span style={{ fontSize: 12, color: '#52607a' }}>位数 d = {d}</span>
        </div>
      )}
      <Formula tex={mode === 'count'
        ? String.raw`\Theta(n+k),\quad \text{空间 }\Theta(n+k);\ k=O(n)\Rightarrow \Theta(n)`
        : String.raw`\Theta\big(d(n+k)\big),\quad k=10,\ d=O(1)\Rightarrow \Theta(n)`} block
        caption={mode === 'count' ? '频数 → 前缀和 → 从右向左放置，倒放是稳定性的关键。' : '每一趟必须是稳定排序，才能保住低位已经排好的顺序。'} />
      <div className="grid-2">
        <div>
          {mode === 'count' ? (
            <>
              <DataArray values={(cur as CountSnap).arr} label="输入数组 A" />
              <div style={{ marginTop: 10, fontSize: 12, fontWeight: 700 }}>计数器 C（前缀和后表示每个键的最后一个输出位置）</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                {(cur as CountSnap).C.map((v, x) => (
                  <div key={x} style={{ minWidth: 38, textAlign: 'center', padding: '8px 6px', borderRadius: 8,
                    background: (cur as CountSnap).x === x ? '#fbbf24' : '#eef2ff', font: '700 13px ui-monospace, monospace' }}>
                    <div style={{ fontSize: 10, color: '#8591a8' }}>C[{x}]</div>{v}
                  </div>
                ))}
              </div>
              <DataArray values={(cur as CountSnap).B.map((v) => v ?? 0)} label="输出数组 B（未放置处显示 0）" />
            </>
          ) : (
            <>
              <DataArray values={(cur as RadixSnap).arr} label="当前数组（位数越高越靠后处理）" />
              <div style={{ marginTop: 10, fontSize: 12, fontWeight: 700 }}>分桶（保持到达顺序）</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                {((cur as RadixSnap).buckets ?? []).map((b, x) => b.length ? (
                  <div key={x} style={{ padding: '6px 9px', borderRadius: 8, background: '#eef2ff', fontSize: 12 }}>
                    <strong>桶{x}</strong>: {b.join(', ')}
                  </div>
                ) : null)}
              </div>
            </>
          )}
          <div className="step-caption">{cur.desc}</div>
        </div>
        <div>
          <PseudoCode lines={mode === 'count' ? codeCount : codeRadix} active={cur.line}
            title={mode === 'count' ? '伪代码 CountingSort' : '伪代码 RadixSort'} />
          <StepControls ctrl={ctrl} total={snaps.length} labels={snaps.map((s) => s.desc)} />
        </div>
      </div>
    </Panel>
  )
}

function LowerBoundCalc() {
  const [n, setN] = useState(4)
  let fact = 1
  for (let i = 2; i <= n; i++) fact *= i
  const leaves = Math.ceil(Math.log2(fact))
  return (
    <Panel title="比较排序下界计算器" hint="决策树必须区分 n! 种顺序" accent="violet">
      <p className="prose">n 个互异键有 n! 种相对顺序；一个正确算法必须让它们到达不同叶子。高为 h 的二叉树最多 2ʰ 个叶子，所以 2ʰ ≥ n!。</p>
      <div className="slider-row">
        <label>n =</label>
        <InputNumber min={2} max={12} value={n} onChange={(v) => setN(v ?? 2)} />
      </div>
      <Formula tex={String.raw`h\ge \lceil \log_2(n!)\rceil=\Omega(n\log n)`} block />
      <div className="metric-row">
        <div className="metric"><strong>{n}!</strong><span>可能的相对顺序数</span></div>
        <div className="metric"><strong>{fact}</strong><span>n! 的精确值</span></div>
        <div className="metric"><strong>{leaves}</strong><span>最少比较层数 ⌈log₂ n!⌉</span></div>
        <div className="metric"><strong>{Math.pow(2, leaves)}</strong><span>该高度最多叶子数 2ʰ</span></div>
      </div>
      <Formula tex={String.raw`\tfrac12 n\log_2 n\le \log_2(n!)\le n\log_2 n`} block
        caption="配对 n! 的因子可证 (n!)² ≥ nⁿ，故比较排序最坏情况 Ω(n log n)。" />
      <Note tone="info">归并排序与堆排序达到 Θ(n log n)，在比较模型中渐进最优。计数/基数排序使用键值或数字位，不属于比较模型，因此不受此下界约束。</Note>
    </Panel>
  )
}

export default function L10() {
  return (
    <div>
      <LectureHero number="10" title="排序 II" en="Sorting II · Divide and Conquer, Lower Bounds, and Integer Sorting"
        keywords={['归并排序 Merge Sort', '快速排序 Quicksort', 'Hoare 划分 Hoare Partition', '决策树 Decision Tree', '下界 Lower Bound', '计数排序 Counting Sort', '基数排序 Radix Sort', '稳定性 Stability']}
        intro="分治给出两种 Θ(n log n) 路径：归并按位置切分再合并，快排按键划分后无需合并。决策树说明比较模型无法突破 Ω(n log n)；若键是整数，计数与基数排序可在 Θ(n+k) 或 Θ(d(n+k)) 内完成。" />
      <Section index="01" title="归并排序：先排 halves，再合并" en="Merge sort: divide, sort, merge">
        <p className="lead">空区间与单元素天然有序。递归范围不重叠且覆盖输入；只有两半都排好才调用 Merge。合并不变量保证 A[low..t−1] 始终是两半中最小的 t−low 个键。</p>
        <MergeLab />
      </Section>
      <Section index="02" title="快速排序：Hoare 划分" en="Quicksort and Hoare partition">
        <QuickLab />
        <MiniTable head={['枢轴策略', '后果']} rows={[
          ['首元素', '严格递增的互异键导致 Θ(n²)'],
          ['随机元素', '互异键期望 O(n log n)；最坏仍平方'],
          ['三数取中', '实际常用，但仍有坏输入'],
          ['精确中位数', '划分平衡，但找中位数有额外代价'],
        ]} />
      </Section>
      <Section index="03" title="递归式与复杂度" en="Recurrences and costs">
        <div className="grid-2">
          <Panel title="主定理（等分子问题）" hint="Master theorem, case 2">
            <Formula tex={String.raw`T(n)=aT(n/b)+f(n),\quad f(n)=\Theta(n^{\log_b a})\Rightarrow T(n)=\Theta(n^{\log_b a}\log n)`} block />
            <p className="prose">归并排序与平衡快排：<Formula tex={String.raw`T(n)=2T(n/2)+\Theta(n)`} />，其中 a=2, b=2, n^(log₂2)=n，落入情形 2，得 Θ(n log n)。</p>
            <Note tone="warn">1:9 划分的递推式 <Formula tex={String.raw`T(n)=T(n/10)+T(9n/10)+\Theta(n)`} /> 子问题不等大，不能用上述等分形式，需用递归树：每层总成本 Θ(n)，深度 Θ(log n)，故 Θ(n log n)。</Note>
          </Panel>
          <Panel title="最坏、平均与空间" hint="Cases and stack depth">
            <MiniTable head={['情形', '递推 / 结果']} rows={[
              ['快排最坏（1 与 n−1）', 'T(n)=T(n−1)+Θ(n)=Θ(n²)'],
              ['快排平衡', '每层 cn，共 log₂ n 层 → Θ(n log n)'],
              ['随机枢轴期望', 'Eₙ ≤ an + (2/n)ΣEₛ → O(n log n)'],
              ['直接递归栈深', '平衡 O(log n)；最坏 O(n)'],
              ['小侧递归、大侧循环', '最坏栈深也可压到 O(log n)'],
            ]} />
            <p className="prose">期望求解用调和级数：<Formula tex={String.raw`V_n\le V_1+2a\sum_{k=2}^{n}\frac1k=O(\log n)`} />，于是 <Formula tex={String.raw`E_n=O(n\log n)`} />。</p>
          </Panel>
        </div>
      </Section>
      <Section index="04" title="比较排序的下界" en="Lower bound for comparison sorting">
        <LowerBoundCalc />
      </Section>
      <Section index="05" title="整数排序：跳出比较模型" en="Integer sorting beyond comparisons">
        <IntegerSortLab />
        <Note tone="info">计数排序倒向扫描 + 从右放置保证稳定；若改成正放会颠倒相等键。基数排序每一趟都必须稳定，否则高位相等时会破坏低位已排好的次序。</Note>
      </Section>
      <Section index="06" title="算法总览与检查" en="Summary and quick check">
        <MiniTable head={['算法', '时间', '额外空间', '稳定？']} rows={[
          ['归并排序', 'Θ(n log n)', 'Θ(n)', '是（相等取左）'],
          ['快速排序', '期望 Θ(n log n)，最坏 Θ(n²)', '期望 O(log n)，最坏 O(n)', '否'],
          ['堆排序', 'O(n log n)', 'O(1)', '否'],
          ['计数排序', 'Θ(n + k)', 'Θ(n + k)', '是'],
          ['基数排序', 'Θ(d(n + k))', 'Θ(n + k)', '是（稳定位排序）'],
        ]} />
        <div className="grid-2">
          <Quiz question="Hoare 划分为什么要求返回边界 q < r？"
            options={['因为枢轴必须放到最终位置', '否则右段为空，递归调用收到原区间而无法变小', '因为 j 指针不能越过 p', '因为相等键必须停下']}
            answer={1} explanation="若 q = r，右段 A[q+1..r] 为空，但左段 A[p..q] 仍是原区间，问题没有缩小；Hoare 只在 i ≥ j 时返回 q=j，可证明 j < r。" />
          <Quiz question="基数排序的每一趟为什么必须用稳定排序？"
            options={['因为桶的数量有限', '因为高位相等时，低位已排好的顺序必须被保留', '因为键必须互异', '因为前缀和需要稳定性']}
            answer={1} explanation="先排低位再排高位；只有稳定排序才能让高位相等的键继续保持低位的相对次序，d 趟后整体有序。" />
        </div>
      </Section>
    </div>
  )
}
