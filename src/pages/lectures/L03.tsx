import { useMemo, useState } from 'react'
import { InputNumber } from 'antd'
import { motion, AnimatePresence } from 'motion/react'
import {
  LectureHero, Section, Panel, Formula, Note, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable,
} from '../../components/Teach'

function CanvasLab() {
  const [N, setN] = useState(5)
  const [rep, setRep] = useState<'dense' | 'sparse'>('dense')
  const [on, setOn] = useState<Set<number>>(() => new Set([6, 12, 18]))
  const [query, setQuery] = useState('点击任意格子：执行 Plot(i,j) 点亮或熄灭，并观察两种表示的操作代价。')
  const m = on.size
  const toggle = (idx: number) => {
    const wasOn = on.has(idx)
    setOn((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
    const r = Math.floor(idx / N), c = idx % N
    setQuery(`(${r}, ${c}) 原为 ${wasOn ? 'on，执行清除' : 'off，执行 Plot 点亮'}：密集矩阵 O(1) 直接写；稀疏链表需扫描至多 ${m} 个节点。`)
  }
  const scenario = (s: 'A' | 'B') => {
    if (s === 'A') {
      const next = new Set<number>(); for (let k = 0; k < N * N; k++) if (Math.random() < 0.6) next.add(k)
      setOn(next); setRep('dense')
      setQuery('场景 A：随机 State 查询频繁、内存充足 → 密集矩阵以空间换时间。')
    } else {
      setOn(new Set([Math.floor(N / 2) * N + 1, (N - 1) * N + (N - 1)])); setRep('sparse')
      setQuery('场景 B：只有零星像素点亮、内存紧张 → 稀疏链表按点亮像素数付费。')
    }
  }
  return (
    <Panel title="画布 ADT：同一接口，两种表示" hint="点击格子 · 切换表示 · 切换场景" accent="violet">
      <div className="toggle-row">
        <button className={`toggle-btn ${rep === 'dense' ? 'on' : ''}`} onClick={() => setRep('dense')}>密集矩阵 Dense matrix</button>
        <button className={`toggle-btn ${rep === 'sparse' ? 'on' : ''}`} onClick={() => setRep('sparse')}>稀疏链表 Sparse list</button>
        <button className={`toggle-btn ${N === 5 ? 'on' : ''}`} onClick={() => { setN(5); setOn(new Set([6, 12, 18])) }}>N=5</button>
        <button className={`toggle-btn ${N === 7 ? 'on' : ''}`} onClick={() => { setN(7); setOn(new Set([12, 30, 48])) }}>N=7</button>
      </div>
      <div className="grid-2" style={{ marginTop: 14 }}>
        <div>
          <div style={{ fontSize: 12, color: '#52607a', marginBottom: 8 }}>
            {rep === 'dense' ? '每个 (row, col) 都占一个格子（含未点亮的 0）' : '只为值为 1 的像素建一个节点（head → … → NULL）'}
          </div>
          {rep === 'dense' ? (
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${N}, 34px)`, gap: 4 }}>
              {Array.from({ length: N * N }, (_, idx) => (
                <motion.button key={idx} onClick={() => toggle(idx)}
                  animate={{ scale: on.has(idx) ? 1.06 : 1 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                  style={{
                    width: 34, height: 34, borderRadius: 8, cursor: 'pointer', fontSize: 10, fontWeight: 700,
                    border: '1px solid #dde3f0', background: on.has(idx) ? '#4f46e5' : '#f7f9ff',
                    color: on.has(idx) ? '#fff' : '#8591a8',
                  }}>
                  {on.has(idx) ? '1' : '0'}
                </motion.button>
              ))}
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', minHeight: 200, alignContent: 'flex-start' }}>
              <span style={{ fontSize: 11, color: '#8591a8', fontWeight: 700 }}>head</span>
              <AnimatePresence>
                {[...on].sort((a, b) => a - b).map((idx) => (
                  <motion.span key={idx} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                    style={{ padding: '6px 8px', borderRadius: 8, background: '#eef2ff', border: '1px solid #c7d2fe', fontSize: 11, fontFamily: 'ui-monospace, monospace' }}>
                    ({Math.floor(idx / N)}, {idx % N})
                  </motion.span>
                ))}
              </AnimatePresence>
              {m === 0 && <span style={{ fontSize: 12, color: '#8591a8' }}>（空链表）</span>}
              <span style={{ fontSize: 11, color: '#8591a8', fontWeight: 700 }}>NULL</span>
            </div>
          )}
          <div className="metric-row">
            <div className="metric"><strong>{N * N}</strong><span>密集空间 N² 格</span></div>
            <div className="metric"><strong>{m}</strong><span>稀疏空间 m 节点</span></div>
            <div className="metric"><strong>{((m / (N * N)) * 100).toFixed(1)}%</strong><span>点亮比例 m/N²</span></div>
          </div>
        </div>
        <div>
          <MiniTable head={['操作 Operation', '密集矩阵', '稀疏链表']} rows={[
            ['State(i,j)', 'O(1)', 'O(m) 最坏'],
            ['Plot(i,j)', 'O(1)', 'O(m)：必须扫全链查重'],
            ['Clear', `O(N²)=${N * N}`, `O(m)=${m}`],
            ['空间 S(n)', `O(N²)`, `O(m)`],
          ]} />
          <Formula tex={String.raw`S_{\text{dense}}=N^2,\qquad S_{\text{sparse}}=m=|\{(i,j):a_{ij}=1\}|,\qquad m\le N^2`} block
            caption="表示不变式（Representation invariant）：矩阵 M[i,j]=1 当且仅当像素亮；链表恰好存每个亮点一次。" />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <button className="toggle-btn" onClick={() => setOn(new Set())}>Clear 全部熄灭</button>
            <button className="toggle-btn" onClick={() => scenario('A')}>场景 A：随机查询多</button>
            <button className="toggle-btn" onClick={() => scenario('B')}>场景 B：稀疏省内存</button>
          </div>
          <div className="step-caption">{query}</div>
        </div>
      </div>
      <Note tone="info">设计规则：先识别<strong>高频操作（Frequent operations）</strong>再选结构。相同的 3 个操作，在不同工作负载（Workload）下胜负可能相反。</Note>
    </Panel>
  )
}

type Op = 'insert' | 'delete' | 'search'
type ListStep = { values: (number | null)[]; focus: number; desc: string; line: number }

function arrayLines(op: Op) {
  if (op === 'insert') return [
    { text: 'procedure insert(i, x)', indent: 0 },
    { text: 'if n = C then overflow          // 检查容量', indent: 1 },
    { text: 'for j ← n−1 downto i do', indent: 1 },
    { text: 'A[j+1] ← A[j]              // 右移', indent: 2 },
    { text: 'A[i] ← x;  n ← n+1', indent: 1 },
  ]
  if (op === 'delete') return [
    { text: 'procedure delete(i)', indent: 0 },
    { text: 'for j ← i to n−2 do', indent: 1 },
    { text: 'A[j] ← A[j+1]              // 左移', indent: 2 },
    { text: 'n ← n−1;  A[n] ← null', indent: 1 },
  ]
  return [
    { text: 'procedure search(A, n, k)', indent: 0 },
    { text: 'for i ← 0 to n−1 do', indent: 1 },
    { text: 'if A[i] = k then return i', indent: 2 },
    { text: 'return not found', indent: 1 },
  ]
}

function linkedLines(op: Op) {
  if (op === 'insert') return [
    { text: 'p ← 从 head 出发走到前驱（O(n)）', indent: 0 },
    { text: 'x.next ← p.next   // 先保存后缀', indent: 1 },
    { text: 'p.next ← x        // 再接入新节点', indent: 1 },
  ]
  if (op === 'delete') return [
    { text: 'p ← 从 head 出发走到前驱（O(n)）', indent: 0 },
    { text: 'victim ← p.next', indent: 1 },
    { text: 'p.next ← victim.next; free(victim)', indent: 1 },
  ]
  return [
    { text: 'p ← head', indent: 0 },
    { text: 'while p ≠ null and p.value ≠ k do', indent: 1 },
    { text: 'p ← p.next', indent: 2 },
    { text: 'return p', indent: 1 },
  ]
}

function genSteps(mode: 'array' | 'linked', op: Op, base: number[], rawI: number, x: number) {
  const out: ListStep[] = []
  const n = base.length
  const i = Math.max(0, Math.min(rawI, op === 'insert' ? n : Math.max(0, n - 1)))
  if (mode === 'array') {
    const C = 8
    const a: (number | null)[] = [...base, ...Array(Math.max(0, C - n)).fill(null)]
    if (op === 'insert') {
      out.push({ values: [...a], focus: i, line: 0, desc: `insert(${i}, ${x})：检查 n=${n} < C=${C}` })
      for (let j = n - 1; j >= i; j--) {
        a[j + 1] = a[j]
        out.push({ values: [...a], focus: j, line: 3, desc: `右移 A[${j + 1}] ← A[${j}]（还需移动 ${j - i + 1} 个）` })
      }
      a[i] = x
      out.push({ values: [...a], focus: i, line: 4, desc: `写入 A[${i}] ← ${x}，长度 n ← ${n + 1}` })
    } else if (op === 'delete') {
      out.push({ values: [...a], focus: i, line: 0, desc: `delete(${i})：删除 A[${i}]=${a[i]}` })
      for (let j = i; j < n - 1; j++) {
        a[j] = a[j + 1]
        out.push({ values: [...a], focus: j, line: 2, desc: `左移 A[${j}] ← A[${j + 1}]（还需移动 ${n - 1 - j} 个）` })
      }
      a[n - 1] = null
      out.push({ values: [...a], focus: n - 1, line: 3, desc: `n ← ${n - 1}，末位槽置空` })
    } else {
      let found = false
      for (let j = 0; j < n; j++) {
        found = a[j] === x
        out.push({ values: [...a], focus: j, line: 2, desc: `比较 A[${j}]=${a[j]} 与 k=${x}${found ? ' → 命中！' : ' → 不同'}` })
        if (found) break
      }
      out.push({ values: [...a], focus: n - 1, line: 3, desc: found ? '返回下标，提前结束' : '扫完仍无匹配 → not found，O(n)' })
    }
    return { steps: out, lines: arrayLines(op) }
  }

  const a = [...base]
  if (op === 'insert') {
    out.push({ values: [...a], focus: 0, line: 0, desc: 'p ← head，准备走到插入点前驱' })
    for (let k = 0; k < Math.max(0, i - 1); k++) out.push({ values: [...a], focus: k + 1, line: 0, desc: `p ← p.next（第 ${k + 1} 跳）` })
    out.push({ values: [...a], focus: Math.max(0, i - 1), line: 1, desc: 'x.next ← p.next：先保存后缀 q（顺序至关重要）' })
    a.splice(i, 0, x)
    out.push({ values: [...a], focus: i, line: 2, desc: `p.next ← x：新节点 ${x} 接入，局部改指针 O(1)` })
  } else if (op === 'delete') {
    out.push({ values: [...a], focus: 0, line: 0, desc: 'p ← head，寻找待删节点的前驱' })
    for (let k = 0; k < Math.max(0, i - 1); k++) out.push({ values: [...a], focus: k + 1, line: 0, desc: `p ← p.next（第 ${k + 1} 跳）` })
    out.push({ values: [...a], focus: Math.max(0, i - 1), line: 1, desc: `victim ← p.next（值为 ${a[i]}）` })
    a.splice(i, 1)
    out.push({ values: [...a], focus: Math.max(0, i - 1), line: 2, desc: 'p.next ← victim.next; free(victim)：绕过并释放' })
  } else {
    out.push({ values: [...a], focus: 0, line: 0, desc: 'p ← head' })
    for (let j = 0; j < n; j++) {
      out.push({ values: [...a], focus: j, line: 1, desc: `检查 p.value=${a[j]} 与 k=${x}` })
      if (a[j] === x) break
      out.push({ values: [...a], focus: Math.min(j + 1, n - 1), line: 2, desc: 'p ← p.next，一跳一跳走（无随机访问）' })
    }
    out.push({ values: [...a], focus: n - 1, line: 3, desc: '返回 p（可能为空）：最坏 O(n)' })
  }
  return { steps: out, lines: linkedLines(op) }
}

function ListLab() {
  const [mode, setMode] = useState<'array' | 'linked'>('array')
  const [op, setOp] = useState<Op>('insert')
  const [base, setBase] = useState<number[]>([7, 3, 9, 5])
  const [idx, setIdx] = useState(2)
  const [val, setVal] = useState(6)
  const { steps, lines } = useMemo(() => genSteps(mode, op, base, idx, val), [mode, op, base, idx, val])
  const ctrl = useSteps(steps.length, 820)
  const cur = steps[Math.min(ctrl.step, steps.length - 1)]
  const clear = () => ctrl.reset()
  const apply = () => {
    const final = steps[steps.length - 1].values.filter((v): v is number => v !== null)
    setBase(final.length ? final : [0]); ctrl.reset()
  }
  const shifts = op === 'insert' ? Math.max(0, base.length - Math.min(idx, base.length))
    : op === 'delete' ? Math.max(0, base.length - idx - 1) : base.length

  return (
    <Panel title="List ADT：数组表示 vs 链表表示" hint="选操作 → 调参数 → 播放" accent="green">
      <div className="toggle-row">
        <button className={`toggle-btn ${mode === 'array' ? 'on' : ''}`} onClick={() => { setMode('array'); clear() }}>数组 Array（连续）</button>
        <button className={`toggle-btn ${mode === 'linked' ? 'on' : ''}`} onClick={() => { setMode('linked'); clear() }}>链表 Linked list（分散）</button>
        {(['insert', 'delete', 'search'] as Op[]).map((o) => (
          <button key={o} className={`toggle-btn ${op === o ? 'on' : ''}`} onClick={() => { setOp(o); clear() }}>
            {o === 'insert' ? '插入 insert' : o === 'delete' ? '删除 delete' : '查找 search'}
          </button>
        ))}
      </div>
      <div className="slider-row">
        <label>参数 i =</label>
        <InputNumber min={0} max={op === 'insert' ? base.length : Math.max(0, base.length - 1)} value={Math.min(idx, op === 'insert' ? base.length : Math.max(0, base.length - 1))}
          onChange={(v) => { setIdx(v ?? 0); clear() }} />
        <label>{op === 'delete' ? '（被删下标）' : 'k / x ='}</label>
        <InputNumber min={0} max={99} value={val} onChange={(v) => { setVal(v ?? 0); clear() }} />
        <button className="toggle-btn" onClick={apply}>应用最终结果</button>
        <button className="toggle-btn" onClick={() => { setBase([7, 3, 9, 5]); clear() }}>复位数据</button>
      </div>
      <div className="grid-2">
        <div>
          <PseudoCode lines={lines} active={cur.line} title={mode === 'array' ? `数组 ${op} · 高亮当前行` : `链表 ${op} · 高亮当前行`} />
          <StepControls ctrl={ctrl} total={steps.length} labels={steps.map((s) => s.desc)} />
          <div className="step-caption"><strong>{cur.desc}</strong></div>
          <Formula tex={mode === 'array'
            ? String.raw`\text{shift}=n-i,\qquad T_{\text{insert}}=O(n-i+1),\ T_{\text{delete}}=O(n-i)`
            : String.raw`\text{insertAfter}:\ O(1)\ \text{局部};\quad \text{找到前驱需}\ O(n)`} block
            caption={mode === 'array' ? '数组：get(i) 由 base+i×size 直接定位为 O(1)，但插入删除要搬移元素。'
              : '链表：先保存后缀、再改前驱指针；顺序颠倒会让新节点指向自己、整条后缀丢失。'} />
        </div>
        <div>
          <div style={{ fontSize: 12, color: '#52607a', marginBottom: 10 }}>
            {mode === 'array' ? `连续存储：容量 C=8，当前 n=${cur.values.filter((v) => v !== null).length}，下标可直接寻址` : '逻辑链：head → … → NULL，内存地址不必连续'}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', minHeight: 120 }}>
            {mode === 'array' && <span style={{ fontSize: 11, color: '#8591a8' }}>A[0..C−1]</span>}
            {cur.values.map((v, j) => (
              <motion.div key={`${mode}-${j}`} layout animate={{ scale: cur.focus === j ? 1.12 : 1, y: cur.focus === j ? -4 : 0 }}
                style={{
                  width: 42, height: 48, borderRadius: 9, display: 'grid', placeItems: 'center',
                  border: `2px solid ${cur.focus === j ? '#f59e0b' : '#c7d2fe'}`,
                  background: v === null ? '#f7f9ff' : cur.focus === j ? '#fffbeb' : '#eef2ff',
                  fontWeight: 700, color: v === null ? '#cbd5e1' : '#312e81', fontFamily: 'ui-monospace, monospace',
                }}>
                <span>{v === null ? '·' : v}<small style={{ display: 'block', fontSize: 9, color: '#8591a8' }}>{mode === 'array' ? `[${j}]` : 'next→'}</small></span>
              </motion.div>
            ))}
            {mode === 'linked' && <span style={{ fontSize: 11, color: '#8591a8' }}>NULL</span>}
          </div>
          <div className="legend">
            <span><i style={{ background: '#f59e0b' }} />当前访问的节点 / 槽位</span>
            <span><i style={{ background: '#eef2ff' }} />正常节点</span>
            {mode === 'array' && <span><i style={{ background: '#f7f9ff' }} />未用容量</span>}
          </div>
          <div className="metric-row">
            <div className="metric"><strong>{mode === 'array' ? shifts : Math.max(0, idx - 1)}</strong><span>{mode === 'array' ? '本次移动元素数' : '走到前驱的跳数'}</span></div>
            <div className="metric"><strong>{mode === 'array' ? 'O(1)' : 'O(n)'}</strong><span>{mode === 'array' ? 'get(i) 随机访问' : 'get(i) 顺序访问'}</span></div>
            <div className="metric"><strong>{mode === 'array' ? 'O(n)' : 'O(n)'}</strong><span>未排序 search(k)</span></div>
          </div>
          <Note tone={mode === 'array' ? 'info' : 'warn'}>
            {mode === 'array' ? '数组优势是按索引常数时间访问；代价是插入删除的平均搬移。尾部插入/删除在容量允许时可做到 O(1)。'
              : '链表已知前驱 p 时，insertAfter / deleteAfter 都只需 O(1)；但单链表删除给定节点 q 必须从头找前驱，O(n) + O(1)。双向链表用 prev 指针可 O(1) 删除已知节点。'}
          </Note>
        </div>
      </div>
    </Panel>
  )
}

function StackQueueLab() {
  const [kind, setKind] = useState<'stack' | 'queue' | 'deque'>('stack')
  const [items, setItems] = useState<number[]>([3, 7])
  const [next, setNext] = useState(9)
  const [out, setOut] = useState<number[]>([])
  const push = (end: 'left' | 'right') => {
    setItems((s) => end === 'left' ? [next, ...s] : [...s, next])
    setNext((v) => v + 2)
  }
  const pop = (end: 'left' | 'right') => {
    if (!items.length) return
    const v = end === 'left' ? items[0] : items[items.length - 1]
    setItems((s) => end === 'left' ? s.slice(1) : s.slice(0, -1))
    setOut((o) => [v, ...o])
  }
  return (
    <Panel title="栈、队列与双端队列：只允许不同的端" hint="切换 ADT 并操作两端" accent="amber">
      <div className="toggle-row">
        <button className={`toggle-btn ${kind === 'stack' ? 'on' : ''}`} onClick={() => { setKind('stack'); setItems([3, 7]); setOut([]) }}>栈 Stack（LIFO）</button>
        <button className={`toggle-btn ${kind === 'queue' ? 'on' : ''}`} onClick={() => { setKind('queue'); setItems([3, 7]); setOut([]) }}>队列 Queue（FIFO）</button>
        <button className={`toggle-btn ${kind === 'deque' ? 'on' : ''}`} onClick={() => { setKind('deque'); setItems([3, 7]); setOut([]) }}>双端 Deque</button>
      </div>
      <div className="slider-row">
        <button className="toggle-btn" onClick={() => push('right')}>+ 右端加入 {next}</button>
        {kind !== 'stack' && <button className="toggle-btn" onClick={() => push('left')}>+ 左端加入 {next}</button>}
        <button className="toggle-btn" onClick={() => pop('right')}>− 右端取出</button>
        {kind !== 'stack' && <button className="toggle-btn" onClick={() => pop('left')}>− 左端取出</button>}
        <button className="toggle-btn" onClick={() => { setItems([3, 7]); setNext(9); setOut([]) }}>复位</button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minHeight: 88, padding: '12px 4px' }}>
        <span style={{ fontSize: 11, color: '#8591a8' }}>left / {kind === 'stack' ? 'bottom' : 'front'}</span>
        <AnimatePresence>
          {items.map((v, i) => (
            <motion.div key={v} layout initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }}
              style={{ width: 46, height: 46, borderRadius: 10, display: 'grid', placeItems: 'center', fontWeight: 800,
                background: (kind === 'queue' && i === 0) || (kind === 'deque' && i === 0) ? '#0d9488'
                  : (kind !== 'queue' && i === items.length - 1) ? '#f59e0b' : '#eef2ff',
                color: (i === 0 && kind !== 'stack') || i === items.length - 1 ? '#fff' : '#312e81', border: '1px solid #c7d2fe' }}>
              {v}
            </motion.div>
          ))}
        </AnimatePresence>
        <span style={{ fontSize: 11, color: '#8591a8' }}>{kind === 'stack' ? 'top / right' : 'back / right'}</span>
        {items.length === 0 && <span style={{ fontSize: 12, color: '#8591a8' }}>（空：underflow）</span>}
      </div>
      <PseudoCode title={kind === 'stack' ? '栈：只在一端 push / pop' : kind === 'queue' ? '队列：两端各司其职' : '双端队列：两端都可进出'} lines={
        kind === 'stack' ? [
          { text: 'push(x): A[size] ← x;  size ← size+1', indent: 0, note: 'O(1)' },
          { text: 'pop():   size ← size−1; return A[size]', indent: 0, note: 'O(1)' },
          { text: 'top():   return A[size−1]', indent: 0, note: 'O(1) · LIFO' },
        ] : kind === 'queue' ? [
          { text: 'enqueue(x): A[tail] ← x;  tail ← tail+1', indent: 0, note: 'O(1)' },
          { text: 'dequeue():  x ← A[head]; head ← head+1', indent: 0, note: 'O(1)' },
          { text: 'tail = (head + size) mod C  // 循环数组', indent: 0, note: '避免假溢出' },
        ] : [
          { text: 'pushFront / popFront : 操作左端', indent: 0, note: 'O(1)' },
          { text: 'pushBack  / popBack  : 操作右端', indent: 0, note: 'O(1)' },
          { text: '双向链表或循环数组可全 O(1)', indent: 0 },
        ]
      } />
      <div className="step-caption">取出顺序（最近在前）：<strong>{out.length ? out.join(' → ') : '尚未取出'}</strong>
        <br />{kind === 'stack' ? '后进先出 LIFO：push 3,7,9 ⇒ pop 得 9,7,3。'
          : kind === 'queue' ? '先进先出 FIFO：enqueue 3,7,9 ⇒ dequeue 得 3,7,9。'
            : '双端 Deque：单链表 popBack 需 O(n)（无 prev），双向链表 / 循环数组均为 O(1)。'}
      </div>
      <Note tone="info">循环队列用 head 与 size 约定：tail=(head+size) mod C，入队出队都只改指针、O(1)；满/空只由 size 与 C 判断，避免“假溢出”。</Note>
    </Panel>
  )
}

export default function L03() {
  return (
    <div>
      <LectureHero number="03" title="抽象数据类型与数据结构" en="Abstract Data Types & Data Structures"
        keywords={['抽象数据类型 ADT', '表示 Representation', '不变式 Invariant', '数组 Array', '链表 Linked List', '栈 Stack', '队列 Queue', '工作负载 Workload']}
        intro="程序 = 数据结构 + 算法。ADT 只规定客户可见的接口（Interface）与保证，隐藏具体表示；同一组操作换一种表示，时间 T(n) 与空间 S(n) 可能完全不同——表示决定代价（Representation determines cost）。" />

      <Section index="01" title="接口相同，代价不同：画布 ADT" en="Canvas ADT: dense vs sparse">
        <p className="lead">画布（Canvas）支持 Clear、State(i,j)、Plot(i,j) 三个操作。密集矩阵为每个像素留一格，<strong>查询快但空间 O(N²)</strong>；稀疏链表只为点亮的像素建节点，<strong>省空间但查询要扫描 O(m)</strong>。</p>
        <CanvasLab />
      </Section>

      <Section index="02" title="List ADT：连续 vs 链接" en="Array vs linked representation">
        <p className="lead">列表 L=⟨a₀,…,aₙ₋₁⟩ 支持 get、search、insert、delete。数组靠地址公式实现 O(1) 随机访问，插入删除却要搬移；链表靠局部改指针实现 O(1) 插入删除，却丧失随机访问。</p>
        <ListLab />
        <MiniTable head={['操作 / 性质', '数组 Array', '链表 Linked list']} rows={[
          ['get(i)', 'O(1)：base + i×size', 'O(n)：沿 next 走 i 跳'],
          ['search(k) 未排序', 'O(n) 顺序扫描', 'O(n) 顺序扫描'],
          ['insert(i,x) / delete(i)', '最坏 O(n) 搬移', '已知前驱时 O(1)'],
          ['空间', 'O(C) 固定容量', 'O(n) 逐节点分配'],
        ]} />
      </Section>

      <Section index="03" title="栈、队列与双端队列" en="Stack, queue & deque">
        <p className="lead">三者都是“同一序列，开放的端不同”：栈只用一端（LIFO），队列两端分工（FIFO），双端队列两端都能进出。基于数组或链表，正确实现下每项操作都是 O(1)。</p>
        <StackQueueLab />
      </Section>

      <Section index="04" title="图的表示与遍历的代价" en="Graph representations & BFS/DFS cost">
        <MiniTable head={['操作 / 性质', '邻接矩阵 Matrix', '邻接链表 Adjacency list']} rows={[
          ['空间', 'O(|V|²)', 'O(|V| + |E|)'],
          ['边测试 (u,v)', 'O(1)', 'O(deg(u))（未排序）'],
          ['邻居扫描 u', 'O(|V|) 扫整行', 'O(deg(u))'],
          ['BFS 总时间', 'O(|V|²)', 'O(|V| + |E|)'],
        ]} caption="稠密图 + 频繁边测试 → 矩阵；稀疏图 + 邻居扫描 → 链表。" />
        <Note tone="info">BFS 用<strong>队列不变式</strong>保证层数不乱：队列任一时刻最多含相邻两层，故顶点首次被发现时跳数最短。DFS 用栈（或调用栈）保证沿一条路走到底再回溯；两者在邻接表上都是 O(|V|+|E|)，在矩阵上都是 O(|V|²)。</Note>
        <div className="grid-2" style={{ marginTop: 14 }}>
          <Quiz question="稀疏画布（只有少量像素点亮）且内存紧张，通常选择哪种表示？"
            options={['密集矩阵，因为 State 是 O(1)', '稀疏链表，空间只与点亮像素数 m 成正比', '两者完全等价', '必须同时用两种表示']}
            answer={1} explanation="稀疏表示空间 O(m)，m 远小于 N²；代价是 State / Plot 需要扫描链表 O(m)。" />
          <Quiz question="在单链表中已知指向某内部节点 q 的指针，删除 q 的正确做法是？"
            options={['直接修改 q.next 跳过自己', '从头扫描找到 q 的前驱再改其 next', '把 q.value 清空即可', '无法删除']}
            answer={1} explanation="单链表只能向后走，必须找到前驱 p 并令 p.next ← q.next；该查找 O(n)，拼接 O(1)。" />
        </div>
      </Section>
    </div>
  )
}
