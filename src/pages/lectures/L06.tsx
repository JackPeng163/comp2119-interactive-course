import { useMemo, useState } from 'react'
import { InputNumber, Slider } from 'antd'
import {
  LectureHero, Section, Panel, Formula, Note, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable, DataArray,
} from '../../components/Teach'

type Algo = 'linear' | 'binary' | 'jump' | 'interp'
type SearchStep = {
  probe: number | null; dead: number[]; lo: number; hi: number
  desc: string; line: number; count: number; found: boolean
}
const range = (a: number, b: number) => { const r: number[] = []; for (let i = a; i <= b && a <= b; i++) r.push(i); return r }

function genLinear(arr: number[], x: number): SearchStep[] {
  const out: SearchStep[] = []
  let dead: number[] = []
  out.push({ probe: null, dead: [], lo: 0, hi: arr.length - 1, desc: '线性查找（Linear search）：从 A[1] 起逐个比较，数组不必有序', line: 0, count: 0, found: false })
  for (let i = 0; i < arr.length; i++) {
    const hit = arr[i] === x
    if (!hit) dead = [...dead, i]
    out.push({ probe: i, dead: [...dead], lo: 0, hi: arr.length - 1,
      desc: `比较 A[${i + 1}]=${arr[i]} 与 x=${x}${hit ? ' → 命中！' : ' → 不同'}`, line: 2, count: i + 1, found: hit })
    if (hit) return out
  }
  out.push({ probe: null, dead: [...dead], lo: 0, hi: arr.length - 1, desc: '全部扫描完毕，报告 not found：最坏 O(n)', line: 3, count: arr.length, found: false })
  return out
}

function genBinary(arr: number[], x: number): SearchStep[] {
  const out: SearchStep[] = []
  let dead: number[] = [], lo = 0, hi = arr.length - 1, count = 0
  out.push({ probe: null, dead: [], lo, hi, desc: `二分查找（Binary search）：候选区间 [${lo + 1}, ${hi + 1}]`, line: 0, count: 0, found: false })
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2)
    count++
    const v = arr[mid]
    if (v === x) {
      out.push({ probe: mid, dead: [...dead], lo, hi, desc: `A[${mid + 1}]=${v} = x，命中！共 ${count} 次比较`, line: 3, count, found: true })
      return out
    }
    if (v > x) {
      out.push({ probe: mid, dead: [...dead], lo, hi, desc: `A[${mid + 1}]=${v} > x：舍弃右半 [${mid + 1}, ${hi + 1}]`, line: 4, count, found: false })
      dead = [...dead, ...range(mid, hi)]; hi = mid - 1
    } else {
      out.push({ probe: mid, dead: [...dead], lo, hi, desc: `A[${mid + 1}]=${v} < x：舍弃左半 [${lo + 1}, ${mid + 1}]`, line: 5, count, found: false })
      dead = [...dead, ...range(lo, mid)]; lo = mid + 1
    }
  }
  out.push({ probe: null, dead: [...dead], lo, hi, desc: `区间变空（lo=${lo}, hi=${hi}）：not found`, line: 6, count, found: false })
  return out
}

function genInterp(arr: number[], x: number): SearchStep[] {
  const out: SearchStep[] = []
  let dead: number[] = [], lo = 0, hi = arr.length - 1, count = 0
  out.push({ probe: null, dead: [], lo, hi, desc: '插值查找（Interpolation search）：用目标值预测位置，要求数值分布较均匀', line: 0, count: 0, found: false })
  while (lo <= hi) {
    const a = arr[lo], b = arr[hi]
    if (a === b) {
      count++
      const hit = a === x
      out.push({ probe: lo, dead: [...dead], lo, hi, desc: `端点值相同（${a}）${hit ? '且等于 x → 命中！' : '且不等于 x → 区间内无解'}`, line: 4, count, found: hit })
      if (hit) return out
      dead = [...dead, ...range(lo, hi)]; break
    }
    if (x < a || x > b) {
      out.push({ probe: null, dead: [...dead], lo, hi, desc: `x=${x} 超出端点 [${a}, ${b}]，区间内不可能命中`, line: 7, count, found: false })
      dead = [...dead, ...range(lo, hi)]; break
    }
    const p = (x - a) / (b - a)
    const pos = Math.min(hi, Math.max(lo, lo + Math.floor(p * (hi - lo))))
    count++
    const v = arr[pos]
    if (v === x) {
      out.push({ probe: pos, dead: [...dead], lo, hi, desc: `p=${p.toFixed(2)} → pos=${pos + 1}，A[${pos + 1}]=${v}=x，命中！`, line: 4, count, found: true })
      return out
    }
    if (v < x) {
      out.push({ probe: pos, dead: [...dead], lo, hi, desc: `p=${p.toFixed(2)} → pos=${pos + 1}，A[${pos + 1}]=${v}<x：舍弃 [${lo + 1}, ${pos + 1}]`, line: 5, count, found: false })
      dead = [...dead, ...range(lo, pos)]; lo = pos + 1
    } else {
      out.push({ probe: pos, dead: [...dead], lo, hi, desc: `p=${p.toFixed(2)} → pos=${pos + 1}，A[${pos + 1}]=${v}>x：舍弃 [${pos + 1}, ${hi + 1}]`, line: 6, count, found: false })
      dead = [...dead, ...range(pos, hi)]; hi = pos - 1
    }
  }
  out.push({ probe: null, dead: [...dead], lo, hi, desc: '候选区间为空：not found', line: 7, count, found: false })
  return out
}

function genJump(arr: number[], x: number): SearchStep[] {
  const out: SearchStep[] = []
  const n = arr.length, k = Math.max(1, Math.ceil(Math.sqrt(n)))
  let dead: number[] = [], count = 0, prev = -1, i = k - 1
  out.push({ probe: null, dead: [], lo: 0, hi: n - 1, desc: `跳跃查找（Jump search）：步长 k=⌈√${n}⌉=${k}，先探查块端点`, line: 0, count: 0, found: false })
  while (i < n) {
    count++
    const v = arr[i]
    if (v === x) {
      out.push({ probe: i, dead: [...dead], lo: 0, hi: n - 1, desc: `端点 A[${i + 1}]=${v}=x，命中！`, line: 3, count, found: true })
      return out
    }
    if (v > x) {
      dead = [...dead, ...range(i, n - 1)]
      out.push({ probe: i, dead: [...dead], lo: 0, hi: n - 1, desc: `A[${i + 1}]=${v}>x：舍弃整个右块，回到块内线性扫描`, line: 3, count, found: false })
      for (let j = prev + 1; j < i; j++) {
        count++
        const hit = arr[j] === x
        if (!hit) dead = [...dead, j]
        out.push({ probe: j, dead: [...dead], lo: 0, hi: n - 1, desc: `块内扫描 A[${j + 1}]=${arr[j]}${hit ? ' → 命中！' : ''}`, line: 3, count, found: hit })
        if (hit) return out
      }
      break
    }
    dead = [...dead, ...range(prev + 1, i)]
    out.push({ probe: i, dead: [...dead], lo: 0, hi: n - 1, desc: `A[${i + 1}]=${v}<x，舍弃整块 [${prev + 2}, ${i + 1}]`, line: 2, count, found: false })
    prev = i; i += k
  }
  if (i >= n) {
    for (let j = prev + 1; j < n; j++) {
      count++
      const hit = arr[j] === x
      if (!hit) dead = [...dead, j]
      out.push({ probe: j, dead: [...dead], lo: 0, hi: n - 1, desc: `尾部扫描 A[${j + 1}]=${arr[j]}${hit ? ' → 命中！' : ''}（不能超过 n）`, line: 3, count, found: hit })
      if (hit) return out
    }
  }
  out.push({ probe: null, dead: [...dead], lo: 0, hi: n - 1, desc: 'not found', line: 4, count, found: false })
  return out
}

function linesFor(algo: Algo) {
  if (algo === 'linear') return [
    { text: 'procedure search(A, n, x)', indent: 0 },
    { text: 'for i ← 0 to n−1 do', indent: 1 },
    { text: 'if A[i] = x then return i', indent: 2 },
    { text: 'return not found', indent: 1 },
  ]
  if (algo === 'binary') return [
    { text: 'lo ← 0;  hi ← n−1', indent: 0 },
    { text: 'while lo ≤ hi do', indent: 1 },
    { text: 'mid ← lo + ⌊(hi−lo)/2⌋', indent: 2 },
    { text: 'if A[mid] = x then return mid', indent: 2 },
    { text: 'if A[mid] > x then hi ← mid−1', indent: 2 },
    { text: 'else lo ← mid+1', indent: 2 },
    { text: 'return not found', indent: 1 },
  ]
  if (algo === 'jump') return [
    { text: 'k ← ⌈√n⌉;  i ← k−1', indent: 0 },
    { text: 'if A[i] > x then 扫描前一个块内部', indent: 1 },
    { text: 'if A[i] < x then i ← i+k  // 丢弃整块', indent: 1 },
    { text: 'scan block interior; return 命中', indent: 1 },
    { text: 'return not found', indent: 0 },
  ]
  return [
    { text: 'lo ← 0;  hi ← n−1', indent: 0 },
    { text: 'while lo ≤ hi and A[lo] ≤ x ≤ A[hi] do', indent: 1 },
    { text: 'p ← (x−A[lo])/(A[hi]−A[lo])', indent: 2 },
    { text: 'pos ← lo + ⌊p·(hi−lo)⌋', indent: 2 },
    { text: 'if A[pos] = x then return pos', indent: 2 },
    { text: 'if A[pos] < x then lo ← pos+1', indent: 2 },
    { text: 'else hi ← pos−1', indent: 2 },
    { text: 'return not found', indent: 1 },
  ]
}

const datasets = [
  { label: '均匀分布（教材例）', arr: [10, 18, 21, 35, 50, 54, 72, 81, 95], target: 72 },
  { label: '奇数序列', arr: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19], target: 13 },
  { label: '偏斜分布（最坏例）', arr: [1, 2, 3, 4, 5, 6, 7, 512], target: 7 },
]

function SearchLab() {
  const [di, setDi] = useState(0)
  const [algo, setAlgo] = useState<Algo>('binary')
  const [target, setTarget] = useState(72)
  const arr = datasets[di].arr
  const steps = useMemo(() => {
    if (algo === 'linear') return genLinear(arr, target)
    if (algo === 'binary') return genBinary(arr, target)
    if (algo === 'jump') return genJump(arr, target)
    return genInterp(arr, target)
  }, [algo, arr, target])
  const ctrl = useSteps(steps.length, 950)
  const cur = steps[Math.min(ctrl.step, steps.length - 1)]
  const reset = () => ctrl.reset()
  return (
    <Panel title="四种查找逐步对比：一次探测能排除多少候选？" hint="选数据 / 算法，调目标值并播放" accent="violet">
      <div className="toggle-row">
        {datasets.map((d, i) => <button key={d.label} className={`toggle-btn ${di === i ? 'on' : ''}`}
          onClick={() => { setDi(i); setTarget(d.target); reset() }}>{d.label}</button>)}
      </div>
      <div className="toggle-row" style={{ marginTop: 8 }}>
        {([['linear', '线性 Linear'], ['jump', '跳跃 Jump'], ['binary', '二分 Binary'], ['interp', '插值 Interpolation']] as [Algo, string][]).map(([a, l]) =>
          <button key={a} className={`toggle-btn ${algo === a ? 'on' : ''}`} onClick={() => { setAlgo(a); reset() }}>{l}</button>)}
      </div>
      <div className="slider-row">
        <label>目标 x =</label>
        <InputNumber min={-100} max={9999} value={target} onChange={(v) => { setTarget(v ?? 0); reset() }} />
        <span style={{ fontSize: 12, color: '#52607a' }}>当前区间 [{(cur.lo + 1)}, {(cur.hi + 1)}]（1-based）；橙色为探测点，绿色为已排除</span>
      </div>
      <div className="grid-2">
        <div>
          <PseudoCode lines={linesFor(algo)} active={cur.line} title={`伪代码 · ${algo === 'binary' ? '二分' : algo === 'linear' ? '线性' : algo === 'jump' ? '跳跃' : '插值'}查找`} />
          <StepControls ctrl={ctrl} total={steps.length} labels={steps.map((s) => s.desc)} />
          <div className="step-caption"><strong>{cur.desc}</strong><br />已用比较次数：<strong>{cur.count}</strong></div>
        </div>
        <div>
          <DataArray values={arr} highlight={cur.probe === null ? [] : [cur.probe]} sorted={cur.dead}
            label={cur.found ? '命中！目标位置 = ' + (cur.probe! + 1) : '橙色 = 当前探测；绿色 = 已排除的候选'} unit="数组下标从 0 开始标注" />
          <div className="metric-row">
            <div className="metric"><strong>{cur.count}</strong><span>本次比较次数</span></div>
            <div className="metric"><strong>{arr.length}</strong><span>元素总数 n</span></div>
            <div className="metric"><strong style={{ color: '#0d9488' }}>{cur.dead.length}</strong><span>已排除候选数</span></div>
          </div>
          <Note tone={algo === 'interp' ? 'warn' : 'info'}>
            {algo === 'linear' ? '未排序数组中，若只做比较且不读满 n 个槽位，把未读槽改成 x 即可让算法给出错误答案——故最坏必须 O(n)。'
              : algo === 'binary' ? '取中位使较大剩余分支最小：minⱼ max{j−1, s−j} = ⌊s/2⌋；比较一次就排除一半。'
                : algo === 'jump' ? `步长 k=${Math.ceil(Math.sqrt(arr.length))}：先跳探块端点，再在线性扫一个块，上界 ⌊n/k⌋+k−1。`
                  : '插值用值在位域中的比例预测位置；均匀数据期望 O(log log n)，偏斜数据可能每次只排除 1 个，退化到 O(n)。'}
          </Note>
        </div>
      </div>
    </Panel>
  )
}

function BoundaryLab() {
  const [n, setN] = useState(7)
  const [midRule, setMidRule] = useState<'lower' | 'upper'>('lower')
  const [pos, setPos] = useState(4)
  const [present, setPresent] = useState(true)
  const arr = useMemo(() => Array.from({ length: n }, (_, i) => 10 * (i + 1)), [n])
  const target = present ? arr[Math.min(pos, n) - 1] : arr[Math.min(pos, n) - 1] + 5
  const probes = useMemo(() => {
    let lo = 0, hi = n - 1, count = 0
    while (lo <= hi) {
      const mid = midRule === 'lower' ? lo + Math.floor((hi - lo) / 2) : lo + Math.ceil((hi - lo) / 2)
      count++
      if (arr[mid] === target) return count
      if (arr[mid] > target) hi = mid - 1
      else lo = mid + 1
    }
    return count
  }, [arr, target, midRule, n])
  const worst = n >= 1 ? Math.floor(Math.log2(n)) + 1 : 0
  return (
    <Panel title="边界调整：n、中点选择与最坏次数" hint="滑动 n / 位置，切换中点规则" accent="green">
      <div className="slider-row">
        <label>元素数 n =</label>
        <InputNumber min={1} max={16} value={n} onChange={(v) => { setN(v ?? 7); setPos(1) }} />
        <label>位置 pos =</label>
        <div style={{ flex: 1, minWidth: 160, maxWidth: 300 }}>
          <Slider min={1} max={n} value={Math.min(pos, n)} onChange={(v) => setPos(v)} />
        </div>
      </div>
      <div className="toggle-row">
        <button className={`toggle-btn ${present ? 'on' : ''}`} onClick={() => setPresent(true)}>命中 x=A[pos]</button>
        <button className={`toggle-btn ${!present ? 'on' : ''}`} onClick={() => setPresent(false)}>未命中 x=A[pos]+5</button>
        <button className={`toggle-btn ${midRule === 'lower' ? 'on' : ''}`} onClick={() => setMidRule('lower')}>下中点 ⌊(lo+hi)/2⌋</button>
        <button className={`toggle-btn ${midRule === 'upper' ? 'on' : ''}`} onClick={() => setMidRule('upper')}>上中点 ⌈(lo+hi)/2⌉</button>
      </div>
      <Formula tex={String.raw`C(0)=0,\qquad C(n)=1+C(\lfloor n/2\rfloor)\ \Longrightarrow\ C(n)=\lfloor\log_2 n\rfloor+1=\lceil\log_2(n+1)\rceil`} block
        caption="n=2ᵏ−1 时 C=k；n=2ᵏ 时 C=k+1。整数取整不会累积额外误差：⌊⌊n/2⌋/2⌋=⌊n/4⌋。" />
      <DataArray values={arr} highlight={[Math.min(pos, n) - 1]} label={`A = [${arr.join(', ')}]，x = ${target}`} />
      <div className="metric-row">
        <div className="metric"><strong>{probes}</strong><span>实际比较次数</span></div>
        <div className="metric"><strong>{worst}</strong><span>最坏界 ⌊log₂n⌋+1</span></div>
        <div className="metric"><strong>2^{Math.ceil(Math.log2(n + 1))}</strong><span>最小 2ᵗ &gt; n</span></div>
      </div>
      <Note tone="warn">教材例子 A=[10,20] 用<strong>下中点</strong>：x=5 只比 1 次（10&gt;5），x=30 要 2 次（先 10，再 20）。失败查找在区间变空时结束，次数不超过 C(n)。</Note>
    </Panel>
  )
}

function CostTable() {
  const [n, setN] = useState(65535)
  const k = Math.max(1, Math.ceil(Math.sqrt(n)))
  const rows = [
    { n: 15 }, { n: 255 }, { n: 4095 }, { n: 65535 }, { n: 1048575 }, { n },
  ].map((r) => {
    const kk = Math.max(1, Math.ceil(Math.sqrt(r.n)))
    return [r.n, r.n, Math.floor(r.n / kk) + kk - 1, Math.floor(Math.log2(r.n)) + 1]
  })
  return (
    <Panel title="增长阶对比：一次比较的价值" hint="调整 n 查看当前行的上界" accent="amber">
      <div className="slider-row"><label>自定义 n =</label>
        <InputNumber min={1} max={1048575} value={n} onChange={(v) => setN(v ?? 65535)} />
        <span style={{ fontSize: 12, color: '#52607a' }}>当前：线性 {n} · 跳跃 {Math.floor(n / k) + k - 1}（k={k}）· 二分 {Math.floor(Math.log2(n)) + 1}</span>
      </div>
      <MiniTable head={['n', '线性最坏', '跳跃上界', '二分最坏']} rows={rows} caption="跳跃：⌊n/k⌋+k−1，k=⌈√n⌉；二分：⌊log₂n⌋+1。" />
      <Formula tex={String.raw`g(k)=\frac{n}{k}+k-1,\quad g'(k)=-\frac{n}{k^2}+1=0\ \Longrightarrow\ k=\sqrt n,\ g(\sqrt n)=2\sqrt n-1`} block
        caption="小 k 端点比较多，大 k 块内线性扫描长；平衡二者得到 Θ(√n)。" />
      <Note tone="info">排序一次供多次查询：q 次线性为 O(qn)；先 O(n log n) 排序再 q 次二分为 O(n log n + q log n)。静态大数据 + 多次查询选后者；小数据或偶发查询直接线性扫描。</Note>
    </Panel>
  )
}

export default function L06() {
  return (
    <div>
      <LectureHero number="06" title="查找" en="Searching · How Much Can One Probe Tell Us?"
        keywords={['查找 Searching', '比较模型 Comparison model', '线性查找 Linear search', '跳跃查找 Jump search', '二分查找 Binary search', '插值查找 Interpolation', '下界 Lower bound']}
        intro="给定 n 条记录与关键字 x，找到匹配者或报告缺席。比较模型（Comparison model）只数 x 与存储键的三路比较（<、=、>）；无序数组最坏必须检查 n 次，而有序数组的一次探测就能排除一半候选。" />

      <Section index="01" title="四种查找的逐步对比" en="Linear, jump, binary and interpolation search">
        <p className="lead">有序让“不可能的位置”可以被排除：跳跃查找以 ⌈√n⌉ 为步长先探块端点，二分查找每次取中点，插值查找按值的比例预测位置。用同一组数据播放，直观看谁排除得更快。</p>
        <SearchLab />
      </Section>

      <Section index="02" title="边界与最坏次数" en="Tight bounds and boundary cases">
        <p className="lead">二分的最坏探测次数满足 C(n)=1+C(⌊n/2⌋)，解得 C(n)=⌊log₂n⌋+1；注意 2ᵏ 与 2ᵏ−1 的分界。中点取下中还是上中，会改变个别目标的实际比较次数。</p>
        <BoundaryLab />
      </Section>

      <Section index="03" title="从线性到对数：增长阶与代价权衡" en="Growth rates and workload tradeoffs">
        <CostTable />
      </Section>

      <Section index="04" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz question="对 n 个互异的有序键，二分查找最坏情况下的比较次数是？"
            options={['n', `⌈√n⌉`, '⌊log₂n⌋ + 1', '⌊n/2⌋']}
            answer={2} explanation="C(n)=1+C(⌊n/2⌋)，展开得 ⌊log₂n⌋+1=⌈log₂(n+1)⌉。" />
          <Quiz question="插值查找在偏斜分布数据上可能退化，主要原因是？"
            options={['键值必须是字符串', '估计位置每次可能只前进一步，几乎不排除候选', '数组必须无序', '比较不是三路比较']}
            answer={1} explanation="如 [1..7,512] 查 7，值比例约 1.17%，pos 每次向下取整只加 1，需 O(n) 次探测。" />
        </div>
      </Section>
    </div>
  )
}
