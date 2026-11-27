import { useMemo, useState } from 'react'
import { Button, Slider } from 'antd'
import { motion } from 'motion/react'
import { Shuffle } from 'lucide-react'
import {
  LectureHero, Section, Panel, Note, Formula, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable, DataArray,
} from '../../components/Teach'

type Frame = {
  arr: string[]
  first: number
  i: number | null
  outputs: string[][]
  note: string
  activeLine: number
  action: 'call' | 'output' | 'swap' | 'return'
}

function factorial(n: number): number {
  let r = 1
  for (let t = 2; t <= n; t++) r *= t
  return r
}

function permutations(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  return factorial(n) / factorial(n - k)
}

function enumeratePermutations(n: number) {
  const frames: Frame[] = []
  const A = Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i))
  const outputs: string[][] = []
  const push = (first: number, i: number | null, note: string, activeLine: number, action: Frame['action']) => {
    frames.push({ arr: [...A], first, i, outputs: outputs.map((o) => [...o]), note, activeLine, action })
  }
  const permute = (first: number) => {
    push(first, null, `调用 PERMUTE(A, ${first})：前 ${first} 位已固定，后缀 ${n - first} 个待排。`, 0, 'call')
    if (first === n) {
      outputs.push([...A])
      push(first, null, `first = n → 输出第 ${outputs.length} 个排列：${A.join('')}。`, 2, 'output')
      return
    }
    for (let i = first; i < n; i++) {
      ;[A[first], A[i]] = [A[i], A[first]]
      push(first, i, `swap(A[${first}], A[${i}]) → ${A.join(' ')}；递归排后面。`, 4, 'swap')
      permute(first + 1)
      ;[A[first], A[i]] = [A[i], A[first]]
      push(first, i, `第二次 swap 撤销 → ${A.join(' ')}；尝试下一个 i。`, 6, 'return')
    }
    push(first, null, `位置 ${first} 的所有选择已试完，返回上层。`, 8, 'return')
  }
  permute(0)
  return { frames, outputs }
}

function GrowthChart({ n }: { n: number }) {
  const W = 560
  const H = 210
  const x0 = 44
  const y0 = 176
  const maxN = 8
  const maxLog = Math.log10(factorial(maxN))
  const px = (x: number) => x0 + (x - 1) * ((W - 66) / (maxN - 1))
  const py = (v: number) => y0 - (Math.log10(Math.max(1, v)) / maxLog) * (y0 - 22)
  const line = (fn: (x: number) => number) =>
    Array.from({ length: maxN }, (_, idx) => `${px(idx + 1)},${py(fn(idx + 1))}`).join(' ')
  const series = [
    { name: 'n!', fn: factorial, color: '#7c3aed' },
    { name: '2ⁿ', fn: (x: number) => 2 ** x, color: '#f59e0b' },
    { name: 'n²', fn: (x: number) => x * x, color: '#0d9488' },
  ]
  return (
    <div className="svg-stage">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '100%', height: 'auto' }}>
        {[0, 1, 2, 3, 4].map((d) => (
          <g key={d}>
            <line x1={x0} y1={y0 - (d / maxLog) * (y0 - 22)} x2={W - 16} y2={y0 - (d / maxLog) * (y0 - 22)}
              stroke="#e3e8f2" strokeDasharray="4 4" />
            <text x={x0 - 8} y={y0 - (d / maxLog) * (y0 - 22) + 4} textAnchor="end" fontSize="9" fill="#8591a8">10^{d}</text>
          </g>
        ))}
        <line x1={x0} y1={y0} x2={W - 16} y2={y0} stroke="#94a3b8" />
        {Array.from({ length: maxN }, (_, idx) => (
          <text key={idx} x={px(idx + 1)} y={y0 + 15} textAnchor="middle" fontSize="10" fill="#52607a">{idx + 1}</text>
        ))}
        {series.map((s) => (
          <polyline key={s.name} points={line(s.fn)} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" />
        ))}
        {n <= maxN && (
          <g>
            <line x1={px(n)} y1={22} x2={px(n)} y2={y0} stroke="#6366f1" strokeDasharray="3 3" strokeWidth="1.5" />
            <text x={px(n) + 4} y={32} fontSize="10" fontWeight="700" fill="#4f46e5">n={n}</text>
          </g>
        )}
      </svg>
      <div className="legend">
        {series.map((s) => <span key={s.name}><i style={{ background: s.color }} /> {s.name}（纵轴 log₁₀ 缩放）</span>)}
      </div>
    </div>
  )
}

function PermLab() {
  const [n, setN] = useState(4)
  const built = useMemo(() => enumeratePermutations(n), [n])
  const ctrl = useSteps(built.frames.length, 620)
  const frame = built.frames[Math.min(ctrl.step, built.frames.length - 1)]
  const lines = [
    { text: 'procedure PERMUTE(A, first)', indent: 0 },
    { text: 'if first = length(A) then', indent: 1 },
    { text: 'output copy(A); return', indent: 2 },
    { text: 'for i ← first to length(A)−1 do', indent: 1 },
    { text: 'swap(A[first], A[i])', indent: 2 },
    { text: 'PERMUTE(A, first+1)', indent: 2 },
    { text: 'swap(A[first], A[i])   // 撤销', indent: 2 },
    { text: 'end for', indent: 1 },
    { text: 'end procedure', indent: 0 },
  ]
  return (
    <Panel title="全排列枚举：交换 + 回溯" hint="逐步观察 swap / 撤销" accent="violet">
      <div className="slider-row">
        <label>元素个数 n =</label><b style={{ color: '#4f46e5', minWidth: 16 }}>{n}</b>
        <Slider min={1} max={5} value={n} onChange={(v) => { setN(v); ctrl.reset() }} />
        <Button size="small" icon={<Shuffle size={13} />}
          onClick={() => { setN(4); ctrl.reset() }}>恢复 n=4</Button>
      </div>
      <p className="prose">位置 <b>first</b> 之前已固定；循环把 A[first] 与 A[i]（i ≥ first）交换，让每个剩余元素轮流坐上第 first 位。递归返回后再换回来，保证下一轮从原状态出发。</p>
      <div className="grid-2">
        <div>
          <PseudoCode lines={lines} active={frame.activeLine} title="PERMUTE(A, first) · 交换法" />
          <StepControls ctrl={ctrl} total={built.frames.length} labels={built.frames.map((f) => f.note)} />
        </div>
        <div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            {frame.arr.map((c, idx) => {
              const fixed = idx < frame.first
              const swapping = frame.i !== null && (idx === frame.first || idx === frame.i)
              return (
                <motion.div key={`${idx}-${c}`} initial={{ scale: 0.8 }} animate={{ scale: swapping ? 1.14 : 1 }}
                  style={{
                    width: 42, height: 46, display: 'grid', placeItems: 'center', borderRadius: 9,
                    fontWeight: 800, fontSize: 17,
                    background: swapping ? '#f59e0b' : fixed ? '#7c3aed' : '#eef2ff',
                    color: swapping || fixed ? '#fff' : '#4f46e5',
                    boxShadow: swapping ? '0 0 0 3px rgba(245,158,11,.25)' : 'none',
                  }}>
                  {c}<small style={{ position: 'absolute', marginTop: 58, fontSize: 9, color: '#8591a8' }}>{idx}</small>
                </motion.div>
              )
            })}
          </div>
          <div className="legend">
            <span><i style={{ background: '#7c3aed' }} /> 已固定前缀</span>
            <span><i style={{ background: '#f59e0b' }} /> 本次交换的两位</span>
            <span><i style={{ background: '#eef2ff' }} /> 待排列后缀</span>
          </div>
          <div className="step-caption" style={{ marginTop: 12, borderLeftColor: frame.action === 'output' ? '#0d9488' : '#4f46e5' }}>
            <strong>{frame.note}</strong><br />
            当前 A = [{frame.arr.join(', ')}]　|　first = {frame.first}　|　输出 {frame.outputs.length} / {factorial(n)}
          </div>
        </div>
      </div>
      <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 120, overflowY: 'auto' }}>
        {frame.outputs.slice(-24).map((o, idx) => (
          <span key={`${idx}-${o.join('')}`} style={{ background: '#f5f3ff', color: '#6d28d9',
            border: '1px solid #ddd6fe', borderRadius: 6, padding: '3px 8px', fontFamily: 'ui-monospace, monospace', fontSize: 12 }}>
            {o.join('')}
          </span>
        ))}
        {frame.outputs.length === 0 && <span className="prose">（还没有输出，点击播放开始枚举）</span>}
      </div>
      <Note tone="info">终止性由 <Formula tex={String.raw`m=n-\mathrm{first}`} /> 保证：每深入一层 m 减 1，m=0 时直接输出。正确性用加强归纳：每个“首元素是谁”的分支互斥且穷尽，第二次 swap 把数组恢复到进入时的状态。</Note>
    </Panel>
  )
}

function CountLab() {
  const [n, setN] = useState(6)
  const [k, setK] = useState(3)
  const p = permutations(n, k)
  const c = k <= n ? factorial(n) / (factorial(k) * factorial(n - k)) : 0
  const factSeq = Array.from({ length: n }, (_, i) => factorial(i + 1))
  return (
    <Panel title="排列数与阶乘增长" hint="P(n,k) vs C(n,k)" accent="green">
      <div className="slider-row">
        <label>n =</label><b style={{ color: '#4f46e5', minWidth: 18 }}>{n}</b>
        <Slider min={1} max={10} value={n} onChange={(v) => { setN(v); setK((old) => Math.min(old, v)) }} />
      </div>
      <div className="slider-row">
        <label>k =</label><b style={{ color: '#4f46e5', minWidth: 18 }}>{k}</b>
        <Slider min={0} max={n} value={k} onChange={(v) => setK(Math.max(0, Math.min(v, n)))} />
      </div>
      <Formula tex={String.raw`P(n,k)=\frac{n!}{(n-k)!}=n(n-1)\cdots(n-k+1),\qquad P(n,n)=n!`} block caption="从 n 个不同元素中有序地选出 k 个；顺序不同算不同排列。" />
      <div className="metric-row">
        <div className="metric"><strong>{p}</strong><span>P(n,k) 排列数</span></div>
        <div className="metric"><strong>{Math.round(c)}</strong><span>C(n,k) 组合数</span></div>
        <div className="metric"><strong>{factorial(k)}</strong><span>k! 倍差</span></div>
        <div className="metric"><strong>{factorial(n) >= 1000000 ? (factorial(n) / 1e6).toFixed(1) + 'M' : factorial(n)}</strong><span>n! 全排列</span></div>
      </div>
      <Note tone="info">每个组合内部有 k! 种顺序，故 <Formula tex={String.raw`P(n,k)=k!\cdot\binom{n}{k}`} />。k=0 时 P(n,0)=1（空序列），k=n 时就是 n!。</Note>
      <div className="grid-2" style={{ marginTop: 10 }}>
        <div>
          <DataArray values={factSeq} highlight={[n - 1]} label={`阶乘序列 1! … ${n}!（柱高按最大值归一）`} />
          <MiniTable head={['n', 'n!', 'P(n,k)', 'C(n,k)']} rows={[
            [n, factorial(n), p, Math.round(c)],
            [n - 1 >= 0 ? n - 1 : 0, factorial(Math.max(0, n - 1)), permutations(Math.max(0, n - 1), Math.min(k, Math.max(0, n - 1))), Math.round(k <= n - 1 ? factorial(n - 1) / (factorial(k) * factorial(n - 1 - k)) : 0)],
          ]} caption="阶乘把规模迅速放大；n! 比指数 2ⁿ 增长更快。" />
        </div>
        <GrowthChart n={n} />
      </div>
    </Panel>
  )
}

export default function Perm() {
  return (
    <div>
      <LectureHero number="N1b" title="排列" en="Permutations · Generation, Counting and Factorial Growth"
        keywords={['排列 Permutation', '置换 Sequence', '阶乘 Factorial', '排列数 k-permutation', '回溯 Backtracking', '交换 Swap']}
        intro="排列既要选元素，又要定顺序。n 个不同元素的全排列有 n! 个；有序选 k 个则是 P(n,k)。交换法用“选一个、递归、换回来”把全部排列恰好生成一次。" />

      <Section index="01" title="排列与排列数" en="Definition and counting">
        <p className="lead"><strong>排列</strong>是包含 n 个不同元素各一次的序列；空序列是 0 个元素的唯一排列。与组合不同，<Formula tex={String.raw`ab\neq ba`} />——顺序算数。</p>
        <div className="grid-2">
          <Panel title="乘法原理" hint="Counting principle">
            <p className="prose">第一位有 n 种选法，第二位 n−1 种……依次相乘：</p>
            <Formula tex={String.raw`P(n,k)=n(n-1)\cdots(n-k+1)=\frac{n!}{(n-k)!}`} block />
            <MiniTable head={['概念', '公式', '是否计顺序', '例（n=4,k=2）']} rows={[
              ['组合 Combination', 'C(n,k)', '否', '6'],
              ['排列 k-permutation', 'P(n,k)', '是', '12'],
              ['全排列', 'n!', '是', '24'],
            ]} />
          </Panel>
          <Panel title="交换法生成全排列" hint="Swap & backtrack" accent="amber">
            <p className="prose">固定前缀 A[0…first−1]，让 i 从 first 扫到 n−1：交换 A[first] 与 A[i]，递归排列后缀，返回后再交换一次<strong>撤销</strong>。</p>
            <PseudoCode title="PERMUTE(A, first) · 交换法" lines={[
              { text: 'procedure PERMUTE(A, first)', indent: 0 },
              { text: 'if first = length(A) then', indent: 1 },
              { text: 'output copy(A); return', indent: 2 },
              { text: 'for i ← first to length(A)−1 do', indent: 1 },
              { text: 'swap(A[first], A[i])', indent: 2 },
              { text: 'PERMUTE(A, first+1)', indent: 2 },
              { text: 'swap(A[first], A[i])   // 撤销', indent: 2 },
              { text: 'end for', indent: 1 },
              { text: 'end procedure', indent: 0 },
            ]} />
            <Note tone="warn">数组在递归调用间共享；输出必须记录当前<strong>值</strong>（或拷贝），否则后续 swap 会改变已存结果。</Note>
          </Panel>
        </div>
      </Section>

      <Section index="02" title="交互：逐步枚举全排列" en="Step through the swap recursion">
        <PermLab />
      </Section>

      <Section index="03" title="交互：排列数与阶乘增长" en="P(n,k) and factorial growth">
        <CountLab />
      </Section>

      <Section index="04" title="正确性：加强归纳" en="Correctness of the swap algorithm">
        <Panel title="命题 P(m)：m = n − first 个待定位置" hint="Strong induction">
          <p className="prose">进入调用时数组状态为 B。命题：该调用把“保持 B[0…first−1] 固定、任意排列 B[first…n−1]”所得的数组的集合<strong>各输出一次且仅一次</strong>，前缀不变，返回时 A = B。</p>
          <MiniTable head={['步骤', '论点']} rows={[
            ['终止', 'm = n−first 非负且每层减 1；m=0 时直接输出并停止。'],
            ['基例 m=0', '唯一合法数组就是 B，输出一次且不改动。'],
            ['归纳步', '第 i 轮交换后 B[first]=原 B[i]，后 m−1 位的排列由归纳假设各生成一次。'],
            ['互斥穷尽', '每个合法排列的首位必是某个 B[i]；元素互异使 i 唯一，故不重不漏。'],
            ['恢复', '第二次 swap 令每轮结束都回到 B，故调用返回 A = B。'],
          ]} />
          <Note tone="success">初始调用 permute(A,0) 的前缀为空，因此输出全部 n! 个排列，且数组最终恢复原状。这正是“加强命题让归纳更容易”的范例。</Note>
        </Panel>
      </Section>

      <Section index="05" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz question="从 5 个不同元素中有序选出 3 个，排列数 P(5,3) 等于？"
            options={['10', '60', '120', '125']} answer={1}
            explanation="P(5,3)=5·4·3=60；对应的组合数 C(5,3)=10，相差 3!=6 倍。" />
          <Quiz question="交换法生成排列时，第二次 swap 的主要作用是："
            options={[
              '把数组恢复到本轮开始前的状态，让下一轮公平选择',
              '把当前排列按字典序排序',
              '删除重复输出的排列',
              '减少递归深度',
            ]} answer={0}
            explanation="撤销交换保证每次迭代都从进入时的状态 B 出发；这是归纳命题“返回时 A=B”的体现，也避免污染后续分支。" />
        </div>
      </Section>
    </div>
  )
}
