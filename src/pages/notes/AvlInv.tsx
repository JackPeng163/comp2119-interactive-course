import { useMemo, useState } from 'react'
import { Button, Input } from 'antd'
import { RotateCcw, Shuffle } from 'lucide-react'
import {
  LectureHero, Section, Panel, Note, Formula, Quiz,
  StepControls, useSteps, PseudoCode, DataArray, MiniTable,
} from '../../components/Teach'

const PRESETS: { label: string; values: number[] }[] = [
  { label: '讲义例 [2,4,3,1,5]', values: [2, 4, 3, 1, 5] },
  { label: '完全逆序', values: [5, 4, 3, 2, 1] },
  { label: '已经有序', values: [1, 2, 3, 4, 5] },
  { label: '含重复值', values: [3, 1, 2, 1, 4] },
]

function parseNums(s: string): number[] {
  const out = s.split(/[,\s，、]+/).map((x) => Number(x.trim())).filter((x) => Number.isFinite(x)).slice(0, 12)
  return out.length ? out : [0]
}

/* ---------------- 逆序对扫描实验 ---------------- */
function InversionLab() {
  const [text, setText] = useState('2,4,3,1,5')
  const arr = useMemo(() => parseNums(text), [text])
  const n = arr.length
  const ctrl = useSteps(n + 1, 900)
  // 第 k 步（k>=1）表示已经处理完 A[k]，当前右端点为下标 k-1
  const k = Math.min(ctrl.step, n)
  const cs = useMemo(() => arr.map((v, i) => arr.slice(0, i).filter((x) => x > v).length), [arr])
  const total = cs.slice(0, k).reduce((a, b) => a + b, 0)
  const larger = k > 0 ? arr.map((v, j) => (j < k - 1 && v > arr[k - 1] ? j : -1)).filter((j) => j >= 0) : []
  const done = arr.map((_, j) => j).slice(0, k)
  const pseudo = [
    { text: 'function CountInversions(A[1..n])', indent: 0 },
    { text: 'T ← 空 AVL 树;  I ← 0', indent: 1 },
    { text: 'for i ← 1 to n do', indent: 1 },
    { text: 'v ← AVLInsert(T, (A[i], i))', indent: 2 },
    { text: 'I ← I + CountGreater(v)', indent: 2 },
    { text: 'return I', indent: 1 },
  ]

  return (
    <Panel title="逆序对扫描器" hint="编辑数组并逐步播放" accent="blue">
      <p className="prose">逆序对是有序对 <strong>(j, i)</strong>，满足 <strong>j &lt; i</strong> 且 <strong>A[j] &gt; A[i]</strong>；相等不算逆序对。把每对逆序对记在它的右端点 i 上，就得到 <strong>c<sub>i</sub></strong>，总和即逆序对数。</p>
      <Formula tex={String.raw`I(A)=\sum_{i=1}^{n} c_i,\qquad c_i=\bigl|\{\,j<i : A[j]>A[i]\,\}\bigr|`} block caption="每个逆序对恰好被它的右端点统计一次。" />
      <div className="slider-row">
        <label>A =</label>
        <Input value={text} onChange={(e) => { setText(e.target.value); ctrl.reset() }} style={{ maxWidth: 260 }} placeholder="逗号分隔的整数" />
        <Button icon={<RotateCcw size={14} />} onClick={() => { setText('2,4,3,1,5'); ctrl.reset() }}>还原</Button>
        <Button icon={<Shuffle size={14} />} onClick={() => { setText(PRESETS[Math.floor(Math.random() * PRESETS.length)].values.join(',')); ctrl.reset() }}>随机样例</Button>
      </div>
      <div className="toggle-row" style={{ marginTop: 4 }}>
        {PRESETS.map((p) => (
          <button key={p.label} className={`toggle-btn ${text === p.values.join(',') ? 'on' : ''}`}
            onClick={() => { setText(p.values.join(',')); ctrl.reset() }}>{p.label}</button>
        ))}
      </div>
      <DataArray
        values={arr}
        highlight={larger}
        sorted={done}
        label={k === 0 ? '尚未扫描（按播放开始）' : `扫描到第 ${k} 个元素：A[${k}] = ${arr[k - 1]}；橙色为严格更大的先前元素`}
      />
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 10 }}>
        {arr.map((_, i) => (
          <div key={i} style={{
            minWidth: 36, textAlign: 'center', padding: '5px 8px', borderRadius: 8,
            background: i === k - 1 ? '#fef3c7' : i < k ? '#ecfdf5' : '#f1f5f9',
            border: `1px solid ${i === k - 1 ? '#f59e0b' : i < k ? '#a7f3d0' : '#e2e8f0'}`,
            font: '700 12px/1.4 ui-monospace, monospace', color: '#334155',
          }}>
            <span style={{ display: 'block', fontSize: 10, color: '#8591a8' }}>c<sub>{i + 1}</sub></span>
            {i < k ? cs[i] : '·'}
          </div>
        ))}
      </div>
      <div className="metric-row">
        <div className="metric"><strong>{k === 0 ? '—' : arr[k - 1]}</strong><span>当前 A[i]</span></div>
        <div className="metric"><strong>{k === 0 ? '—' : cs[k - 1]}</strong><span>新贡献 c<sub>i</sub></span></div>
        <div className="metric"><strong>{total}</strong><span>累计逆序对 I</span></div>
        <div className="metric"><strong>{(n * (n - 1)) / 2}</strong><span>理论最大值 n(n−1)/2</span></div>
      </div>
      <div className="grid-2" style={{ marginTop: 12 }}>
        <PseudoCode lines={pseudo} active={k === 0 ? 1 : 4} title="CountInversions(A) · 随步骤高亮" />
        <div>
          <MiniTable head={['位置 i', 'A[i]', 'c_i', '累计 I']}
            rows={arr.slice(0, k).map((v, i) => [i + 1, v, cs[i], cs.slice(0, i + 1).reduce((a, b) => a + b, 0)])}
            caption="扫描前缀的结果" />
          <Note tone="info">AVL 树按 (值, 下标) 字典序保存已扫描前缀，因此相等值不会误计；每个 c<sub>i</sub> 就是新节点在中序序列中“后方”的节点数。</Note>
        </div>
      </div>
      <StepControls ctrl={ctrl} total={n + 1} labels={['尚未扫描', ...arr.map((v, i) => `A[${i + 1}]=${v} → c=${cs[i]}`)]} />
    </Panel>
  )
}

/* ---------------- 增广 AVL 树：size 与中序后缀 ---------------- */
function SuffixLab() {
  const [v, setV] = useState(25)
  const values = [5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 70]
  const greater = values.filter((x) => x > v)
  const smaller = values.filter((x) => x <= v)
  return (
    <Panel title="用子树大小量出中序后缀" hint="拖动/修改插入值，观察 c_i" accent="amber">
      <p className="prose">在中序序列里，所有严格大于 A[i] 的已存节点构成新节点 v 之后的一段<strong>连续后缀</strong>。不必逐个列出它们：每个节点维护 <strong>size(u) = 1 + size(left) + size(right)</strong>，沿后继 s 向上走即可把这段后缀拆成若干互不相交的子树，直接相加。</p>
      <Formula tex={String.raw`\mathrm{size}(u)=1+\mathrm{size}(u.\mathrm{left})+\mathrm{size}(u.\mathrm{right}),\qquad \mathrm{size}(\mathrm{NIL})=0`} block />
      <div className="slider-row">
        <label>新插入值 =</label>
        <Input type="number" min={0} max={99} value={v} onChange={(e) => setV(Number(e.target.value) || 0)} style={{ maxWidth: 130 }} />
      </div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center', marginTop: 4 }}>
        {values.map((x) => (
          <span key={x} style={{
            padding: '6px 9px', borderRadius: 8, font: '700 12px/1 ui-monospace, monospace',
            background: x <= v ? '#e2e8f0' : '#fde68a', color: x <= v ? '#64748b' : '#92400e',
            border: x === v ? '2px solid #4f46e5' : '1px solid transparent',
          }}>{x}</span>
        ))}
      </div>
      <div className="metric-row">
        <div className="metric"><strong>{smaller.length}</strong><span>≤ v（不在后缀）</span></div>
        <div className="metric"><strong>{greater.length}</strong><span>&gt; v（后缀 = c_i）</span></div>
        <div className="metric"><strong>{greater.length}</strong><span>对逆序对总数的贡献</span></div>
      </div>
      <PseudoCode lines={[
        { text: 'function CountGreater(v)', indent: 0 },
        { text: 's ← Successor(v)', indent: 1 },
        { text: 'if s = NIL then return 0', indent: 1 },
        { text: 'c ← 1 + size(s.right);  u ← s', indent: 1 },
        { text: 'while u.parent ≠ NIL do', indent: 1 },
        { text: 'p ← u.parent', indent: 2 },
        { text: 'if u = p.left then c ← c + 1 + size(p.right)', indent: 2 },
        { text: 'u ← p', indent: 2 },
        { text: 'return c', indent: 1 },
      ]} title="CountGreater(v) · 中序后缀计数" />
      <Note tone="success">后继不存在则后缀为空、c<sub>i</sub> = 0。向上走时：从左孩子上升到父结点 p，加入 p 及其右子树；从右孩子上升则什么都不加。旋转改变形状但不改变中序顺序，size 始终正确。</Note>
    </Panel>
  )
}

/* ---------------- AVL 插入与平衡演示 ---------------- */
interface TNode { key: number; left: TNode | null; right: TNode | null; height: number; size: number }
interface AvlStep {
  tree: TNode | null; key: number | null; rot: string; height: number; size: number; bf: number
}

function cloneNode(n: TNode | null): TNode | null {
  if (!n) return null
  return { key: n.key, height: n.height, size: n.size, left: cloneNode(n.left), right: cloneNode(n.right) }
}

function buildAvlSteps(seq: number[]): AvlStep[] {
  let lastRot = ''
  const h = (n: TNode | null) => (n ? n.height : 0)
  const sz = (n: TNode | null) => (n ? n.size : 0)
  const upd = (n: TNode): TNode => {
    n.height = 1 + Math.max(h(n.left), h(n.right))
    n.size = 1 + sz(n.left) + sz(n.right)
    return n
  }
  const rotR = (y: TNode): TNode => {
    const x = y.left!
    y.left = x.right
    x.right = y
    upd(y); upd(x)
    return x
  }
  const rotL = (x: TNode): TNode => {
    const y = x.right!
    x.right = y.left
    y.left = x
    upd(x); upd(y)
    return y
  }
  const balance = (n: TNode): TNode => {
    upd(n)
    const bf = h(n.left) - h(n.right)
    if (bf > 1) {
      if (h(n.left!.left) >= h(n.left!.right)) { lastRot = 'LL 型 → 右旋'; return rotR(n) }
      lastRot = 'LR 型 → 先左旋后右旋'
      n.left = rotL(n.left!)
      return rotR(n)
    }
    if (bf < -1) {
      if (h(n.right!.right) >= h(n.right!.left)) { lastRot = 'RR 型 → 左旋'; return rotL(n) }
      lastRot = 'RL 型 → 先右旋后左旋'
      n.right = rotR(n.right!)
      return rotL(n)
    }
    return n
  }
  const insert = (root: TNode | null, key: number): TNode | null => {
    if (!root) { lastRot = `新叶 ${key} 插入`; return { key, left: null, right: null, height: 1, size: 1 } }
    if (key < root.key) root.left = insert(root.left, key)
    else if (key > root.key) root.right = insert(root.right, key)
    else { lastRot = '重复值，忽略'; return root }
    return balance(root)
  }

  const steps: AvlStep[] = [{ tree: null, key: null, rot: '空树，等待插入', height: 0, size: 0, bf: 0 }]
  let root: TNode | null = null
  for (const key of seq) {
    lastRot = ''
    root = insert(root, key)
    steps.push({
      tree: cloneNode(root!), key, rot: lastRot, height: h(root!), size: sz(root!),
      bf: h(root!.left) - h(root!.right),
    })
  }
  return steps
}

interface Placed { node: TNode; x: number; y: number }
function layout(root: TNode | null) {
  const nodes: Placed[] = []
  const edges: { x1: number; y1: number; x2: number; y2: number }[] = []
  let idx = 0
  let maxDepth = 0
  const walk = (n: TNode | null, depth: number): { x: number; y: number } | null => {
    if (!n) return null
    maxDepth = Math.max(maxDepth, depth)
    const left = walk(n.left, depth + 1)
    const pos = { x: idx++ * 52 + 34, y: depth * 66 + 36 }
    nodes.push({ node: n, ...pos })
    if (left) edges.push({ x1: pos.x, y1: pos.y, x2: left.x, y2: left.y })
    const right = walk(n.right, depth + 1)
    if (right) edges.push({ x1: pos.x, y1: pos.y, x2: right.x, y2: right.y })
    return pos
  }
  walk(root, 0)
  return {
    nodes, edges,
    width: Math.max(360, nodes.length * 52 + 68),
    height: Math.max(160, (maxDepth + 1) * 66 + 40),
  }
}

function AvlBalanceLab() {
  const [text, setText] = useState('40,20,60,10,30,50,70,5,15,25,35')
  const seq = useMemo(() => parseNums(text), [text])
  const steps = useMemo(() => buildAvlSteps(seq), [seq])
  const ctrl = useSteps(steps.length, 1000)
  const cur = steps[Math.min(ctrl.step, steps.length - 1)]
  const { nodes, edges, width, height } = useMemo(() => layout(cur.tree), [cur.tree])
  const pseudo = [
    { text: 'AVLInsert(T, key)', indent: 0 },
    { text: '按 BST 规则递归插入新叶', indent: 1 },
    { text: '沿路径向上更新 height 与 size', indent: 1 },
    { text: 'if 某祖先失衡 (|bf| > 1) then', indent: 1 },
    { text: 'LL → 右旋;  LR → 先左旋再右旋', indent: 2 },
    { text: 'RR → 左旋;  RL → 先右旋再左旋', indent: 2 },
    { text: 'return 新的子树根', indent: 1 },
  ]
  const isRot = cur.rot.includes('旋')
  const active = cur.rot.startsWith('新叶') || cur.rot.includes('重复') ? 1 : isRot ? (cur.rot.startsWith('LL') || cur.rot.startsWith('LR') ? 4 : 5) : 3

  return (
    <Panel title="AVL 插入与自动平衡" hint="逐步播放，观察旋转" accent="violet">
      <p className="prose">AVL 树要求任一结点的平衡因子 <strong>bf = h(left) − h(right)</strong> 的绝对值不超过 1。插入后沿路向上更新高度与 size，遇到第一个失衡点就用四种旋转之一修复；旋转保持中序顺序不变。</p>
      <Formula tex={String.raw`\mathrm{bf}(u)=h(u.\mathrm{left})-h(u.\mathrm{right})\in\{-1,0,1\},\qquad h=\lceil\log_2(n+1)\rceil\ \text{量级}`} block caption="平衡使树高保持 O(log n)，从而让插入与后缀查询都在对数时间内完成。" />
      <div className="slider-row">
        <label>插入序列 =</label>
        <Input value={text} onChange={(e) => { setText(e.target.value); ctrl.reset() }} style={{ maxWidth: 300 }} placeholder="逗号分隔的整数" />
        <Button icon={<RotateCcw size={14} />} onClick={() => { setText('40,20,60,10,30,50,70,5,15,25,35'); ctrl.reset() }}>还原</Button>
      </div>
      <div className="grid-2">
        <div className="svg-stage">
          <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: width }}>
            {edges.map((e, i) => (
              <line key={i} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
                stroke="#b9c6df" strokeWidth={2.5} strokeLinecap="round" />
            ))}
            {nodes.map(({ node, x, y }) => {
              const fresh = node.key === cur.key && ctrl.step > 0
              return (
                <g key={node.key}>
                  <circle cx={x} cy={y} r={20}
                    fill={fresh ? '#fbbf24' : '#eef2ff'}
                    stroke={fresh ? '#b45309' : '#6366f1'} strokeWidth={2} />
                  <text x={x} y={y - 1} textAnchor="middle" fontSize="13" fontWeight="700"
                    fill={fresh ? '#78350f' : '#312e81'}>{node.key}</text>
                  <text x={x} y={y + 12} textAnchor="middle" fontSize="9" fill="#64748b">s={node.size}</text>
                </g>
              )
            })}
            {nodes.length === 0 && (
              <text x={width / 2} y={height / 2} textAnchor="middle" fontSize="14" fill="#94a3b8">空树</text>
            )}
          </svg>
          <div className="legend">
            <span><i style={{ background: '#fbbf24' }} />本次插入</span>
            <span><i style={{ background: '#eef2ff' }} />已有结点</span>
            <span>圆内数字 = 键值，s = 子树大小</span>
          </div>
        </div>
        <div>
          <PseudoCode lines={pseudo} active={active} title="AVLInsert · 平衡修复" />
          <div className="metric-row">
            <div className="metric"><strong>{cur.size}</strong><span>结点数</span></div>
            <div className="metric"><strong>{cur.height}</strong><span>树高 h</span></div>
            <div className="metric"><strong style={{ color: Math.abs(cur.bf) > 1 ? '#e11d48' : '#0d9488' }}>{cur.bf}</strong><span>根平衡因子 bf</span></div>
          </div>
          <div className="step-caption">
            <strong>第 {ctrl.step} 次插入：{cur.key ?? '—'}</strong><br />
            动作：{cur.rot}。{isRot ? '旋转已恢复局部平衡，size 已自下而上重算。' : '未触发旋转，只需更新祖先的 height 与 size。'}
          </div>
        </div>
      </div>
      <StepControls ctrl={ctrl} total={steps.length} labels={steps.map((s) => s.key === null ? '空树' : `插入 ${s.key} · ${s.rot}`)} />
      <Note tone="info">总时间 <Formula tex={String.raw`\sum_{i=1}^{n} O(\log (i+1)) = O(n\log n)`} />，空间 O(n)。每层旋转常数时间，size 更新沿插入路径完成。</Note>
    </Panel>
  )
}

export default function AvlInv() {
  return (
    <div>
      <LectureHero
        number="N9"
        title="AVL 树与逆序对"
        en="Counting Inversions with an Augmented AVL Tree · Lecture 9 Notes"
        keywords={[
          '逆序对 Inversion', '右端点 Right Endpoint', '增广 AVL 树 Augmented AVL',
          '子树大小 Subtree Size', '中序后缀 Inorder Suffix', '后继 Successor',
          '旋转 Rotation', 'O(n log n)',
        ]}
        intro="把每个逆序对记在它的右端点上，就能从左到右扫描数组。用一棵维护了子树大小的 AVL 树保存已扫描前缀，每次插入后“量出”新结点后面的中序后缀，即可在对数时间内得到当前贡献。" />
      <Section index="01" title="逆序对：按右端点分组" en="Count each inversion at its right endpoint">
        <p className="lead">对数组 A[1..n]，逆序对是满足 j &lt; i 且 A[j] &gt; A[i] 的位置对；相等的值不构成逆序对。每个逆序对只有一个右端点 i，因此可以按 i 分组，累加得到总数。</p>
        <InversionLab />
        <Note tone="info">讲义例子 A = [2,4,3,1,5] 的贡献为 c = 0, 0, 1, 3, 0，总数 I(A) = 4。逆序对越多，数组离有序越远；完全有序时 I(A) = 0，完全逆序时达到最大值 n(n−1)/2。</Note>
      </Section>
      <Section index="02" title="用子树大小量出后缀" en="Measure the suffix with subtree sizes">
        <SuffixLab />
      </Section>
      <Section index="03" title="AVL 插入与平衡" en="Insertion, rotations and balance">
        <AvlBalanceLab />
      </Section>
      <Section index="04" title="正确性与复杂度" en="Correctness & running time">
        <MiniTable head={['步骤', '不变量 / 结论', '代价']} rows={[
          ['扫描前缀 A[1..i]', 'AVL 树恰好保存前 i 个条目，按 (值, 下标) 字典序唯一', '插入 O(log i)'],
          ['CountGreater(v)', 'c 始终等于 u 的子树中键不小于 s 的结点数', '查询 O(log i)'],
          ['循环结束', 'I 等于 A 中全部逆序对数目 I(A)', '总计 O(n log n)'],
          ['空间', '树 O(n)；父指针额外 O(1)，递归栈 O(log n)', 'O(n)'],
        ]} />
        <Note tone="warn">整数要足够宽：最大可能的逆序对数是 n(n−1)/2。旋转会改变树形，因此必须在旋转后继续向上把 size 一直重算到根；插入后新结点可能获得右孩子，求后继时必须检查它的右子树。</Note>
      </Section>
      <Section index="05" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz
            question="对 A = [3, 1, 2, 1]，逆序对总数 I(A) 是多少？"
            options={['3', '4', '5', '6']}
            answer={1}
            explanation="逐右端点统计：c₁=0；c₂=1（3>1）；c₃=1（3>2）；c₄=2（3>1、2>1）。注意两个 1 相等不构成逆序对。合计 0+1+1+2=4。"
          />
          <Quiz
            question="在 CountGreater 中，从后继 s 沿父指针向上走；当 u 是父结点 p 的右孩子时，应当如何处理？"
            options={['加上 1 + size(p.right)', '加上 1 + size(p.left)', '什么都不加', '直接返回 c']
            }
            answer={2}
            explanation="u 为右孩子时，p 及其左子树的键都小于 s，不在后缀里，因此不加；只有从左孩子上升到 p 时才加入 p 与 p 的右子树。"
          />
        </div>
      </Section>
    </div>
  )
}
