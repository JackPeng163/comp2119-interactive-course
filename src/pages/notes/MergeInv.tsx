import { useMemo, useState } from 'react'
import { Button, Input, Slider } from 'antd'
import { RotateCcw, Shuffle } from 'lucide-react'
import {
  LectureHero, Section, Panel, Note, Formula, Quiz,
  StepControls, useSteps, PseudoCode, DataArray, MiniTable, Toggle,
} from '../../components/Teach'

const PRESETS: { label: string; values: number[] }[] = [
  { label: '讲义例 [2,4,3,1,5]', values: [2, 4, 3, 1, 5] },
  { label: '完全逆序', values: [5, 4, 3, 2, 1] },
  { label: '已经有序', values: [1, 2, 3, 4, 5] },
  { label: '含重复值', values: [3, 3, 1, 2] },
]

function parseNums(s: string): number[] {
  const out = s.split(/[,\s，、]+/).map((x) => Number(x.trim())).filter((x) => Number.isFinite(x)).slice(0, 12)
  return out.length ? out : [0]
}

function countInv(xs: number[]): number {
  return xs.reduce((s, v, i) => s + xs.slice(0, i).filter((x) => x > v).length, 0)
}

/* ---------------- 分解实验：左 / 右 / 跨半 + 平局规则 ---------------- */
function CrossPairLab() {
  const [text, setText] = useState('2,4,3,1,5')
  const arr = useMemo(() => parseNums(text), [text])
  const [m, setM] = useState(2)
  const split = Math.min(Math.max(m, 0), arr.length)
  const [rule, setRule] = useState('le')

  const left = arr.slice(0, split)
  const right = arr.slice(split)
  const leftInv = countInv(left)
  const rightInv = countInv(right)
  const cross = left.reduce((s, x) => s + right.filter((y) => x > y).length, 0)
  const total = countInv(arr)

  const L = [...left].sort((a, b) => a - b)
  const R = [...right].sort((a, b) => a - b)
  const cmp = rule === 'le' ? (a: number, b: number) => a <= b : (a: number, b: number) => a < b
  const trace: { step: number; test: string; side: string; add: number }[] = []
  let i = 0, j = 0, x = 0, s = 1
  while (i < L.length && j < R.length) {
    if (cmp(L[i], R[j])) {
      trace.push({ step: s++, test: `${L[i]} ${rule === 'le' ? '≤' : '<'} ${R[j]} → 取左`, side: 'L', add: 0 })
      i++
    } else {
      const add = L.length - i
      x += add
      trace.push({ step: s++, test: `${L[i]} > ${R[j]} → 取右`, side: 'R', add })
      j++
    }
  }
  while (j < R.length) { trace.push({ step: s++, test: `右侧剩余 ${R[j]}`, side: 'R', add: 0 }); j++ }
  while (i < L.length) { trace.push({ step: s++, test: `左侧剩余 ${L[i]}`, side: 'L', add: 0 }); i++ }

  return (
    <Panel title="分解逆序对：左 + 右 + 跨半" hint="调整切分点与比较规则" accent="blue">
      <p className="prose">把区间 A[low..high] 在 mid 处一分为二。任意 p &lt; q 的对只有三种归属：都在左半、都在右半、或 p ≤ mid &lt; q（称为<strong>跨半对</strong>）。前两部分由递归给出，只有跨半数 X 需要在归并时新算。</p>
      <Formula tex={String.raw`I(A[\mathrm{low}..\mathrm{high}])=I(A[\mathrm{low}..\mathrm{mid}])+I(A[\mathrm{mid}+1..\mathrm{high}])+X`} block caption="X = |{(p,q) : low ≤ p ≤ mid < q ≤ high, A[p] > A[q]}|" />
      <div className="slider-row">
        <label>A =</label>
        <Input value={text} onChange={(e) => { setText(e.target.value); setM(Math.min(m, parseNums(e.target.value).length)) }} style={{ maxWidth: 230 }} />
        <label>切分点 m = {split}</label>
      </div>
      <Slider min={0} max={arr.length} value={split} onChange={(v) => setM(v as number)} tooltip={{ formatter: (v) => `左半 A[1..${v ?? 0}]，右半 A[${(v ?? 0) + 1}..${arr.length}]` }} />
      <div className="toggle-row" style={{ marginTop: 10 }}>
        <Toggle options={[
          { label: '取左用 ≤（正确）', value: 'le' },
          { label: '取左用 <（会误计相等）', value: 'lt' },
        ]} value={rule} onChange={setRule} />
      </div>
      <DataArray values={arr} highlight={arr.map((_, idx) => (idx < split ? idx : -1)).filter((idx) => idx >= 0)}
        label={`左半 = [${left.join(', ') || '∅'}]；右半 = [${right.join(', ') || '∅'}]`} />
      <div className="metric-row">
        <div className="metric"><strong>{leftInv}</strong><span>左半逆序对</span></div>
        <div className="metric"><strong>{rightInv}</strong><span>右半逆序对</span></div>
        <div className="metric"><strong>{cross}</strong><span>真实跨半 X</span></div>
        <div className="metric"><strong style={{ color: '#0d9488' }}>{leftInv + rightInv + cross}</strong><span>分解合计 = {total}</span></div>
        <div className="metric"><strong style={{ color: x === cross ? '#0d9488' : '#e11d48' }}>{x}</strong><span>当前规则算出的 X</span></div>
      </div>
      <MiniTable head={['步', '比较 / 情况', '复制', '累加 mid−i+1']}
        rows={trace.map((t) => [t.step, t.test, t.side === 'L' ? '左侧' : '右侧', t.add])}
        caption={`排序后的 L = [${L.join(', ')}]，R = [${R.join(', ')}]；归并轨迹（规则 ${rule === 'le' ? '≤' : '<'}）`} />
      <Note tone={x === cross ? 'success' : 'warn'}>
        {x === cross
          ? '取左条件用 ≤：相等时左元素先被复制，永远不会被计入逆序对，结果正确。'
          : '取左条件误用 <：相等时右元素先被复制，会把“相等”也当成逆序对，导致 X 偏大。相等的值不构成逆序对，必须用 ≤。'}
      </Note>
    </Panel>
  )
}

/* ---------------- 完整归并排序 + 逆序对逐步播放 ---------------- */
interface MergeEvent {
  low: number; mid: number; high: number
  L: number[]; R: number[]; i: number; j: number
  phase: 'main' | 'tail' | 'done'
  test: string; side: 'L' | 'R' | '-'; add: number
  xSoFar: number; totalSoFar: number; merged: number[]; note: string
}

function buildMergeEvents(input: number[]): MergeEvent[] {
  const events: MergeEvent[] = []
  let totalX = 0
  const a = [...input]
  function rec(low: number, high: number): number {
    if (low >= high) return 0
    const mid = Math.floor((low + high) / 2)
    const xL = rec(low, mid)
    const xR = rec(mid + 1, high)
    const B = a.slice(low, high + 1)
    const L = B.slice(0, mid - low + 1)
    const R = B.slice(mid - low + 1)
    let i = 0, j = 0, t = low, x = 0
    const out: number[] = []
    const push = (test: string, side: 'L' | 'R' | '-', add: number, phase: 'main' | 'tail' | 'done', note: string) => {
      if (add) { x += add; totalX += add }
      events.push({
        low, mid, high, L: [...L], R: [...R], i, j, phase, test, side, add,
        xSoFar: x, totalSoFar: totalX, merged: [...out], note,
      })
    }
    while (i < L.length && j < R.length) {
      if (L[i] <= R[j]) {
        out.push(L[i]); a[t++] = L[i]
        push(`${L[i]} ≤ ${R[j]} → 取左`, 'L', 0, 'main', `复制 L[${i}]=${L[i]}，不加`)
        i++
      } else {
        const add = L.length - i
        out.push(R[j]); a[t++] = R[j]
        push(`${L[i]} > ${R[j]} → 取右`, 'R', add, 'main', `复制 R[${j}]=${R[j]}，加上 mid−i+1 = ${add}`)
        j++
      }
    }
    while (i < L.length) { out.push(L[i]); a[t++] = L[i]; push(`左侧剩余 ${L[i]}`, 'L', 0, 'tail', '尾部复制左侧，不加'); i++ }
    while (j < R.length) { out.push(R[j]); a[t++] = R[j]; push(`右侧剩余 ${R[j]}`, 'R', 0, 'tail', '尾部复制右侧，不加'); j++ }
    push('归并完成', '-', 0, 'done', `本层跨半逆序对 X = ${x}`)
    return xL + xR + x
  }
  rec(0, input.length - 1)
  if (events.length === 0) {
    events.push({ low: 0, mid: 0, high: 0, L: [input[0]], R: [], i: 0, j: 0, phase: 'done', test: '单个元素', side: '-', add: 0, xSoFar: 0, totalSoFar: 0, merged: [...input], note: '长度 ≤ 1，无逆序对' })
  }
  return events
}

function boxStyle(active: boolean, color: string) {
  return {
    minWidth: 34, textAlign: 'center' as const, padding: '6px 9px', borderRadius: 8,
    background: active ? color : '#f1f5f9', color: active ? '#fff' : '#475569',
    border: `1px solid ${active ? color : '#e2e8f0'}`,
    font: '700 12px/1.4 ui-monospace, monospace',
  }
}

function MergeCountLab() {
  const [text, setText] = useState('2,4,3,1,5')
  const arr = useMemo(() => parseNums(text), [text])
  const events = useMemo(() => buildMergeEvents(arr), [arr])
  const ctrl = useSteps(events.length, 820)
  const ev = events[Math.min(ctrl.step, events.length - 1)]

  const pseudo = [
    { text: 'function MergeCount(A, low, mid, high)', indent: 0 },
    { text: 'B[low..high] ← A[low..high]', indent: 1 },
    { text: 'i ← low; j ← mid+1; t ← low; x ← 0', indent: 1 },
    { text: 'while i ≤ mid and j ≤ high do', indent: 1 },
    { text: 'if B[i] ≤ B[j] then', indent: 2 },
    { text: 'A[t] ← B[i]; i ← i+1', indent: 3 },
    { text: 'else', indent: 2 },
    { text: 'A[t] ← B[j]; j ← j+1', indent: 3 },
    { text: 'x ← x + (mid − i + 1)', indent: 3 },
    { text: 't ← t+1', indent: 2 },
    { text: '复制剩余尾部到 A', indent: 1 },
    { text: 'return x', indent: 1 },
  ]
  const active = ev.phase === 'done' ? 11 : ev.phase === 'tail' ? 10 : ev.side === 'R' ? 8 : ev.side === 'L' ? 5 : 3

  return (
    <Panel title="归并排序边排边数" hint="逐步播放每一次比较与复制" accent="green">
      <p className="prose">两个半成品都已排好序。归并时若取右元素 B[j]，说明左半剩余的 mid−i+1 个元素全都大于它——它们正好构成以 B[j] 为右端点的全部跨半逆序对，直接把这一个数加上即可；取左或复制尾部都不加。</p>
      <Formula tex={String.raw`x_{B[j]}=\mathrm{mid}-i+1\quad(\text{从右半复制时}),\qquad X=\sum_{y\in R} x_y`} block caption="关键结论：从右半复制一个元素，就一次性加 mid − i + 1。" />
      <div className="slider-row">
        <label>A =</label>
        <Input value={text} onChange={(e) => { setText(e.target.value); ctrl.reset() }} style={{ maxWidth: 250 }} />
        <Button icon={<RotateCcw size={14} />} onClick={() => { setText('2,4,3,1,5'); ctrl.reset() }}>还原</Button>
        <Button icon={<Shuffle size={14} />} onClick={() => { setText(PRESETS[Math.floor(Math.random() * PRESETS.length)].values.join(',')); ctrl.reset() }}>随机样例</Button>
      </div>
      <div className="toggle-row" style={{ marginTop: 4 }}>
        {PRESETS.map((p) => (
          <button key={p.label} className={`toggle-btn ${text === p.values.join(',') ? 'on' : ''}`}
            onClick={() => { setText(p.values.join(',')); ctrl.reset() }}>{p.label}</button>
        ))}
      </div>
      <div className="grid-2" style={{ marginTop: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: '#8591a8', marginBottom: 6 }}>左半 L（已排序），i 指向待比较元素</div>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {ev.L.map((v, idx) => (
              <span key={idx} style={boxStyle(idx === ev.i && ev.phase === 'main', '#6366f1')}>
                {v}<small style={{ display: 'block', fontSize: 8, opacity: .8 }}>i{idx === ev.i ? '◀' : ''}</small>
              </span>
            ))}
            {ev.L.length === 0 && <span style={{ color: '#94a3b8', fontSize: 12 }}>∅</span>}
          </div>
          <div style={{ fontSize: 11, color: '#8591a8', margin: '12px 0 6px' }}>右半 R（已排序），j 指向待比较元素</div>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {ev.R.map((v, idx) => (
              <span key={idx} style={boxStyle(idx === ev.j && ev.phase === 'main', '#f59e0b')}>
                {v}<small style={{ display: 'block', fontSize: 8, opacity: .8 }}>j{idx === ev.j ? '◀' : ''}</small>
              </span>
            ))}
            {ev.R.length === 0 && <span style={{ color: '#94a3b8', fontSize: 12 }}>∅</span>}
          </div>
          <div style={{ fontSize: 11, color: '#8591a8', margin: '12px 0 6px' }}>已归并输出 A[low..t−1]</div>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {ev.merged.map((v, idx) => (
              <span key={idx} style={{ ...boxStyle(true, '#10b981'), minWidth: 30 }}>{v}</span>
            ))}
            {ev.merged.length === 0 && <span style={{ color: '#94a3b8', fontSize: 12 }}>（空）</span>}
          </div>
          <DataArray values={arr} highlight={arr.map((_, idx) => (idx >= ev.low && idx <= ev.high ? idx : -1)).filter((idx) => idx >= 0)}
            label={`当前归并区间 A[${ev.low + 1}..${ev.high + 1}]，中点 mid = ${ev.mid + 1}`} />
        </div>
        <div>
          <PseudoCode lines={pseudo} active={active} title="MergeCount · 随步骤高亮" />
          <div className="metric-row">
            <div className="metric"><strong>{ev.add}</strong><span>本次累加</span></div>
            <div className="metric"><strong>{ev.xSoFar}</strong><span>本层 X 累计</span></div>
            <div className="metric"><strong style={{ color: '#7c3aed' }}>{ev.totalSoFar}</strong><span>全局逆序对总数</span></div>
          </div>
          <div className="step-caption">
            <strong>{ev.test}</strong><br />{ev.note}
          </div>
        </div>
      </div>
      <StepControls ctrl={ctrl} total={events.length} labels={events.map((e) => `区间[${e.low + 1},${e.high + 1}] · ${e.test}`)} />
    </Panel>
  )
}

export default function MergeInv() {
  return (
    <div>
      <LectureHero
        number="N10"
        title="归并排序与逆序对"
        en="Counting Inversions with Merge Sort · Lecture 10 Notes"
        keywords={[
          '归并排序 Merge Sort', '逆序对 Inversion', '分治 Divide & Conquer',
          '跨半对 Cross Pair', '归并 Merge', '平局规则 Tie Rule',
          'Θ(n log n)', '辅助缓冲 Buffer',
        ]}
        intro="归并排序在合并两个已排序的半区时，可以顺手把跨半逆序对全部数出来：每次从右半复制一个元素，就加上左半尚未复制的元素个数。于是排序与计数同时完成，时间复杂度仍是 Θ(n log n)。" />
      <Section index="01" title="把逆序对分成三类" en="Split every inversion at the midpoint">
        <p className="lead">在归并的分治框架里，把区间从 mid 处切开。任一 p &lt; q 的对要么是左半内部的，要么是右半内部的，要么是跨半的。前两类由递归解决，跨半数 X 才是本层的新工作。</p>
        <CrossPairLab />
      </Section>
      <Section index="02" title="在归并过程中计数" en="Count cross pairs while merging">
        <MiniTable head={['过程', '伪代码', '作用']} rows={[
          ['SortCount(A, low, high)', 'if low ≥ high: return 0', '长度 ≤ 1 时无逆序对，直接返回 0'],
          ['', 'xL ← SortCount(low, mid);  xR ← SortCount(mid+1, high)', '递归求左右两半的逆序对，并把两半排好序'],
          ['', 'x ← MergeCount(low, mid, high)', '合并两半，同时数出跨半逆序对 X'],
          ['', 'return xL + xR + x', '三类相加得到整个区间的结果'],
        ]} caption="SortCount：排序与计数同时进行" />
        <MergeCountLab />
      </Section>
      <Section index="03" title="正确性与运行时间" en="Correctness & running time">
        <div className="grid-2">
          <Panel title="为什么计数是免费的" accent="amber">
            <Formula tex={String.raw`T(m)=T(\lceil m/2\rceil)+T(\lfloor m/2\rfloor)+\Theta(m)=\Theta(n\log n)`} block />
            <p className="prose">MergeCount 只比普通 Merge 多一个加法，仍是 Θ(m)；递归式与归并排序完全相同，所以计数不改变渐近复杂度。缓冲数组 B 用 Θ(n) 空间，递归栈 O(log n)。计数器要能装下 n(n−1)/2。</p>
            <Note tone="success">归纳：长度 ≤ 1 返回 0；否则由归纳假设两半结果正确且已排序；排序不改变 X；MergeCount 恰好返回 X。三者相加即为 I(A[low..high])。</Note>
          </Panel>
          <Panel title="两种方法对比" accent="violet">
            <MiniTable head={['', '增广 AVL 树', '归并排序']} rows={[
              ['时间', 'O(n log n)', 'Θ(n log n)'],
              ['额外结构', '带 size 的平衡树 + 旋转', '缓冲数组 B'],
              ['输入数组', '保持不变', '原地被排序（需要时先复制）'],
              ['输入形式', '可在线流式处理', '需要完整数组'],
              ['空间', 'O(n)', 'Θ(n) + O(log n) 栈'],
            ]} />
            <Note tone="info">两者都达到 O(n log n) 与 O(n) 空间，但归并排序更简单、常数更小；AVL 方法可在数据逐个到达时在线统计。</Note>
          </Panel>
        </div>
      </Section>
      <Section index="04" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz
            question="对 A = [2,4,3,1,5]，归并排序在计数时，根结点那一层的跨半逆序对 X 是多少？"
            options={['1', '2', '3', '4']}
            answer={2}
            explanation="根层合并 [2,3,4] 与 [1,5]：右半的 1 被复制时，左半还剩 3 个元素（2、3、4）都比它大，加 3；复制 5 时加 0。故 X=3。左层合并 [2,4] 与 [3] 时再加 1，总数 4。"
          />
          <Quiz
            question="为什么合并时取左元素必须用 B[i] ≤ B[j]，而不能写成 B[i] < B[j]？"
            options={['否则无法排序', '否则相等元素会被误计为逆序对', '否则指针会越界', '否则尾部无法复制']}
            answer={1}
            explanation="相等不属于逆序对。用 ≤ 时相等元素先取左侧，不会被计入；用 < 时右侧相等元素先被复制，会把相等对也数进去，导致结果偏大。"
          />
        </div>
      </Section>
    </div>
  )
}
