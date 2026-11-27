import { useMemo, useState } from 'react'
import { InputNumber } from 'antd'
import { motion } from 'motion/react'
import {
  LectureHero, Section, Panel, Formula, Note, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable, DataArray,
} from '../../components/Teach'

type FactStep = { k: number; phase: 'down' | 'up'; label: string }

function factSteps(n: number): FactStep[] {
  const out: FactStep[] = []
  for (let k = n; k >= 0; k--) {
    out.push({
      k,
      phase: 'down',
      label: k === 0 ? 'fact(0) = 1，基线条件（Base case）直接返回' : `进入 fact(${k})：暂停，等待 fact(${k - 1}) 的结果`,
    })
  }
  for (let k = 1; k <= n; k++) {
    out.push({ k, phase: 'up', label: `回归 fact(${k})：${k} × fact(${k - 1}) = ${k} × ${factVal(k - 1)} = ${factVal(k)}` })
  }
  return out
}

function factVal(k: number) {
  let r = 1
  for (let i = 2; i <= k; i++) r *= i
  return r
}

function FactCallChain() {
  const [n, setN] = useState(4)
  const steps = useMemo(() => factSteps(n), [n])
  const ctrl = useSteps(steps.length, 900)
  const cur = steps[Math.min(ctrl.step, steps.length - 1)]
  const down = cur.phase === 'down'
  const yOf = (k: number) => 30 + (n - k) * 54
  const stateOf = (k: number) => {
    if (k === cur.k) return down && k === 0 ? 'base' : 'active'
    return (down ? k < cur.k : k <= cur.k) ? 'done' : 'wait'
  }
  const colorOf = (s: string) => s === 'active' ? '#f59e0b' : s === 'base' ? '#0d9488' : s === 'done' ? '#4f46e5' : '#94a3b8'
  const lines = [
    { text: 'procedure fact(n)', indent: 0 },
    { text: 'if n = 0 then', indent: 1 },
    { text: 'return 1          // 基线条件', indent: 2 },
    { text: 'return n × fact(n − 1)  // 递归情形', indent: 1 },
  ]
  const activeLine = ctrl.step === 0 ? 0 : down && cur.k === 0 ? 2 : 3

  return (
    <Panel title="阶乘的调用链：先下降，再回归" hint="调整 n 并点击播放" accent="violet">
      <div className="slider-row">
        <label>n =</label>
        <InputNumber min={1} max={6} value={n} onChange={(v) => { setN(v ?? 4); ctrl.reset() }} />
        <span style={{ fontSize: 12, color: '#52607a' }}>共 {steps.length} 个步骤：{n + 1} 次下降 + {n} 次回归</span>
      </div>
      <Formula tex={String.raw`\mathrm{fact}(n)=\begin{cases}1, & n=0\\ n\cdot \mathrm{fact}(n-1), & n\ge 1\end{cases}`} block
        caption="递归定义（Recursive definition）：用更小的输入定义同一个函数。" />
      <div className="grid-2">
        <div>
          <PseudoCode lines={lines} active={activeLine} title="伪代码 fact(n) · 高亮当前执行行" />
          <StepControls ctrl={ctrl} total={steps.length} labels={steps.map((s) => s.label)} />
          <div className="step-caption">
            <strong>{cur.label}</strong>
            <br />{down ? '此刻所有非基线调用都悬停在调用栈（Call stack）中，乘法一个也未完成。'
              : '每一次 return 恰好完成一个被挂起的乘法，最终得到 ' + factVal(n) + '。'}
          </div>
        </div>
        <div className="svg-stage">
          <svg width="520" height={46 + (n + 1) * 54} viewBox={`0 0 520 ${46 + (n + 1) * 54}`}>
            {Array.from({ length: n }, (_, i) => {
              const k = n - i
              return <line key={k} x1={260} y1={yOf(k) + 20} x2={260} y2={yOf(k - 1) - 20}
                stroke="#b9c6df" strokeWidth={2} strokeDasharray="5 4" />
            })}
            {Array.from({ length: n + 1 }, (_, i) => {
              const k = n - i
              const s = stateOf(k)
              const computed = k === 0 ? (!down || cur.k === 0) : s === 'done' || (s === 'active' && !down)
              return (
                <g key={k}>
                  <motion.rect x={148} y={yOf(k)} width={224} height={40} rx={11}
                    animate={{ stroke: colorOf(s), strokeWidth: s === 'active' || s === 'base' ? 4 : 2, opacity: s === 'wait' ? 0.55 : 1 }}
                    transition={{ duration: 0.25 }} fill="#fff" />
                  <text x={260} y={yOf(k) + 25} textAnchor="middle" fontSize="13" fontWeight="700"
                    fill={colorOf(s)} fontFamily="ui-monospace, monospace">
                    fact({k}) = {computed ? factVal(k) : '?'}
                  </text>
                </g>
              )
            })}
          </svg>
          <div className="legend">
            <span><i style={{ background: '#f59e0b' }} />当前调用</span>
            <span><i style={{ background: '#0d9488' }} />基线</span>
            <span><i style={{ background: '#4f46e5' }} />已算出</span>
            <span><i style={{ background: '#94a3b8' }} />未到达</span>
          </div>
        </div>
      </div>
    </Panel>
  )
}

type RevStep = { arr: number[]; left: number; right: number; action: string; kind: 'init' | 'swap' | 'shrink' | 'base' }
const revPresets = [
  { label: '[1, 2, 3, 4, 5]', values: [1, 2, 3, 4, 5] },
  { label: '[1, 2, 3, 4]', values: [1, 2, 3, 4] },
  { label: '[1, 2, 3, 4, 5, 6]', values: [1, 2, 3, 4, 5, 6] },
]

function revSteps(input: number[]): RevStep[] {
  const arr = [...input]
  const out: RevStep[] = [{ arr: [...arr], left: 0, right: arr.length - 1, action: 'reverse(A, 0, n−1)：处理整个区间', kind: 'init' }]
  let left = 0, right = arr.length - 1
  while (left < right) {
    ;[arr[left], arr[right]] = [arr[right], arr[left]]
    out.push({ arr: [...arr], left, right, action: `交换端点 A[${left}] ↔ A[${right}]，两端就位`, kind: 'swap' })
    left++; right--
    out.push({ arr: [...arr], left, right, action: `递归 reverse(A, ${left}, ${right})：区间长度 ${Math.max(0, right - left + 1)}`, kind: 'shrink' })
  }
  out.push({ arr: [...arr], left, right, action: 'left ≥ right：长度 ≤ 1 的区间天然已反转，直接返回', kind: 'base' })
  return out
}

function ReverseLab() {
  const [pi, setPi] = useState(0)
  const steps = useMemo(() => revSteps(revPresets[pi].values), [pi])
  const ctrl = useSteps(steps.length, 950)
  const cur = steps[Math.min(ctrl.step, steps.length - 1)]
  const lines = [
    { text: 'procedure reverse(A, left, right)', indent: 0 },
    { text: 'if left ≥ right then return   // 基线', indent: 1 },
    { text: 'swap(A[left], A[right])       // 局部工作', indent: 1 },
    { text: 'reverse(A, left+1, right−1)   // 更小的区间', indent: 1 },
  ]
  const activeLine = cur.kind === 'base' ? 1 : cur.kind === 'swap' ? 2 : cur.kind === 'init' ? 0 : 3

  return (
    <Panel title="数组反转：在更短的区间上做同一件事" hint="切换数组并逐步播放" accent="green">
      <div className="toggle-row">
        {revPresets.map((p, i) => <button key={p.label} className={`toggle-btn ${i === pi ? 'on' : ''}`}
          onClick={() => { setPi(i); ctrl.reset() }}>{p.label}</button>)}
      </div>
      <PseudoCode lines={lines} active={activeLine} title="伪代码 reverse(A, left, right)" />
      <DataArray values={cur.arr} highlight={cur.kind === 'base' ? [] : [cur.left, cur.right]}
        label={`当前区间 [${cur.left}, ${cur.right}]（橙色为两端点）`} />
      <StepControls ctrl={ctrl} total={steps.length} labels={steps.map((s) => s.action)} />
      <div className="step-caption"><strong>{cur.action}</strong></div>
      <Formula tex={String.raw`\mu(A[\ell\ldots r])=r-\ell+1,\qquad \mu_{\text{next}}=\mu-2`} block
        caption="终止度量（Termination measure）：区间长度每次减少 2，最终必然 ≤ 1。" />
      <Note tone="success">正确性由归纳保证：基线时长度 ≤ 1 已反转；归纳假设内层 m−2 个元素已反转，加上外层一次交换，整个区间即被反转。</Note>
    </Panel>
  )
}

function buildFibTree(n: number) {
  const nodes: { id: number; label: string; x: number; y: number }[] = []
  const edges: [number, number][] = []
  let leaf = 0, nextId = 0
  const walk = (k: number, depth: number): number => {
    const id = nextId++
    if (k <= 1) {
      nodes.push({ id, label: `fib(${k})`, x: 34 + leaf++ * 62, y: 26 + depth * 56 })
      return id
    }
    const l = walk(k - 1, depth + 1)
    const r = walk(k - 2, depth + 1)
    const lx = nodes.find((nd) => nd.id === l)!.x
    const rx = nodes.find((nd) => nd.id === r)!.x
    nodes.push({ id, label: `fib(${k})`, x: (lx + rx) / 2, y: 26 + depth * 56 })
    edges.push([id, l], [id, r])
    return id
  }
  walk(n, 0)
  return { nodes, edges, width: Math.max(360, leaf * 62 + 20), height: 26 + 56 * n + 46 }
}

function upToVal(n: number) {
  const v: number[] = [0, 1]
  for (let i = 2; i <= n; i++) v[i] = v[i - 1] + v[i - 2]
  return v
}

function upToCalls(n: number) {
  const c: number[] = [1, 1]
  for (let i = 2; i <= n; i++) c[i] = 1 + c[i - 1] + c[i - 2]
  return c
}

function FibCost() {
  const [n, setN] = useState(6)
  const vals = useMemo(() => upToVal(12), [])
  const calls = useMemo(() => upToCalls(12), [])
  const tree = useMemo(() => buildFibTree(Math.min(n, 5)), [n])
  const pos = useMemo(() => new Map(tree.nodes.map((nd) => [nd.id, nd])), [tree])
  return (
    <Panel title="递归树与调用次数：同样的结构，代价天差地别" hint="调整 n 观察指数增长" accent="amber">
      <div className="slider-row">
        <label>n =</label>
        <InputNumber min={0} max={10} value={n} onChange={(v) => setN(v ?? 6)} />
        <span style={{ fontSize: 12, color: '#52607a' }}>fib({n}) = {vals[n]}，朴素递归共调用 <strong>{calls[n]}</strong> 次</span>
      </div>
      <Formula tex={String.raw`T(n)=T(n-1)+T(n-2)+1,\quad T(0)=T(1)=1\ \Longrightarrow\ T(n)=\Theta(\varphi^n),\ \varphi=\frac{1+\sqrt5}{2}`} block
        caption="阶乘只有一条链，调用次数 n+1；Fibonacci 的递归树（Recursion tree）却逐层翻倍。" />
      <div className="metric-row">
        <div className="metric"><strong>{n + 1}</strong><span>fact(n) 调用次数</span></div>
        <div className="metric"><strong style={{ color: '#d97706' }}>{calls[n]}</strong><span>fib(n) 调用次数</span></div>
        <div className="metric"><strong>{(calls[n] / (n + 1)).toFixed(1)}×</strong><span>倍数差距</span></div>
      </div>
      <DataArray values={Array.from({ length: n + 1 }, (_, k) => calls[k])} highlight={[n]}
        label="横轴：参数 k（0…n）；柱高：fib(k) 的递归调用次数" />
      <MiniTable head={['k', 'fib(k)', '调用次数 T(k)']} rows={Array.from({ length: n + 1 }, (_, k) => [k, vals[k], calls[k]])}
        caption="递归定义 fib(n)=fib(n−1)+fib(n−2)（基线 n≤1 返回 n）" />
      <div className="svg-stage" style={{ marginTop: 12 }}>
        <svg width={tree.width} height={tree.height} viewBox={`0 0 ${tree.width} ${tree.height}`}>
          {tree.edges.map(([a, b], i) => (
            <line key={i} x1={pos.get(a)!.x} y1={pos.get(a)!.y + 15} x2={pos.get(b)!.x} y2={pos.get(b)!.y - 15}
              stroke="#b9c6df" strokeWidth={2} />
          ))}
          {tree.nodes.map((nd, i) => (
            <motion.g key={nd.id} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <circle cx={nd.x} cy={nd.y} r="16" fill={i === 0 ? '#4f46e5' : '#eef2ff'}
                stroke={i === 0 ? '#4338ca' : '#a5b4fc'} strokeWidth={2} />
              <text x={nd.x} y={nd.y + 4} textAnchor="middle" fontSize="10" fontWeight="700"
                fill={i === 0 ? '#fff' : '#312e81'}>{nd.label}</text>
            </motion.g>
          ))}
        </svg>
      </div>
      <Note tone="warn">上图展示的是 fib({Math.min(n, 5)}) 的调用树；相同的子问题（如 fib(2)）被反复重算，这正是朴素递归低效的根源。</Note>
    </Panel>
  )
}

export default function L01() {
  return (
    <div>
      <LectureHero number="01" title="递归与正确性" en="Recursion and Correctness"
        keywords={['递归 Recursion', '基线条件 Base case', '递归情形 Recursive case', '终止性 Termination', '归纳 Induction', '强归纳 Strong induction', '回溯 Backtracking']}
        intro="递归定义（Recursive definition）指在同一函数上作用于更小的输入。程序逐行镜像数学定义；但要信任它，必须分别证明终止性（Termination）与正确性（Correctness）。" />

      <Section index="01" title="用更小的输入定义自己" en="A definition that refers to itself">
        <p className="lead">阶乘（Factorial）是标准起点：<strong>基线条件（Base case）</strong> fact(0)=1 直接给出值；<strong>递归情形（Recursive case）</strong> fact(n)=n·fact(n−1) 引用前一个值。算法的每一行都实现定义中的一行。</p>
        <FactCallChain />
      </Section>

      <Section index="02" title="终止性与正确性：两份证明义务" en="Termination & correctness obligations">
        <div className="grid-2">
          <Panel title="终止：必须存在递减度量" hint="Termination measure" accent="amber">
            <p className="prose">光有基线条件还不够——还必须保证<strong>每一次递归调用都朝向基线前进</strong>。fact(n) 用 n−1，度量 μ(n)=n 严格递减；而 loop(n) 用 loop(n+1) 只会越走越远，永不终止。</p>
            <Formula tex={String.raw`\mu(4)=4>\mu(3)=3>\mu(2)=2>\mu(1)=1>\mu(0)=0`} block />
            <Note tone="warn">三个条件：① 度量是非负整数；② 每次递归调用严格变小；③ 到达最小值时触发基线。</Note>
          </Panel>
          <Panel title="正确：归纳沿着递归结构走" hint="Induction mirrors recursion" accent="violet">
            <MiniTable head={['递归算法', '归纳证明']} rows={[
              ['规模 n 的规格说明', '命题 P(n)'],
              ['基线条件', '归纳基础（Induction base）'],
              ['较小的调用是正确的', '归纳假设（Hypothesis）'],
              ['局部工作产生当前答案', '归纳步骤（Induction step）'],
            ]} />
            <Formula tex={String.raw`P(0)\longrightarrow P(1)\longrightarrow P(2)\longrightarrow\cdots`} block
              caption="归纳证明的是一整族命题 P(n)，而非单个输入。" />
          </Panel>
        </div>
        <Panel title="示例：前 n 个奇数之和" hint="1 + 3 + 5 + ⋯ + (2n − 1) = n²" accent="green">
          <Formula tex={String.raw`1+3+5+\cdots+(2n-1)=n^2`} block caption="每个奇数给正方形添上一层 L 形（gnomon），故总和为 n²。" />
          <PseudoCode title="归纳步骤（Equation ladder）" lines={[
            { text: '1 + 3 + ⋯ + (2k−1) + (2k+1)', indent: 0, note: '加入下一个奇数' },
            { text: '= k² + (2k+1)', indent: 1, note: '使用归纳假设 P(k)' },
            { text: '= (k+1)²', indent: 1, note: '完全平方，即得 P(k+1)' },
          ]} />
          <Note tone="info">归纳假设（Induction hypothesis）是<strong>为证明下一case而临时假定</strong>的条件，不是结论；强归纳（Strong induction）允许使用所有更小的 case，与普通归纳逻辑等价。</Note>
        </Panel>
      </Section>

      <Section index="03" title="数组反转：缩小同一个区间" en="Reversing an array recursively">
        <p className="lead">目标：<strong>原地（In place）</strong>反转 A[left…right]。局部工作只交换两个端点，然后把规模减 2 的同形问题交给递归；奇数长度最终 left=right，偶数长度最终 left&gt;right，两者都命中基线。</p>
        <ReverseLab />
      </Section>

      <Section index="04" title="递归树的代价：阶乘 vs Fibonacci" en="Cost of recursion trees">
        <p className="lead">递归让代码简洁，但代价取决于<strong>调用树（Recursion tree）的形状</strong>。阶乘是单链；Fibonacci 分成两支且大量重叠子问题被重复计算，调用次数呈指数增长。</p>
        <FibCost />
      </Section>

      <Section index="05" title="从递归到枚举，再检查理解" en="Permutations, combinations & quiz">
        <MiniTable head={['问题', '递归决策', '产出数量']} rows={[
          ['排列 Permutation', '固定一位 → 递归填后缀 → 回溯复原', <Formula tex={String.raw`n! = n(n-1)\cdots 1`} />],
          ['组合 Combination', '对下一个元素“选 / 不选”二分支', <Formula tex={String.raw`\binom{n}{k}`} />],
        ]} />
        <Note tone="info">排列的度量是未fix的位数 length(A)−first，每次减 1；组合则用 include/exclude 把每个子集恰好生成一次。详细运行时间分析留待后续。</Note>
        <div className="grid-2" style={{ marginTop: 14 }}>
          <Quiz question="关于递归，下列哪一项是保证算法终止的充分条件？"
            options={['只要写了基线条件就一定会终止', '存在非负整数度量，且每次递归调用都严格减小它', '递归函数的代码足够短', '递归调用返回的值足够大']}
            answer={1} explanation="基线条件本身不够；必须由递减度量保证每一条调用链最终抵达基线。" />
          <Quiz question="朴素递归 fib(n)（fib(0)=0, fib(1)=1）的调用次数满足哪个递推？"
            options={['T(n)=T(n−1)+1', 'T(n)=2T(n−1)', 'T(n)=T(n−1)+T(n−2)+1', 'T(n)=n+1']}
            answer={2} explanation="一次调用产生两个子调用再加自身，故 T(n)=T(n−1)+T(n−2)+1，呈 Θ(φⁿ) 增长。" />
        </div>
      </Section>
    </div>
  )
}
