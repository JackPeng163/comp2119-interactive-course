import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import {
  LectureHero, Section, Panel, Formula, Note, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable,
} from '../../components/Teach'

type TNode = { id: string; children: TNode[] }
const leaf = (id: string): TNode => ({ id, children: [] })

const generalTree: TNode = {
  id: 'A', children: [
    { id: 'B', children: [leaf('E'), { id: 'F', children: [leaf('J')] }] },
    { id: 'C', children: [leaf('G')] },
    { id: 'D', children: [leaf('H'), leaf('I')] },
  ],
}

const binaryTree: TNode = {
  id: 'A', children: [
    { id: 'B', children: [leaf('D'), leaf('E')] },
    { id: 'C', children: [{ id: 'F', children: [leaf('G')] }] },
  ],
}

type Order = 'pre' | 'post' | 'level' | 'in'
type WalkStep = { visit: string | null; path: string[]; out: string[]; desc: string; line: number; frontier: string[] }

function traverse(root: TNode, order: Order): WalkStep[] {
  const steps: WalkStep[] = []
  const out: string[] = []
  const ids = (ns: TNode[]) => ns.map((n) => n.id).join(', ')
  if (order === 'level') {
    const q: TNode[] = [root]
    steps.push({ visit: null, path: [], out: [], desc: `初始：队列 Q = [${ids(q)}]`, line: 2, frontier: ids(q) ? q.map((n) => n.id) : [] })
    while (q.length) {
      const x = q.shift()!
      out.push(x.id)
      steps.push({ visit: x.id, path: [x.id], out: [...out], desc: `出队并访问 ${x.id}；队列剩余 [${ids(q)}]`, line: 4, frontier: q.map((n) => n.id) })
      if (x.children.length) {
        q.push(...x.children)
        steps.push({ visit: null, path: [], out: [...out], desc: `把 ${x.id} 的孩子 ${ids(x.children)} 从左至右入队`, line: 5, frontier: q.map((n) => n.id) })
      }
    }
    return steps
  }
  const rec = (x: TNode | null, path: string[]) => {
    if (!x) return
    const p = [...path, x.id]
    if (order === 'pre') {
      out.push(x.id)
      steps.push({ visit: x.id, path: p, out: [...out], desc: `访问根 ${x.id}（祖先必在自己之前）`, line: 2, frontier: [] })
    } else if (order === 'post') {
      steps.push({ visit: null, path: p, out: [...out], desc: `进入 ${x.id}：先处理各个孩子子树`, line: 1, frontier: [] })
    } else {
      steps.push({ visit: null, path: p, out: [...out], desc: `进入 ${x.id}：先完成左子树`, line: 2, frontier: [] })
    }
    x.children.forEach((c, i) => {
      if (order === 'in' && i === 1) {
        out.push(x.id)
        steps.push({ visit: x.id, path: p, out: [...out], desc: `左子树完成 → 访问根 ${x.id}`, line: 3, frontier: [] })
      }
      rec(c, p)
    })
    if (order === 'in' && x.children.length < 2) {
      out.push(x.id)
      steps.push({ visit: x.id, path: p, out: [...out], desc: `右子树为空 → 访问根 ${x.id}`, line: 3, frontier: [] })
    }
    if (order === 'post') {
      out.push(x.id)
      steps.push({ visit: x.id, path: p, out: [...out], desc: `所有孩子已完成 → 最后访问 ${x.id}`, line: 5, frontier: [] })
    }
  }
  rec(root, [])
  return steps
}

function linesFor(order: Order) {
  if (order === 'pre') return [
    { text: 'preorder(x):', indent: 0 },
    { text: 'if x = null then return', indent: 1 },
    { text: 'visit(x)              // 根优先', indent: 1 },
    { text: 'c ← x.lc', indent: 1 },
    { text: 'while c ≠ null do', indent: 1 },
    { text: 'preorder(c); c ← c.rs', indent: 2 },
  ]
  if (order === 'post') return [
    { text: 'postorder(x):', indent: 0 },
    { text: 'if x = null then return', indent: 1 },
    { text: 'c ← x.lc', indent: 1 },
    { text: 'while c ≠ null do', indent: 1 },
    { text: 'postorder(c); c ← c.rs', indent: 2 },
    { text: 'visit(x)              // 根最后', indent: 1 },
  ]
  if (order === 'level') return [
    { text: 'levelorder(root):', indent: 0 },
    { text: 'if root = null then return', indent: 1 },
    { text: 'Q.enqueue(root)', indent: 1 },
    { text: 'while Q not empty do', indent: 1 },
    { text: 'x ← Q.dequeue(); visit(x)', indent: 2 },
    { text: 'for each child c of x do Q.enqueue(c)', indent: 2 },
  ]
  return [
    { text: 'inorder(x):', indent: 0 },
    { text: 'if x = null then return', indent: 1 },
    { text: 'inorder(x.left)       // 先左', indent: 1 },
    { text: 'visit(x)              // 居中', indent: 1 },
    { text: 'inorder(x.right)      // 后右', indent: 1 },
  ]
}

function layoutTree(root: TNode) {
  const pos = new Map<string, { x: number; y: number }>()
  const edges: [string, string][] = []
  let nextLeaf = 0, maxDepth = 0
  const GAP = 58
  const walk = (x: TNode, depth: number): number => {
    maxDepth = Math.max(maxDepth, depth)
    let cx: number
    if (!x.children.length) cx = 44 + nextLeaf++ * GAP
    else {
      const xs = x.children.map((c) => walk(c, depth + 1))
      cx = (xs[0] + xs[xs.length - 1]) / 2
      x.children.forEach((c) => edges.push([x.id, c.id]))
    }
    pos.set(x.id, { x: cx, y: 32 + depth * 64 })
    return cx
  }
  walk(root, 0)
  return { pos, edges, width: Math.max(460, nextLeaf * GAP + 20), height: 32 + (maxDepth + 1) * 64 + 16 }
}

function TraversalLab() {
  const [which, setWhich] = useState<'general' | 'binary'>('general')
  const [order, setOrder] = useState<Order>('pre')
  const root = which === 'general' ? generalTree : binaryTree
  const steps = useMemo(() => traverse(root, order), [root, order])
  const ctrl = useSteps(steps.length, 900)
  const cur = steps[Math.min(ctrl.step, steps.length - 1)]
  const geo = useMemo(() => layoutTree(root), [root])
  const orders: { key: Order; label: string }[] = [
    { key: 'pre', label: '先序 Preorder' },
    { key: 'post', label: '后序 Postorder' },
    { key: 'level', label: '层序 Level order' },
    ...(which === 'binary' ? [{ key: 'in' as Order, label: '中序 Inorder' }] : []),
  ]
  return (
    <Panel title="遍历动画：同一棵树，三种（或四种）顺序" hint="切换树 / 顺序并播放" accent="violet">
      <div className="toggle-row">
        <button className={`toggle-btn ${which === 'general' ? 'on' : ''}`} onClick={() => { setWhich('general'); setOrder('pre'); ctrl.reset() }}>一般树 General tree</button>
        <button className={`toggle-btn ${which === 'binary' ? 'on' : ''}`} onClick={() => { setWhich('binary'); setOrder('pre'); ctrl.reset() }}>二叉树 Binary tree</button>
        {orders.map((o) => <button key={o.key} className={`toggle-btn ${order === o.key ? 'on' : ''}`}
          onClick={() => { setOrder(o.key); ctrl.reset() }}>{o.label}</button>)}
      </div>
      <div className="grid-2" style={{ marginTop: 12 }}>
        <div>
          <PseudoCode lines={linesFor(order)} active={cur.line} title={`伪代码 · ${order === 'in' ? '中序' : order === 'pre' ? '先序' : order === 'post' ? '后序' : '层序'}遍历`} />
          <StepControls ctrl={ctrl} total={steps.length} labels={steps.map((s) => s.desc)} />
          <div className="step-caption">
            <strong>{cur.desc}</strong>
            <br />访问序列：<span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 800, color: '#4f46e5' }}>{cur.out.join(' ') || '（空）'}</span>
            {order === 'level' && <><br />队列 Q（front 在左）：<span style={{ fontFamily: 'ui-monospace, monospace' }}>[{cur.frontier.join(', ')}]</span></>}
            {order !== 'level' && <><br />递归栈（当前路径）：<span style={{ fontFamily: 'ui-monospace, monospace' }}>{cur.path.join(' → ') || '—'}</span></>}
          </div>
        </div>
        <div className="svg-stage">
          <svg width={geo.width} height={geo.height} viewBox={`0 0 ${geo.width} ${geo.height}`}>
            {geo.edges.map(([p, c], i) => (
              <line key={i} x1={geo.pos.get(p)!.x} y1={geo.pos.get(p)!.y + 18} x2={geo.pos.get(c)!.x} y2={geo.pos.get(c)!.y - 18}
                stroke="#b9c6df" strokeWidth={2.5} />
            ))}
            {[...geo.pos.entries()].map(([id, pt]) => {
              const done = cur.out.includes(id)
              const visiting = cur.visit === id
              const onPath = cur.path.includes(id)
              const fill = visiting ? '#f59e0b' : done ? '#10b981' : onPath ? '#6366f1' : '#fff'
              return (
                <g key={id}>
                  <motion.circle cx={pt.x} cy={pt.y} r="19" animate={{ fill, scale: visiting ? 1.14 : 1 }}
                    stroke={visiting ? '#b45309' : done ? '#047857' : onPath ? '#4338ca' : '#94a3b8'} strokeWidth={2} />
                  <text x={pt.x} y={pt.y + 5} textAnchor="middle" fontSize="13" fontWeight="800"
                    fill={visiting || done || onPath ? '#fff' : '#16213b'}>{id}</text>
                </g>
              )
            })}
          </svg>
          <div className="legend">
            <span><i style={{ background: '#f59e0b' }} />正在访问</span>
            <span><i style={{ background: '#10b981' }} />已访问</span>
            <span><i style={{ background: '#6366f1' }} />递归路径</span>
            <span><i style={{ background: '#fff', border: '1px solid #94a3b8' }} />未访问</span>
          </div>
        </div>
      </div>
      <Note tone="info">遍历（Traversal）要求每个节点<strong>恰好访问一次</strong>。n 个节点共 n−1 条孩子边，每个节点处理一次、每条边走一次，故总时间 O(n)。</Note>
    </Panel>
  )
}

function collect(root: TNode): TNode[] {
  const out: TNode[] = []
  const walk = (x: TNode) => { out.push(x); x.children.forEach(walk) }
  walk(root)
  return out
}
function pathTo(root: TNode, id: string): string[] {
  const path: string[] = []
  const dfs = (x: TNode): boolean => {
    path.push(x.id)
    if (x.id === id) return true
    for (const c of x.children) if (dfs(c)) return true
    path.pop()
    return false
  }
  dfs(root)
  return path
}
function heightOf(x: TNode): number {
  if (!x.children.length) return 0
  return 1 + Math.max(...x.children.map(heightOf))
}

function AnatomyLab() {
  const [sel, setSel] = useState('B')
  const [removeRoot, setRemoveRoot] = useState(false)
  const all = useMemo(() => collect(generalTree), [])
  const shown = removeRoot ? generalTree.children : [generalTree]
  const geo = useMemo(() => layoutTree(generalTree), [])
  const path = pathTo(generalTree, sel)
  const node = all.find((x) => x.id === sel)!
  const depth = path.length - 1
  const h = heightOf(node)
  const subtreeSize = collect(node).length
  const deg = node.children.length + (sel === 'A' ? 0 : 1)
  const isLeaf = node.children.length === 0
  const n = all.length
  const edges = n - shown.length
  return (
    <Panel title="树的解剖：点击节点查看深度、高度与度" hint="选中节点 · 移除根得到森林" accent="green">
      <div className="toggle-row">
        <button className={`toggle-btn ${!removeRoot ? 'on' : ''}`} onClick={() => setRemoveRoot(false)}>完整树 Tree</button>
        <button className={`toggle-btn ${removeRoot ? 'on' : ''}`} onClick={() => setRemoveRoot(true)}>移除根 A → 森林 Forest</button>
      </div>
      <div className="svg-stage" style={{ marginTop: 10 }}>
        <svg width={geo.width} height={geo.height} viewBox={`0 0 ${geo.width} ${geo.height}`}>
          {geo.edges.filter(([p]) => !removeRoot || p !== 'A').map(([p, c], i) => (
            <line key={i} x1={geo.pos.get(p)!.x} y1={geo.pos.get(p)!.y + 18} x2={geo.pos.get(c)!.x} y2={geo.pos.get(c)!.y - 18}
              stroke="#b9c6df" strokeWidth={2.5} />
          ))}
          {[...geo.pos.entries()].map(([id, pt]) => {
            if (removeRoot && id === 'A') return null
            const chosen = id === sel
            const onPath = path.includes(id)
            return (
              <g key={id} onClick={() => setSel(id)} style={{ cursor: 'pointer' }}>
                <motion.circle cx={pt.x} cy={pt.y} r="19" animate={{ fill: chosen ? '#f59e0b' : onPath ? '#6366f1' : '#fff' }}
                  stroke={chosen ? '#b45309' : onPath ? '#4338ca' : '#94a3b8'} strokeWidth={chosen ? 4 : 2} />
                <text x={pt.x} y={pt.y + 5} textAnchor="middle" fontSize="13" fontWeight="800"
                  fill={chosen || onPath ? '#fff' : '#16213b'}>{id}</text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="metric-row">
        <div className="metric"><strong>{n}</strong><span>节点总数 n</span></div>
        <div className="metric"><strong>{edges}</strong><span>边数 n − {shown.length}</span></div>
        <div className="metric"><strong>{all.filter((x) => !x.children.length).length}</strong><span>叶子 Leaf</span></div>
        <div className="metric"><strong>{heightOf(generalTree)}</strong><span>树高 Height(A)</span></div>
      </div>
      <MiniTable head={['选中节点', '性质', '数值 / 集合']} rows={[
        ['x = ' + sel, '深度 depth（向上数边）', String(depth)],
        ['x = ' + sel, '高度 height（向下最长）', String(h)],
        ['x = ' + sel, '祖先 Ancestors（含自身）', path.join(', ')],
        ['x = ' + sel, '子树 Subtree（含自身）', collect(node).map((z) => z.id).join(', ') + `（${subtreeSize} 个）`],
        ['x = ' + sel, '孩子数 / 度 Degree', `${node.children.length} / ${deg}（非根：度 = 孩子数 + 1）`],
        ['x = ' + sel, '类别', isLeaf ? '叶子 Leaf' : '内部节点 Internal'],
      ]} />
      <Formula tex={removeRoot
        ? String.raw`\text{Forest: } |E| = n - k = ${n} - ${shown.length} = ${edges}`
        : String.raw`\text{Tree: } |E| = n - 1 = ${n} - 1 = ${edges}`} block
        caption="每个非根节点恰好贡献一条指向父节点的边；根节点没有父边。森林由 k 棵树组成，边数为 n−k。" />
    </Panel>
  )
}

type Shape = { key: string; label: string; tree: TNode }
const shapes: Shape[] = [
  { key: 'I', label: '形状 I：满 / 完美 / 完全', tree: {
    id: 'A', children: [
      { id: 'B', children: [leaf('D'), leaf('E')] },
      { id: 'C', children: [leaf('F'), leaf('G')] },
    ],
  } },
  { key: 'II', label: '形状 II：满但不完美', tree: {
    id: 'A', children: [
      { id: 'B', children: [{ id: 'D', children: [leaf('H'), leaf('I')] }, leaf('E')] },
      { id: 'C', children: [leaf('F'), leaf('G')] },
    ],
  } },
  { key: 'III', label: '形状 III：完全但不满', tree: {
    id: 'A', children: [
      { id: 'B', children: [leaf('D'), leaf('E')] },
      { id: 'C', children: [leaf('F')] },
    ],
  } },
]

function shapeProps(root: TNode) {
  let n = 0, I = 0, L = 0, h = -1, full = true
  const leaves: number[] = []
  const walk = (x: TNode, d: number) => {
    n++; h = Math.max(h, d)
    if (!x.children.length) { L++; leaves.push(d) } else I++
    if (x.children.length !== 0 && x.children.length !== 2) full = false
    x.children.forEach((c) => walk(c, d + 1))
  }
  walk(root, 0)
  const perfect = full && leaves.every((d) => d === h)
  let complete = true, seenNull = false
  const q: (TNode | null)[] = [root]
  while (q.length) {
    const x = q.shift()!
    if (!x) { seenNull = true; continue }
    if (seenNull) { complete = false; break }
    q.push(x.children[0] ?? null, x.children[1] ?? null)
  }
  return { n, I, L, h, full, perfect, complete }
}

function BinaryShapeLab() {
  const [si, setSi] = useState(0)
  const p = useMemo(() => shapeProps(shapes[si].tree), [si])
  const lo = p.h + 1, hi = 2 ** (p.h + 1) - 1
  return (
    <Panel title="二叉树形状：满、完美、完全" hint="切换三种形状验证计数公式" accent="amber">
      <div className="toggle-row">
        {shapes.map((s, i) => <button key={s.key} className={`toggle-btn ${i === si ? 'on' : ''}`} onClick={() => setSi(i)}>{s.label}</button>)}
      </div>
      <div className="grid-2" style={{ marginTop: 14 }}>
        <div>
          <MiniTable head={['性质', '判定 / 数值']} rows={[
            ['节点数 n', String(p.n)],
            ['高度 h（边数）', String(p.h)],
            ['内部节点 I / 叶子 L', `${p.I} / ${p.L}`],
            ['满 Full（0 或 2 个孩子）', p.full ? '是 ✓' : '否 ✗'],
            ['完美 Perfect（叶子同深度）', p.perfect ? '是 ✓' : '否 ✗'],
            ['完全 Complete（最后一层左起填充）', p.complete ? '是 ✓' : '否 ✗'],
          ]} />
          <Formula tex={String.raw`h+1\ \le\ n\ \le\ \sum_{d=0}^{h}2^d = 2^{h+1}-1`} block
            caption="下界来自一条链，上界来自每层都达到容量 2ᵈ 的完美树。" />
          <Formula tex={String.raw`\text{满二叉树：}\ 2I = I + L - 1\ \Longrightarrow\ L = I + 1,\quad n = 2I + 1`} block
            caption="数边两次：内部节点各贡献 2 条边；总节点数 I+L 又给出 I+L−1 条边。" />
        </div>
        <div className="svg-stage">
          {(() => {
            const geo = layoutTree(shapes[si].tree)
            return (
              <svg width={geo.width} height={geo.height} viewBox={`0 0 ${geo.width} ${geo.height}`}>
                {geo.edges.map(([u, v], i) => <line key={i} x1={geo.pos.get(u)!.x} y1={geo.pos.get(u)!.y + 18}
                  x2={geo.pos.get(v)!.x} y2={geo.pos.get(v)!.y - 18} stroke="#b9c6df" strokeWidth={2.5} />)}
                {[...geo.pos.entries()].map(([id, pt]) => (
                  <motion.g key={id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
                    <circle cx={pt.x} cy={pt.y} r="18" fill={shapes[si].tree.children.length && !collect(shapes[si].tree).find((z) => z.id === id)?.children.length ? '#ecfdf5' : '#eef2ff'}
                      stroke="#a5b4fc" strokeWidth={2} />
                    <text x={pt.x} y={pt.y + 5} textAnchor="middle" fontSize="13" fontWeight="800" fill="#312e81">{id}</text>
                  </motion.g>
                ))}
              </svg>
            )
          })()}
          <div className="step-caption">当前形状：n={p.n}，h={p.h}，满足 {lo} ≤ n ≤ {hi}
            <br />两棵只有左孩子与只有右孩子的二叉树是<strong>不同</strong>的二叉树：left / right 位置有名字。</div>
        </div>
      </div>
      <Note tone="info">表达式树（Expression tree）用后序求值：叶子是数字、内部节点是运算符，先算左右子树再 apply，例如 (2+3)×(7−1)=30。递归 size / height 同样是后序计算：size=1+L+R，height=1+max(L,R)（空树 height 约定为 −1）。</Note>
    </Panel>
  )
}

export default function L05() {
  return (
    <div>
      <LectureHero number="05" title="树" en="Trees · Hierarchy, Representation and Traversal"
        keywords={['树 Tree', '根 Root', '深度 Depth', '高度 Height', '叶子 Leaf', '遍历 Traversal', '二叉树 Binary Tree', '森林 Forest']}
        intro="链表只能记录一个 next，树（Tree）记录层级：每个非根节点恰有一个父节点。树由更小的子树递归构成，空树（null）是有用的基线：size(∅)=0，height(∅)=−1，深度与高度都按边计数。" />

      <Section index="01" title="遍历：每个节点恰好访问一次" en="Preorder, postorder and level order">
        <p className="lead">先序（Preorder）根优先，每个祖先都在真后代之前；后序（Postorder）根最后，每个后代都在真祖先之前；层序（Level order）用队列（Queue）维护下一层前沿，按深度递增访问。左右孩子的顺序对遍历结果至关重要。</p>
        <TraversalLab />
      </Section>

      <Section index="02" title="术语与边数：为什么是 n−1 条边" en="Anatomy and the n−1 edges theorem">
        <p className="lead">深度（Depth）从根向上数边，高度（Height）向下数到最深叶子；路径 ⟨A,B,F,J⟩ 含 4 个节点但只有 3 条边。非根节点的度（Degree）= 孩子数 + 1，根例外。</p>
        <AnatomyLab />
      </Section>

      <Section index="03" title="二叉树与形状约束" en="Binary trees: full, perfect and complete">
        <p className="lead">二叉树（Binary tree）的两个孩子位置有名字：左孩子与右孩子。满（Full）指每个节点 0 或 2 个孩子；完美（Perfect）指叶子全在同一深度；完全（Complete）指最后一层从左往右填充。</p>
        <BinaryShapeLab />
      </Section>

      <Section index="04" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz question="一棵含 n 个节点、k 棵树的森林共有多少条边？"
            options={['n − 1', 'n − k', 'n + k', '2n']}
            answer={1} explanation="每个非根节点恰好贡献一条父边；森林有 k 个根，故边数为 n−k。" />
          <Quiz question="对讲义中的示例树，后序遍历（Postorder）的结果是哪一项？"
            options={['A B E F J C G D H I', 'E J F B G C H I D A', 'A B C D E F G H I J', 'D B E A C G F I H']}
            answer={1} explanation="后序先处理每个孩子子树再访问根，故 E J F B G C H I D A。" />
        </div>
      </Section>
    </div>
  )
}
