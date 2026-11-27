import { useMemo, useState } from 'react'
import { Button, Input, InputNumber } from 'antd'
import { RotateCcw, Search, Plus, Trash2 } from 'lucide-react'
import {
  Formula, LectureHero, Section, Panel, Note, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable, DataArray, Toggle,
} from '../../components/Teach'

type Line = { text: string; indent?: number; note?: string }

interface TreeNode {
  key: number
  left: TreeNode | null
  right: TreeNode | null
  parent: TreeNode | null
  id: number
}

let uid = 1
function makeNode(key: number): TreeNode {
  return { key, left: null, right: null, parent: null, id: uid++ }
}
function cloneTree(n: TreeNode | null): TreeNode | null {
  if (!n) return null
  const c = makeNode(n.key)
  c.id = n.id
  c.left = cloneTree(n.left)
  c.right = cloneTree(n.right)
  if (c.left) c.left.parent = c
  if (c.right) c.right.parent = c
  return c
}
function pathToId(root: TreeNode | null, id: number): number[] {
  const out: number[] = []
  const rec = (n: TreeNode | null): boolean => {
    if (!n) return false
    out.push(n.id)
    if (n.id === id) return true
    if (rec(n.left)) return true
    if (rec(n.right)) return true
    out.pop()
    return false
  }
  rec(root)
  return out
}
function findMin(n: TreeNode): TreeNode {
  let x = n
  while (x.left) x = x.left
  return x
}
function buildFromSeq(seq: number[]): TreeNode | null {
  let root: TreeNode | null = null
  for (const k of seq) {
    if (!root) { root = makeNode(k); continue }
    let x: TreeNode = root
    while (true) {
      if (k === x.key) break
      if (k < x.key) {
        if (x.left) { x = x.left; continue }
        const n = makeNode(k); n.parent = x; x.left = n; break
      }
      if (x.right) { x = x.right; continue }
      const n = makeNode(k); n.parent = x; x.right = n; break
    }
  }
  return root
}
function buildBalanced(arr: number[]): TreeNode | null {
  const rec = (lo: number, hi: number): TreeNode | null => {
    if (lo > hi) return null
    const m = lo + Math.floor((hi - lo) / 2)
    const n = makeNode(arr[m])
    n.left = rec(lo, m - 1)
    n.right = rec(m + 1, hi)
    if (n.left) n.left.parent = n
    if (n.right) n.right.parent = n
    return n
  }
  return rec(0, arr.length - 1)
}
function treeHeight(n: TreeNode | null): number {
  return n ? 1 + Math.max(treeHeight(n.left), treeHeight(n.right)) : -1
}
function nodesOf(root: TreeNode | null): TreeNode[] {
  const out: TreeNode[] = []
  const rec = (n: TreeNode | null) => { if (!n) return; out.push(n); rec(n.left); rec(n.right) }
  rec(root)
  return out
}

interface Snap {
  tree: TreeNode | null
  active: number | null
  path: number[]
  line: number
  desc: string
  done?: boolean
}
const snap = (tree: TreeNode | null, line: number, desc: string,
  active: number | null = null, path: number[] = [], done = false): Snap =>
  ({ tree: cloneTree(tree), line, desc, active, path, done })

function buildSearchSnaps(root: TreeNode | null, key: number): Snap[] {
  const out: Snap[] = [snap(root, 1, `从根开始查找键 ${key}`)]
  let x = root
  let lastPath: number[] = []
  while (x) {
    lastPath = pathToId(root, x.id)
    out.push(snap(root, 2, `到达节点 ${x.key}`, x.id, lastPath))
    if (key === x.key) {
      out.push(snap(root, 3, `键 ${key} 命中，查找成功`, x.id, lastPath, true))
      return out
    }
    if (key < x.key) {
      out.push(snap(root, 4, `${key} < ${x.key}，沿左指针下降`, x.id, lastPath))
      x = x.left
    } else {
      out.push(snap(root, 5, `${key} > ${x.key}，沿右指针下降`, x.id, lastPath))
      x = x.right
    }
  }
  out.push(snap(root, 6, `到达空指针，${key} 不在树中`, null, lastPath, true))
  return out
}

function buildInsertSnaps(root: TreeNode | null, key: number): Snap[] {
  const work = cloneTree(root)
  const out: Snap[] = [snap(work, 1, `准备插入键 ${key}`)]
  if (!work) {
    const n = makeNode(key)
    out.push(snap(n, 5, '空树：新节点直接成为根', n.id, [n.id], true))
    return out
  }
  let x: TreeNode = work
  while (true) {
    const path = pathToId(work, x.id)
    out.push(snap(work, 2, `比较 ${key} 与节点 ${x.key}`, x.id, path))
    if (key === x.key) {
      out.push(snap(work, 2, `${key} 已存在（BST 键互异），放弃插入`, x.id, path, true))
      return out
    }
    if (key < x.key) {
      out.push(snap(work, 3, `${key} < ${x.key}，走左分支`, x.id, path))
      if (!x.left) {
        const n = makeNode(key); n.parent = x; x.left = n
        out.push(snap(work, 5, `挂为 ${x.key} 的左孩子，令 parent = ${x.key}`,
          n.id, pathToId(work, n.id), true))
        return out
      }
      x = x.left
    } else {
      out.push(snap(work, 3, `${key} > ${x.key}，走右分支`, x.id, path))
      if (!x.right) {
        const n = makeNode(key); n.parent = x; x.right = n
        out.push(snap(work, 5, `挂为 ${x.key} 的右孩子，令 parent = ${x.key}`,
          n.id, pathToId(work, n.id), true))
        return out
      }
      x = x.right
    }
  }
}

function buildDeleteSnaps(root: TreeNode | null, key: number): Snap[] {
  let work = cloneTree(root)
  const out: Snap[] = [snap(work, 1, `准备删除键 ${key}`)]
  let x: TreeNode | null = work
  while (x && x.key !== key) {
    const path = pathToId(work, x.id)
    const dir = key < x.key ? '左' : '右'
    out.push(snap(work, 1, `${key} ${key < x.key ? '<' : '>'} ${x.key}，沿${dir}指针下降`, x.id, path))
    x = key < x.key ? x.left : x.right
  }
  if (!x) {
    out.push(snap(work, 6, `${key} 不在树中，无需删除`, null, [], true))
    return out
  }
  const z: TreeNode = x
  const two = !!z.left && !!z.right
  out.push(snap(work, 1,
    `定位到 z = ${z.key}：${two ? '两个孩子' : z.left || z.right ? '一个孩子' : '叶子'}`,
    z.id, pathToId(work, z.id)))
  let y: TreeNode = z
  if (two) {
    y = findMin(z.right as TreeNode)
    out.push(snap(work, 2, `后继 y = ${y.key}（右子树最小键），把 y.key 复制到 z`,
      y.id, pathToId(work, y.id)))
    z.key = y.key
    out.push(snap(work, 3, `z 的键现为 ${y.key}；接着从原位置摘除 y`,
      z.id, pathToId(work, z.id)))
  } else {
    out.push(snap(work, 4, `z 至多一个孩子，选择 x = ${z.left?.key ?? z.right?.key ?? 'null'}`,
      z.id, pathToId(work, z.id)))
  }
  const child: TreeNode | null = y.left ?? y.right
  const p: TreeNode | null = y.parent
  if (!p) work = child
  else if (p.left === y) p.left = child
  else p.right = child
  if (child) child.parent = p
  out.push(snap(work, 5, `双向拼接完成，已删除键 ${key}`, null, [], true))
  return out
}

function TreeSvg({ root, path = [], active = null, done = false }: {
  root: TreeNode | null; path?: number[]; active?: number | null; done?: boolean
}) {
  const nodes = nodesOf(root)
  const pos = new Map<number, { x: number; y: number; key: number }>()
  let idx = 0
  let maxDepth = 0
  const walk = (n: TreeNode | null, depth: number): void => {
    if (!n) return
    walk(n.left, depth + 1)
    pos.set(n.id, { x: 46 + idx++ * 64, y: 36 + depth * 60, key: n.key })
    if (depth > maxDepth) maxDepth = depth
    walk(n.right, depth + 1)
  }
  walk(root, 0)
  const width = Math.max(420, idx * 64 + 60)
  const height = 36 + maxDepth * 60 + 56
  return (
    <div className="svg-stage">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {nodes.map((n) => (['left', 'right'] as const).map((side) => {
          const ch = n[side]
          if (!ch) return null
          const a = pos.get(n.id)
          const b = pos.get(ch.id)
          if (!a || !b) return null
          const onPath = path.includes(n.id) && path.includes(ch.id)
          return <line key={`${n.id}-${side}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={onPath ? '#6366f1' : '#c3cde3'} strokeWidth={onPath ? 3 : 2} strokeLinecap="round" />
        }))}
        {nodes.map((n) => {
          const p = pos.get(n.id)
          if (!p) return null
          const isActive = active === n.id
          const onPath = path.includes(n.id)
          const fill = isActive ? (done ? '#10b981' : '#f59e0b') : onPath ? '#6366f1' : '#ffffff'
          return (
            <g key={n.id}>
              <circle cx={p.x} cy={p.y} r="21" fill={fill}
                stroke={isActive ? (done ? '#047857' : '#b45309') : '#94a3b8'} strokeWidth="2" />
              <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize="14" fontWeight="700"
                fill={isActive || onPath ? '#fff' : '#16213b'}>{n.key}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

const codeSearch: Line[] = [
  { text: 'search(T, k)', indent: 0 },
  { text: 'x ← T.root', indent: 1 },
  { text: 'while x ≠ null do', indent: 1 },
  { text: 'if k = x.key: return x', indent: 2, note: '命中' },
  { text: 'else if k < x.key: x ← x.left', indent: 2, note: '向左' },
  { text: 'else: x ← x.right', indent: 2, note: '向右' },
  { text: 'return null', indent: 1, note: '到达空指针' },
]
const codeInsert: Line[] = [
  { text: 'insert(T, z)', indent: 0 },
  { text: 'y ← null;  x ← T.root', indent: 1 },
  { text: 'while x ≠ null do', indent: 1 },
  { text: 'y ← x;  x ← (z.key < x.key ? x.left : x.right)', indent: 2, note: '沿搜索路径下降' },
  { text: 'z.parent ← y', indent: 1 },
  { text: 'attach z as y.left / y.right / T.root', indent: 1, note: '挂到缺失的孩子处' },
]
const codeDelete: Line[] = [
  { text: 'delete(T, z)', indent: 0 },
  { text: 'search for the node z with key k', indent: 1 },
  { text: 'if z has two children:', indent: 1 },
  { text: 'y ← minimum(z.right);  z.key ← y.key', indent: 2, note: '复制后继的键' },
  { text: 'x ← y.left if exists, else y.right', indent: 2 },
  { text: 'else: y ← z;  x ← the only child (or null)', indent: 1 },
  { text: 'splice(T, y, x);  return y', indent: 1, note: '双向修改指针' },
]

function BstLab() {
  const initial = () => buildFromSeq([8, 4, 12, 2, 6, 10, 14])
  const [tree, setTree] = useState<TreeNode | null>(initial)
  const [snaps, setSnaps] = useState<Snap[]>(() =>
    [snap(initial(), 0, '示例树已就绪：输入键、选择操作，然后点击执行')])
  const [mode, setMode] = useState('search')
  const [val, setVal] = useState(13)
  const ctrl = useSteps(Math.max(1, snaps.length), 950)
  const cur = snaps[Math.min(ctrl.step, snaps.length - 1)]
  const lines = mode === 'search' ? codeSearch : mode === 'insert' ? codeInsert : codeDelete

  const run = () => {
    const k = Math.round(val)
    const next = mode === 'search' ? buildSearchSnaps(tree, k)
      : mode === 'insert' ? buildInsertSnaps(tree, k) : buildDeleteSnaps(tree, k)
    setSnaps(next)
    ctrl.reset()
    if (mode !== 'search') {
      const finalTree = next[next.length - 1].tree
      setTree(finalTree ? cloneTree(finalTree) : null)
    }
  }
  const reset = () => {
    const t = initial()
    setTree(t)
    setSnaps([snap(t, 0, '已恢复示例树')])
    ctrl.reset()
  }
  const switchMode = (v: string) => {
    setMode(v)
    setSnaps([snap(tree, 0, `已切换到${v === 'search' ? '查找' : v === 'insert' ? '插入' : '删除'}，请点击执行`)] as Snap[])
    ctrl.reset()
  }

  return (
    <Panel title="BST 操作实验台：查找 / 插入 / 删除" hint="输入键并播放路径" accent="blue">
      <p className="prose">同一条性质贯穿全部操作：比较键后<strong>只沿一个孩子方向下降</strong>。下面的橙色节点是当前比较位置，紫色是已走过的根到该节点路径。</p>
      <Formula tex={String.raw`\forall x:\quad \max T(x.\mathrm{left}) < x.\mathrm{key} < \min T(x.\mathrm{right})`} block
        caption="BST 性质约束的是整棵子树，而不只是左右孩子。" />
      <div className="toggle-row" style={{ marginTop: 10 }}>
        <Toggle options={[
          { label: '查找 Search', value: 'search' },
          { label: '插入 Insert', value: 'insert' },
          { label: '删除 Delete', value: 'delete' },
        ]} value={mode} onChange={switchMode} />
      </div>
      <div className="slider-row">
        <label>键 k =</label>
        <InputNumber min={-99} max={999} value={val} onChange={(v) => setVal(v ?? 0)} />
        <Button type="primary" icon={mode === 'search' ? <Search size={14} />
          : mode === 'insert' ? <Plus size={14} /> : <Trash2 size={14} />} onClick={run}>
          执行{mode === 'search' ? '查找' : mode === 'insert' ? '插入' : '删除'}
        </Button>
        <Button icon={<RotateCcw size={14} />} onClick={reset}>恢复示例树</Button>
      </div>
      <div className="grid-2">
        <div>
          <TreeSvg root={cur.tree} path={cur.path} active={cur.active} done={cur.done} />
          <div className="legend">
            <span><i style={{ background: '#f59e0b' }} /> 当前节点</span>
            <span><i style={{ background: '#6366f1' }} /> 搜索路径</span>
            <span><i style={{ background: '#10b981' }} /> 操作完成</span>
          </div>
        </div>
        <div>
          <PseudoCode lines={lines} active={cur.line}
            title={mode === 'search' ? '伪代码 search(T, k)' : mode === 'insert' ? '伪代码 insert(T, z)' : '伪代码 delete(T, z)'} />
          <StepControls ctrl={ctrl} total={snaps.length} labels={snaps.map((s) => s.desc)} />
          <div className="step-caption">{cur.desc}</div>
        </div>
      </div>
    </Panel>
  )
}

function InorderLab() {
  const tree = useMemo(() => buildFromSeq([15, 6, 18, 3, 7, 17, 20, 2, 4, 13, 9]), [])
  const order = useMemo(() => {
    const o: TreeNode[] = []
    const rec = (n: TreeNode | null) => { if (!n) return; rec(n.left); o.push(n); rec(n.right) }
    rec(tree)
    return o
  }, [tree])
  const ctrl = useSteps(order.length + 1, 850)
  const k = Math.max(0, Math.min(ctrl.step, order.length))
  const visited = order.slice(0, k).map((n) => n.id)
  const active = k < order.length ? order[k].id : null
  const lines: Line[] = [
    { text: 'inorder(x)', indent: 0 },
    { text: 'if x = null: return', indent: 1 },
    { text: 'inorder(x.left)', indent: 1, note: '左子树先来' },
    { text: 'visit(x)  // 输出 x.key', indent: 1, note: '再访问根' },
    { text: 'inorder(x.right)', indent: 1, note: '右子树最后' },
  ]
  return (
    <Panel title="中序遍历：把 BST 读成有序序列" hint="播放访问顺序" accent="green">
      <p className="prose">中序遍历按「左子树 → 根 → 右子树」递归。由于 BST 的整棵左子树键更小、整棵右子树键更大，输出必然递增。</p>
      <div className="grid-2">
        <div>
          <TreeSvg root={tree} path={visited} active={active} done={k >= order.length} />
        </div>
        <div>
          <PseudoCode lines={lines} active={k === 0 ? 0 : 3} title="伪代码 inorder(x)" />
          <StepControls ctrl={ctrl} total={order.length + 1} labels={['开始', ...order.map((n) => `访问 ${n.key}`)]} />
          <DataArray values={order.map((n) => n.key)} highlight={visited.length ? visited.map((_, i) => i) : []}
            sorted={order.map((_, i) => i)} label="中序输出（已访问部分高亮）" />
          <div className="step-caption">已访问 {k} / {order.length} 个节点：{order.slice(0, k).map((n) => n.key).join(', ') || '（尚未开始）'}</div>
        </div>
      </div>
    </Panel>
  )
}

function HeightLab() {
  const [text, setText] = useState('4,2,6,1,3,5,7')
  const seq = useMemo(() => text.split(/[,，\s]+/).map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n)).slice(0, 15), [text])
  const sorted = useMemo(() => [...seq].sort((a, b) => a - b), [seq])
  const tree = useMemo(() => buildFromSeq(seq), [seq])
  const balanced = useMemo(() => buildBalanced(sorted), [sorted])
  const h1 = treeHeight(tree)
  const h2 = treeHeight(balanced)
  return (
    <Panel title="形状由插入顺序决定：链 vs 平衡" hint="修改序列立即重建两棵树" accent="violet">
      <p className="prose">同一组键，不同的插入顺序会给出完全不同的高度。取中点建树可以达到最小高度；升序插入则退化成一条链。</p>
      <div className="slider-row">
        <label>插入序列 =</label>
        <Input value={text} onChange={(e) => setText(e.target.value)} style={{ maxWidth: 300 }} />
      </div>
      <div className="toggle-row" style={{ marginTop: 4 }}>
        {[
          { label: '平衡顺序 4,2,6,1,3,5,7', v: '4,2,6,1,3,5,7' },
          { label: '升序链 1..7', v: '1,2,3,4,5,6,7' },
          { label: '乱序 5,1,7,3,6,2,4', v: '5,1,7,3,6,2,4' },
        ].map((p) => <button key={p.v} className="toggle-btn" onClick={() => setText(p.v)}>{p.label}</button>)}
      </div>
      <Formula tex={String.raw`\lfloor \log_2 n \rfloor \le h \le n-1`} block
        caption="n 个键的 BST：完全树达到下界，链达到上界（h 按边数计）。" />
      <div className="grid-2" style={{ marginTop: 8 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>按输入顺序插入</div>
          <TreeSvg root={tree} />
          <div className="metric-row"><div className="metric"><strong>{h1}</strong><span>树高 h（边数）</span></div></div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>取中点递归建树</div>
          <TreeSvg root={balanced} />
          <div className="metric-row"><div className="metric"><strong>{h2}</strong><span>树高 h（边数）</span></div></div>
        </div>
      </div>
      <Note tone="info">随机排列插入时，期望高度 <Formula tex={String.raw`\mathbb{E}[H_n]=O(\log n)`} />，于是期望操作代价 <Formula tex={String.raw`\mathbb{E}[\mathrm{cost}] \le c(\mathbb{E}[H_n]+1)=O(\log n)`} />。但某个特定顺序仍可能产生 n−1 的高度；最坏情况没有保证。</Note>
    </Panel>
  )
}

export default function L07() {
  return (
    <div>
      <LectureHero number="07" title="二叉搜索树" en="Binary Search Trees · Ordered Keys and Dynamic Updates"
        keywords={['二叉搜索树 BST', '二叉查找树 Binary Search Tree', '插入 Insert', '删除 Delete', '中序遍历 Inorder Traversal', '后继 Successor', '树高 Height', '随机插入 Random Insertion']}
        intro="如果能在链表里也做二分查找会怎样？把每个子问题的中点放到孩子指针后面，就得到二叉搜索树。它把「有序」与「动态更新」结合起来，但性能完全取决于树的高度。" />
      <Section index="01" title="BST 性质：约束整棵子树" en="The binary search tree property">
        <p className="lead">对任意节点 x，其<strong>左子树</strong>的每个键都小于 x.key，<strong>右子树</strong>的每个键都大于 x.key。键互异；每个节点有 key、left、right、parent 四个域；根的父亲为 null。</p>
        <div className="grid-2">
          <Panel title="性质 vs 直觉误区" hint="Property vs Intuition">
            <MiniTable head={['说法', '是否正确', '原因']} rows={[
              ['只看左右孩子满足大小关系就够', '✗', '孙辈可能违反：20 的左孩子 10，10 的右孩子 25 > 20'],
              ['中序序列递增', '✓', '左块 < 根 < 右块，递归成立'],
              ['性质规定了树高', '✗', '链和完全树都满足 BST 性质'],
            ]} />
            <Note tone="warn">验证 BST 必须携带祖先上下界 (lo, hi)：<Formula tex={String.raw`\mathrm{lo} < k < \mathrm{hi}`} />，每层递归收紧一侧边界，时间与中序遍历同阶 Θ(n)。</Note>
          </Panel>
          <Panel title="有序视角" hint="Ordered view">
            <p className="prose">中序输出示例树：<strong>2, 3, 4, 6, 7, 9, 13, 15, 17, 18, 20</strong>。一棵子树的中序访问是一个<strong>连续区块</strong>，所以区间外的键只能整体在它之前或之后。</p>
            <Formula tex={String.raw`\underbrace{2,3,4,6,7,9,13}_{T(6)},\ 15,\ 17,18,20`} block caption="子树 T(6) 占据有序序列中的连续一段。" />
          </Panel>
        </div>
      </Section>
      <Section index="02" title="查找、插入与删除：一次下降" en="Search, insert and delete along one path">
        <BstLab />
        <Note tone="info"><Formula tex={String.raw`O(h+1)`} /> 是 search / minimum / maximum / successor / insert 的共同代价：一条路径上至多 h+1 个节点，每个节点只做 O(1) 工作。删除若只给键，先查找再拼接，仍是 O(h+1)。</Note>
      </Section>
      <Section index="03" title="中序遍历与后继" en="Inorder traversal and successor">
        <InorderLab />
        <MiniTable head={['情形', '后继 successor(x)', '前驱 predecessor(x)']} rows={[
          ['有对应子树', 'minimum(x.right)', 'maximum(x.left)'],
          ['无对应子树', '向上走到第一次「从左孩子上来」的祖先', '向上走到第一次「从右孩子上来」的祖先'],
          ['极端键', '最大键的后继为 null', '最小键的前驱为 null'],
        ]} />
      </Section>
      <Section index="04" title="插入顺序决定树高" en="Insertion order determines the shape">
        <HeightLab />
      </Section>
      <Section index="05" title="操作代价与构造" en="Costs and construction">
        <MiniTable head={['操作', '工作量', '代价']} rows={[
          ['查找 Search', '比较一次，沿一个孩子下降', 'O(h+1)'],
          ['最小 / 最大', '只沿 left / right 指针', 'O(h+1)'],
          ['后继 / 前驱', '一次向下或向上路径', 'O(h+1)'],
          ['插入 Insert', '搜索路径 + O(1) 链接更新', 'O(h+1)'],
          ['删除 Delete', '定位 y + splice；不改整棵子树', 'O(h+1)'],
          ['有序数组 → 平衡 BST', 'T(n)=T(a)+T(b)+Θ(1)', 'Θ(n)'],
          ['有序链表 → 平衡 BST', '中点扫描 T(n)=T(a)+T(b)+Θ(n)', 'Θ(n log n)'],
        ]} />
        <Note tone="info">有序数组用「取中点递归」构造只需 Θ(n)；有序链表若每次扫描中点要 Θ(n log n)，改用共享指针的中序构造可降到 Θ(n)。线性构造出的平衡树，仍可能在后续普通插入/删除后失去平衡——这正是第 8 讲平衡树的动机。</Note>
      </Section>
      <Section index="06" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz question="删除一个有两个孩子的节点时，为什么选择后继 y = minimum(z.right)？"
            options={['因为 y 一定没有左孩子，摘除它至多处理一个孩子', '因为 y 一定是根', '因为 y 一定大于所有键', '因为这样能减少树的节点总数']}
            answer={0} explanation="右子树最小键没有左孩子；把 y.key 复制到 z 后，摘除 y 退化为「至多一个孩子」的情形，且替换键仍满足 BST 顺序。" />
          <Quiz question="关于 BST 的高度，下列说法正确的是？"
            options={['BST 性质保证 h = ⌊log₂ n⌋', '任意插入顺序都能得到 O(log n) 高度', '随机排列插入的期望高度为 O(log n)，但单次顺序仍可能是 n−1', '高度与操作代价无关']}
            answer={2} explanation="期望是对插入顺序取的；完全树达到下界，升序插入得到链（h = n−1）。" />
        </div>
      </Section>
    </div>
  )
}
