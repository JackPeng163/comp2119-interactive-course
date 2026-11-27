import { useMemo, useState } from 'react'
import { Button, Slider } from 'antd'
import { motion } from 'motion/react'
import { ListTree, RotateCcw } from 'lucide-react'
import {
  LectureHero, Section, Panel, Note, Formula, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable, DataArray,
} from '../../components/Teach'

type Frame = {
  i: number
  r: number
  current: number[]
  outputs: number[][]
  note: string
  activeLine: number
  action: 'call' | 'output' | 'prune' | 'return'
}

function binom(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  let res = 1
  for (let t = 1; t <= k; t++) res = (res * (n - k + t)) / t
  return Math.round(res)
}

function enumerateCombinations(n: number, k: number) {
  const frames: Frame[] = []
  const outputs: number[][] = []
  const current: number[] = []
  const push = (i: number, r: number, note: string, activeLine: number, action: Frame['action']) => {
    frames.push({
      i, r, current: [...current], outputs: outputs.map((o) => [...o]), note, activeLine, action,
    })
  }
  const choose = (i: number, r: number) => {
    push(i, r, `调用 CHOOSE(A, ${i}, ${r}, [${current.join(',')}])：已决定前 ${i} 位，还需选 ${r} 个。`, 0, 'call')
    if (r === 0) {
      outputs.push([...current])
      push(i, r, `r = 0 → 输出第 ${outputs.length} 个组合：{${current.join(', ')}}。`, 2, 'output')
      return
    }
    if (n - i < r) {
      push(i, r, `只剩 ${n - i} 个待定元素，不够选 ${r} 个 → 剪枝返回。`, 3, 'prune')
      return
    }
    current.push(i + 1)
    push(i, r, `选入 A[${i}]=${i + 1}，current=[${current.join(',')}]，递归到 i+1, r−1。`, 4, 'call')
    choose(i + 1, r - 1)
    current.pop()
    push(i, r, `撤销选入 → current=[${current.join(',')}]。`, 6, 'return')
    push(i, r, `不选 A[${i}]=${i + 1}，递归到 i+1, r（保持 r 不变）。`, 7, 'call')
    choose(i + 1, r)
    push(i, r, `两个分支都返回，current 恢复为 [${current.join(',')}]。`, 8, 'return')
  }
  choose(0, k)
  return { frames, outputs }
}

function PascalTriangle({ n, k, onPick }: { n: number; k: number; onPick: (row: number, col: number) => void }) {
  const rows = useMemo(() => {
    const r: number[][] = Array.from({ length: n + 1 }, (_, i) => Array(i + 1).fill(1) as number[])
    for (let i = 2; i <= n; i++) for (let j = 1; j < i; j++) r[i][j] = r[i - 1][j - 1] + r[i - 1][j]
    return r
  }, [n])
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, overflowX: 'auto', padding: '6px 0' }}>
      {rows.map((row, i) => (
        <div key={i} style={{ display: 'flex', gap: 3 }}>
          {row.map((v, j) => {
            const isTarget = i === n && j === k
            const isParent = i === n - 1 && (j === k - 1 || j === k) && n >= 1
            return (
              <button key={j} onClick={() => onPick(i, j)}
                title={`点击选择 C(${i},${j}) = ${v}`}
                style={{
                  minWidth: 38, height: 30, border: '1px solid transparent', borderRadius: 6,
                  cursor: 'pointer', fontWeight: 700, fontSize: 12,
                  background: isTarget ? '#4f46e5' : isParent ? '#fbbf24' : '#f1f5ff',
                  color: isTarget || isParent ? '#fff' : '#334155',
                  boxShadow: isTarget ? '0 2px 8px rgba(79,70,229,.35)' : 'none',
                }}>
                {v}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function CombLab() {
  const [n, setN] = useState(5)
  const [k, setK] = useState(2)
  const built = useMemo(() => enumerateCombinations(n, k), [n, k])
  const ctrl = useSteps(built.frames.length, 700)
  const frame = built.frames[Math.min(ctrl.step, built.frames.length - 1)]
  const total = binom(n, k)
  const rowN = useMemo(() => Array.from({ length: n + 1 }, (_, j) => binom(n, j)), [n])
  const lines = [
    { text: 'procedure CHOOSE(A, i, r, current)', indent: 0 },
    { text: 'if r = 0 then', indent: 1 },
    { text: 'output copy(current); return', indent: 2 },
    { text: 'if n − i < r then return   // 剪枝', indent: 1 },
    { text: 'append A[i] to current      // 选', indent: 1 },
    { text: 'CHOOSE(A, i+1, r−1, current)', indent: 1 },
    { text: 'remove last(current)         // 撤销', indent: 1 },
    { text: 'CHOOSE(A, i+1, r, current)   // 不选', indent: 1 },
    { text: 'end procedure', indent: 0 },
  ]

  const setNClamped = (v: number) => {
    setN(v)
    setK((old) => Math.min(old, v))
    ctrl.reset()
  }
  const setKClamped = (v: number) => { setK(Math.max(0, Math.min(v, n))); ctrl.reset() }

  return (
    <Panel title="组合数实验室：Pascal 三角 + 枚举" hint="拖动 n、k，或点击三角中的数字" accent="violet">
      <div className="slider-row">
        <label>元素个数 n =</label><b style={{ color: '#4f46e5', minWidth: 18 }}>{n}</b>
        <Slider min={1} max={10} value={n} onChange={setNClamped} />
      </div>
      <div className="slider-row">
        <label>选取个数 k =</label><b style={{ color: '#4f46e5', minWidth: 18 }}>{k}</b>
        <Slider min={0} max={n} value={k} onChange={setKClamped} />
      </div>
      <div className="metric-row">
        <div className="metric"><strong>{total}</strong><span>C(n,k) 组合数</span></div>
        <div className="metric"><strong>{binom(n - 1, k - 1)}</strong><span>C(n−1,k−1) 含 A[n−1]</span></div>
        <div className="metric"><strong>{binom(n - 1, k)}</strong><span>C(n−1,k) 不含 A[n−1]</span></div>
        <div className="metric"><strong>{n} / {k}</strong><span>n / k</span></div>
      </div>

      <div className="grid-2" style={{ marginTop: 14 }}>
        <div>
          <p className="prose" style={{ marginBottom: 6 }}>帕斯卡三角：紫色为目标 <Formula tex={String.raw`\binom{n}{k}`} />，金色是它的两个“父母”。</p>
          <PascalTriangle n={n} k={k} onPick={(row, col) => { setNClamped(row); setKClamped(col) }} />
          <DataArray values={rowN} highlight={[k]} label={`第 ${n} 行：C(${n},0…${n})`} />
          <Note tone="info">每个数等于左上与右上之和，正对应“选 / 不选最后一个元素”的划分。</Note>
        </div>
        <div>
          <PseudoCode lines={lines} active={frame.activeLine} title="CHOOSE(A, i, r, current) · 选 / 不选" />
          <StepControls ctrl={ctrl} total={built.frames.length} labels={built.frames.map((f) => f.note)} />
        </div>
      </div>

      <div className="step-caption" style={{ borderLeftColor: frame.action === 'output' ? '#0d9488' : '#4f46e5' }}>
        <strong>{frame.note}</strong><br />
        A = [1…{n}]　|　current = [{frame.current.join(', ')}]　|　i = {frame.i}, r = {frame.r}　|　已输出 {frame.outputs.length} / {total}
      </div>

      <div style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
          {Array.from({ length: n }, (_, idx) => {
            const inCurrent = frame.current.includes(idx + 1)
            const decided = idx < frame.i
            return (
              <span key={idx} title={inCurrent ? '已选入' : decided ? '已排除' : '待决定'} style={{
                width: 34, height: 32, display: 'grid', placeItems: 'center', borderRadius: 7,
                fontWeight: 700, fontSize: 12,
                background: inCurrent ? '#0d9488' : decided ? '#e2e8f0' : '#eef2ff',
                color: inCurrent ? '#fff' : decided ? '#94a3b8' : '#4f46e5',
                border: idx === frame.i ? '2px solid #f59e0b' : '1px solid transparent',
              }}>{idx + 1}</span>
            )
          })}
        </div>
        <div className="legend">
          <span><i style={{ background: '#0d9488' }} /> 已选入 current</span>
          <span><i style={{ background: '#e2e8f0' }} /> 已排除</span>
          <span><i style={{ background: '#eef2ff' }} /> 待决定</span>
          <span><i style={{ background: '#f59e0b' }} /> 递归焦点 i</span>
        </div>
      </div>

      <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {frame.outputs.map((o, idx) => (
          <motion.span key={idx} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            style={{ background: '#ecfdf5', color: '#0f766e', border: '1px solid #a7f3d0',
              borderRadius: 7, padding: '4px 9px', fontSize: 12, fontWeight: 700 }}>
            {`{${o.join(', ')}}`}
          </motion.span>
        ))}
        {frame.outputs.length === 0 && <span className="prose">（还没有输出，点击播放开始枚举）</span>}
      </div>

      <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
        <Button icon={<RotateCcw size={14} />} onClick={() => { setN(5); setK(2); ctrl.reset() }}>恢复 n=5, k=2</Button>
        <Button onClick={() => ctrl.setStep(Math.max(0, built.frames.length - 1))} icon={<ListTree size={14} />}>跳到完整枚举</Button>
      </div>
    </Panel>
  )
}

export default function Comb() {
  return (
    <div>
      <LectureHero number="N1a" title="组合" en="Combinations · k-combinations and the Binomial Coefficient"
        keywords={['组合 Combination', '子集 Subset', '二项式系数 Binomial Coefficient', '帕斯卡恒等式 Pascal’s Identity', '归纳 Induction', '剪枝 Pruning']}
        intro="组合只关心“选了哪些”，不关心顺序。从 n 个不同元素中选 k 个，共有 C(n,k) 种；这个数字既可以用阶乘计算，也可以在帕斯卡三角中逐层长出来。" />

      <Section index="01" title="什么是 k-组合" en="Definition and problem statement">
        <p className="lead">一个 <strong>k-组合</strong> 是 n 个不同元素中大小为 k 的子集。<Formula tex={String.raw`\{a,b\}=\{b,a\}`} />——顺序无关；空集是唯一的 0-组合。</p>
        <div className="grid-2">
          <Panel title="计数公式" hint="Counting">
            <p className="prose">先按顺序选 k 个（排列），再除以每个组合被重复计数的 k! 次：</p>
            <Formula tex={String.raw`\binom{n}{k}=\frac{n!}{k!\,(n-k)!}`} block caption="约定 0 ≤ k ≤ n；否则 C(n,k)=0。" />
            <MiniTable head={['n', 'k', 'C(n,k)', '含义']} rows={[
              ['5', '2', '10', '从 5 人中选 2 人组成小组'],
              ['4', '0', '1', '唯一的空集'],
              ['4', '4', '1', '全选'],
              ['4', '5', '0', '不可能'],
            ]} />
          </Panel>
          <Panel title="枚举问题" hint="Generation problem" accent="amber">
            <p className="prose">给定数组 A[0…n−1]（元素互异）与 0 ≤ k ≤ n，把每个 k-组合<strong>恰好输出一次</strong>，用下标递增的列表表示。</p>
            <Formula tex={String.raw`\binom{n}{k}=\binom{n-1}{k-1}+\binom{n-1}{k}`} block caption="最后那个元素：要么选（左边），要么不选（右边）。两类互斥且穷尽。" />
            <Note tone="success">这个递推就是递归算法与帕斯卡三角的共同来源：C(n,k) 个输出 = 含末元素的 C(n−1,k−1) + 不含末元素的 C(n−1,k)。</Note>
          </Panel>
        </div>
      </Section>

      <Section index="02" title="交互：拖动 n、k 看数字与枚举" en="Pascal triangle and include/exclude enumeration">
        <CombLab />
      </Section>

      <Section index="03" title="正确性：一个更强的归纳" en="Correctness by strong induction">
        <p className="lead">直接证明“初始调用正确”并不容易。把命题加强到<strong>任意后缀、任意当前列表、任意剩余需求 r</strong>，归纳反而更简单。</p>
        <Panel title="归纳命题 P(m)" hint="m = n − i 个待定元素">
          <p className="prose">调用 CHOOSE(A, i, r, C) 时，current 的内容固定为 C（其中元素取自 A[0…i−1]）。命题：该调用会选出 A[i…n−1] 中所有大小为 r 的子集，把 C 接在其后各输出一次，且仅输出这些；调用结束恢复 current = C，A 不变。</p>
          <MiniTable head={['情形', '处理', '为什么正确']} rows={[
            ['m = 0, r = 0', '输出 C 一次', '唯一合法选择'],
            ['m = 0, r > 0', '直接返回', '无元素可选'],
            ['r > m', '剪枝返回', '剩余不够'],
            ['1 ≤ r ≤ m', '递归：选 A[i] 需 r−1；不选需 r', '两类互斥且穷尽，归纳假设分别保证'],
          ]} />
          <Note tone="info">“恢复 current”也是命题的一部分：正因选入分支返回后 current 回到 C，才能安全地走不选分支。输出的必须是 current 的<strong>拷贝</strong>，否则之后修改会污染已输出结果。</Note>
        </Panel>
      </Section>

      <Section index="04" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz question="从 5 个不同元素中选出 2 个（不计顺序），共有多少种组合？"
            options={['5', '10', '20', '120']} answer={1}
            explanation="C(5,2)=5!/(2!·3!)=10；若计顺序则是 P(5,2)=20。" />
          <Quiz question="算法中的剪枝条件 n − i < r 表达的是："
            options={[
              '剩余元素不足，无法凑够 r 个，直接返回',
              '已经选够了 r 个，立刻输出',
              '数组 A 中有重复元素，需要跳过',
              'current 必须按字典序排列',
            ]} answer={0}
            explanation="待定元素只有 n−i 个，若小于 r 就不可能选满，递归树在此剪枝；它不改变已输出结果。" />
        </div>
      </Section>
    </div>
  )
}
