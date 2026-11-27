import { useMemo, useState } from 'react'
import { Button, Input, InputNumber } from 'antd'
import { RotateCcw, Shuffle } from 'lucide-react'
import {
  Formula, LectureHero, Section, Panel, Note, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable, DataArray, Toggle,
} from '../../components/Teach'

type Line = { text: string; indent?: number; note?: string }
type CaseKey = 'LL' | 'LR' | 'RL' | 'RR'

interface AVLNode {
  key: number
  left: AVLNode | null
  right: AVLNode | null
  parent: AVLNode | null
  height: number
  id: number
}

let uid = 1
function node(key: number): AVLNode {
  return { key, left: null, right: null, parent: null, height: 0, id: uid++ }
}
function h(n: AVLNode | null): number { return n ? n.height : -1 }
function refresh(n: AVLNode): void { n.height = 1 + Math.max(h(n.left), h(n.right)) }
function balance(n: AVLNode): number { return h(n.left) - h(n.right) }
function refreshAll(n: AVLNode | null): void {
  if (!n) return
  refreshAll(n.left); refreshAll(n.right); refresh(n)
}
function cloneAVL(n: AVLNode | null): AVLNode | null {
  if (!n) return null
  const c = node(n.key)
  c.id = n.id
  c.height = n.height
  c.left = cloneAVL(n.left)
  c.right = cloneAVL(n.right)
  if (c.left) c.left.parent = c
  if (c.right) c.right.parent = c
  return c
}
function pathToId(root: AVLNode | null, id: number): number[] {
  const out: number[] = []
  const rec = (n: AVLNode | null): boolean => {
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
function replaceRoot(root: AVLNode | null, x: AVLNode, y: AVLNode | null): AVLNode | null {
  const p = x.parent
  if (!p) return y
  if (p.left === x) p.left = y
  else p.right = y
  if (y) y.parent = p
  return root
}
function rotateRight(root: AVLNode | null, x: AVLNode): AVLNode | null {
  const y = x.left as AVLNode
  const newRoot = replaceRoot(root, x, y)
  x.left = y.right
  if (x.left) x.left.parent = x
  y.right = x
  x.parent = y
  refresh(x); refresh(y)
  return newRoot
}
function rotateLeft(root: AVLNode | null, x: AVLNode): AVLNode | null {
  const y = x.right as AVLNode
  const newRoot = replaceRoot(root, x, y)
  x.right = y.left
  if (x.right) x.right.parent = x
  y.left = x
  x.parent = y
  refresh(x); refresh(y)
  return newRoot
}
function rebalance(root: AVLNode | null, x: AVLNode): {
  root: AVLNode | null; u: AVLNode; caseName: string; rotations: number
} {
  refresh(x)
  const b = balance(x)
  if (b === 2) {
    let caseName = 'LL'
    if (balance(x.left as AVLNode) < 0) {
      root = rotateLeft(root, x.left as AVLNode)
      caseName = 'LR'
    }
    root = rotateRight(root, x)
    return { root, u: x.parent as AVLNode, caseName, rotations: caseName === 'LR' ? 2 : 1 }
  }
  if (b === -2) {
    let caseName = 'RR'
    if (balance(x.right as AVLNode) > 0) {
      root = rotateRight(root, x.right as AVLNode)
      caseName = 'RL'
    }
    root = rotateLeft(root, x)
    return { root, u: x.parent as AVLNode, caseName, rotations: caseName === 'RL' ? 2 : 1 }
  }
  return { root, u: x, caseName: '—', rotations: 0 }
}
function bstInsertRaw(root: AVLNode | null, key: number): AVLNode | null {
  if (!root) return node(key)
  let x = root
  while (true) {
    if (key === x.key) return root
    if (key < x.key) {
      if (x.left) { x = x.left; continue }
      const n = node(key); n.parent = x; x.left = n; return root
    }
    if (x.right) { x = x.right; continue }
    const n = node(key); n.parent = x; x.right = n; return root
  }
}

interface AvlSnap {
  tree: AVLNode | null
  active: number | null
  path: number[]
  line: number
  desc: string
  caseName: string
  rotations: number
  done?: boolean
}
const mk = (tree: AVLNode | null, line: number, desc: string,
  active: number | null = null, path: number[] = [], caseName = '—', rotations = 0, done = false): AvlSnap => {
  const t = cloneAVL(tree)
  refreshAll(t)
  return { tree: t, line, desc, active, path, caseName, rotations, done }
}

function insertSnaps(root: AVLNode | null, key: number): { snaps: AvlSnap[]; root: AVLNode | null } {
  const work = cloneAVL(root)
  const out: AvlSnap[] = []
  if (!work) {
    const n = node(key)
    return { snaps: [mk(n, 1, `空树：${key} 成为根，height = 0`, n.id, [n.id], '—', 0, true)], root: n }
  }
  let x: AVLNode = work
  const path: number[] = []
  let fresh: AVLNode | null = null
  while (true) {
    path.push(x.id)
    if (key === x.key) {
      out.push(mk(work, 1, `键 ${key} 已存在，AVL 键互异`, x.id, [...path], '—', 0, true))
      return { snaps: out, root: work }
    }
    if (key < x.key) {
      if (x.left) { x = x.left; continue }
      fresh = node(key); fresh.parent = x; x.left = fresh
      path.push(fresh.id)
      out.push(mk(work, 1, `BST 下降：把 ${key} 挂为 ${x.key} 的左孩子`, fresh.id, [...path]))
      break
    }
    if (x.right) { x = x.right; continue }
    fresh = node(key); fresh.parent = x; x.right = fresh
    path.push(fresh.id)
    out.push(mk(work, 1, `BST 下降：把 ${key} 挂为 ${x.key} 的右孩子`, fresh.id, [...path]))
    break
  }
  let cur: AVLNode | null = (fresh as AVLNode).parent
  let root2: AVLNode | null = work
  out.push(mk(work, 2, `从新叶的父节点 ${cur?.key ?? '—'} 开始向上回溯`, cur?.id ?? null, [...path]))
  let lastCase = '—'
  while (cur) {
    const oldH = cur.height
    const r = rebalance(root2, cur)
    root2 = r.root
    if (r.caseName !== '—') lastCase = r.caseName
    out.push(mk(root2, 4,
      r.caseName === '—'
        ? `祖先 ${cur.key} 仍平衡：bf = ${balance(cur)}，height = ${cur.height}`
        : `祖先 ${cur.key} 失衡：${r.caseName} 修复，旋转 ${r.rotations} 次`,
      r.u.id, pathToId(root2, r.u.id), r.caseName, r.rotations))
    if (r.u.height === oldH) {
      out.push(mk(root2, 5, `修复后高度仍为 ${oldH}，更高祖先无变化，停止`, r.u.id,
        pathToId(root2, r.u.id), lastCase, 0, true))
      return { snaps: out, root: root2 }
    }
    cur = r.u.parent
  }
  out.push(mk(root2, 7, `回溯到根，插入 ${key} 完成；最近修复：${lastCase}`, null, [], lastCase, 0, true))
  return { snaps: out, root: root2 }
}

function buildSequenceSnaps(seq: number[]): AvlSnap[] {
  let root: AVLNode | null = null
  const all: AvlSnap[] = [mk(null, 0, '空树：等待插入第一个键', null, [], '—', 0, true)]
  for (const k of seq) {
    const r = insertSnaps(root, k)
    all.push(...r.snaps)
    root = r.root
  }
  return all
}

function buildCaseSnaps(caseKey: CaseKey, a: number, b: number, c: number): AvlSnap[] {
  const nums = [a, b, c].sort((x, y) => x - y)
  const [p, q, r] = nums
  const order: number[] = caseKey === 'LL' ? [r, q, p]
    : caseKey === 'LR' ? [r, p, q]
      : caseKey === 'RL' ? [p, r, q] : [p, q, r]
  let root: AVLNode | null = null
  for (const k of order) root = bstInsertRaw(root, k)
  let work = cloneAVL(root)
  refreshAll(work)
  const x = work as AVLNode
  const out: AvlSnap[] = [mk(work, 0, `按 ${order.join(' → ')} 做普通 BST 插入`, null, [], '—', 0)]
  out.push(mk(work, 1, `最低失衡祖先 x = ${x.key}，bf(x) = ${balance(x)}`, x.id, [x.id], caseKey))
  if (caseKey === 'LL') {
    work = rotateRight(work, x)
    out.push(mk(work, 5, 'LL：在 x 处右旋，提升左孩子', x.parent?.id ?? null, [], caseKey, 1, true))
  } else if (caseKey === 'RR') {
    work = rotateLeft(work, x)
    out.push(mk(work, 5, 'RR：在 x 处左旋，提升右孩子', x.parent?.id ?? null, [], caseKey, 1, true))
  } else if (caseKey === 'LR') {
    const y = x.left as AVLNode
    work = rotateLeft(work, y)
    out.push(mk(work, 3, `LR 第一步：在 ${y.key} 处左旋`, x.id, [x.id], caseKey, 1))
    work = rotateRight(work, x)
    out.push(mk(work, 5, `LR 第二步：在 ${x.key} 处右旋，新根 ${x.parent?.key}`, x.parent?.id ?? null, [], caseKey, 1, true))
  } else {
    const y = x.right as AVLNode
    work = rotateRight(work, y)
    out.push(mk(work, 3, `RL 第一步：在 ${y.key} 处右旋`, x.id, [x.id], caseKey, 1))
    work = rotateLeft(work, x)
    out.push(mk(work, 5, `RL 第二步：在 ${x.key} 处左旋，新根 ${x.parent?.key}`, x.parent?.id ?? null, [], caseKey, 1, true))
  }
  return out
}

function TreeSvg({ root, path = [], active = null, done = false }: {
  root: AVLNode | null; path?: number[]; active?: number | null; done?: boolean
}) {
  const nodes: AVLNode[] = []
  const collect = (n: AVLNode | null) => { if (!n) return; nodes.push(n); collect(n.left); collect(n.right) }
  collect(root)
  const pos = new Map<number, { x: number; y: number; key: number; b: number; ht: number }>()
  let idx = 0
  let maxDepth = 0
  const walk = (n: AVLNode | null, depth: number): void => {
    if (!n) return
    walk(n.left, depth + 1)
    pos.set(n.id, { x: 52 + idx++ * 68, y: 42 + depth * 64, key: n.key, b: balance(n), ht: n.height })
    if (depth > maxDepth) maxDepth = depth
    walk(n.right, depth + 1)
  }
  walk(root, 0)
  const width = Math.max(440, idx * 68 + 80)
  const height = 42 + maxDepth * 64 + 62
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
              <circle cx={p.x} cy={p.y} r="22" fill={fill}
                stroke={isActive ? (done ? '#047857' : '#b45309') : '#94a3b8'} strokeWidth="2" />
              <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize="14" fontWeight="700"
                fill={isActive || onPath ? '#fff' : '#16213b'}>{n.key}</text>
              <text x={p.x - 24} y={p.y - 18} textAnchor="middle" fontSize="10" fill="#64748b">h{p.ht}</text>
              <text x={p.x + 24} y={p.y - 18} textAnchor="middle" fontSize="10"
                fill={Math.abs(p.b) > 1 ? '#e11d48' : '#64748b'}>bf{p.b > 0 ? '+' : ''}{p.b}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

const codeRotate: Line[] = [
  { text: 'rotateRight(T, x)', indent: 0 },
  { text: 'y ← x.left   // x.left 非空', indent: 1 },
  { text: 'replaceRoot(T, x, y)', indent: 1 },
  { text: 'x.left ← y.right;  fix parent', indent: 1 },
  { text: 'y.right ← x;  x.parent ← y', indent: 1 },
  { text: 'refresh(x);  refresh(y)', indent: 1, note: '先降级节点，后升级节点' },
  { text: 'return y', indent: 1, note: '返回新的局部根' },
]
const codeInsert: Line[] = [
  { text: 'insert(T, k)', indent: 0 },
  { text: 'z ← bstInsert(T, k);  z.height ← 0', indent: 1 },
  { text: 'x ← z.parent', indent: 1 },
  { text: 'while x ≠ null do', indent: 1 },
  { text: 'old ← x.height;  u ← rebalance(T, x)', indent: 2, note: 'LL / LR / RL / RR' },
  { text: 'if u.height = old: return z', indent: 2, note: '高度不变即可停止' },
  { text: 'x ← u.parent', indent: 2, note: '旋转后沿新根继续' },
  { text: 'return z', indent: 1 },
]
const codeRebalance: Line[] = [
  { text: 'rebalance(T, x)', indent: 0 },
  { text: 'refresh(x)', indent: 1 },
  { text: 'if bf(x) = +2:', indent: 1 },
  { text: 'if bf(x.left) < 0: rotateLeft(T, x.left)', indent: 2, note: 'LR' },
  { text: 'return rotateRight(T, x)', indent: 2, note: 'LL / LR 收尾' },
  { text: 'if bf(x) = −2:', indent: 1 },
  { text: 'if bf(x.right) > 0: rotateRight(T, x.right)', indent: 2, note: 'RL' },
  { text: 'return rotateLeft(T, x)', indent: 2, note: 'RR / RL 收尾' },
  { text: 'return x', indent: 1, note: '本来平衡' },
]

function RotationLab() {
  const [caseKey, setCaseKey] = useState<CaseKey>('LL')
  const [a, setA] = useState(10)
  const [b, setB] = useState(20)
  const [c, setC] = useState(30)
  const snaps = useMemo(() => buildCaseSnaps(caseKey, a, b, c), [caseKey, a, b, c])
  const ctrl = useSteps(snaps.length, 1000)
  const cur = snaps[Math.min(ctrl.step, snaps.length - 1)]
  const before = snaps[0]
  const after = snaps[snaps.length - 1]
  const bh = before.tree?.height ?? -1
  const ah = after.tree?.height ?? -1

  return (
    <Panel title="四种失衡的旋转实验" hint="切换 LL / LR / RL / RR" accent="amber">
      <p className="prose">输入三个递增的键 a &lt; b &lt; c，选择插入模式，观察「只做 BST 插入」与「AVL 修复后」的形状与高度差异。节点旁标注 <code>h</code>（子树高度）与 <code>bf</code>（平衡因子）。</p>
      <div className="toggle-row">
        <Toggle options={[
          { label: 'LL（右旋）', value: 'LL' }, { label: 'LR（左→右）', value: 'LR' },
          { label: 'RL（右→左）', value: 'RL' }, { label: 'RR（左旋）', value: 'RR' },
        ]} value={caseKey} onChange={(v) => { setCaseKey(v as CaseKey); ctrl.reset() }} />
      </div>
      <div className="slider-row">
        <label>a =</label><InputNumber min={-99} max={999} value={a} onChange={(v) => setA(v ?? 0)} />
        <label>b =</label><InputNumber min={-99} max={999} value={b} onChange={(v) => setB(v ?? 0)} />
        <label>c =</label><InputNumber min={-99} max={999} value={c} onChange={(v) => setC(v ?? 0)} />
        <Button icon={<Shuffle size={14} />} onClick={() => { setA(10); setB(20); setC(30); ctrl.reset() }}>示例 10/20/30</Button>
      </div>
      <Formula tex={String.raw`\mathrm{inorder}: A,\ y,\ B,\ x,\ C\quad (\text{旋转前后完全相同})`} block
        caption="旋转只改局部指针，中序序列不变，因此 BST 顺序保持。" />
      <div className="grid-2">
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>当前步骤</div>
          <TreeSvg root={cur.tree} path={cur.path} active={cur.active} done={cur.done} />
          <div className="legend">
            <span><i style={{ background: '#f59e0b' }} /> 失衡 / 旋转位置</span>
            <span><i style={{ background: '#10b981' }} /> 修复完成</span>
            <span><i style={{ background: '#fff', border: '1px solid #94a3b8' }} /> 普通节点</span>
          </div>
        </div>
        <div>
          <PseudoCode lines={codeRotate} active={cur.line >= 3 ? Math.min(cur.line, 6) : cur.line}
            title="伪代码 rotateRight / rotateLeft" />
          <StepControls ctrl={ctrl} total={snaps.length} labels={snaps.map((s) => s.desc)} />
          <div className="step-caption">{cur.desc}</div>
        </div>
      </div>
      <div className="grid-2" style={{ marginTop: 12 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>普通 BST（不修复）· 高 {bh}</div>
          <TreeSvg root={before.tree} />
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>AVL 修复后 · 高 {ah}</div>
          <TreeSvg root={after.tree} />
        </div>
      </div>
      <Note tone="info">LL 与 RR 用一次单旋；LR 与 RL 需要先旋「内侧孩子」把折线拉直，再对失衡祖先单旋，共两次旋转。</Note>
    </Panel>
  )
}

function AvlInsertLab() {
  const [text, setText] = useState('100,56,3,8,10,30,40,50,25,46')
  const seq = useMemo(() => text.split(/[,，\s]+/).map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n)).slice(0, 16), [text])
  const snaps = useMemo(() => buildSequenceSnaps(seq), [seq])
  const ctrl = useSteps(snaps.length, 900)
  const cur = snaps[Math.min(ctrl.step, snaps.length - 1)]
  const rotations = snaps.slice(0, ctrl.step + 1).reduce((s, x) => s + x.rotations, 0)
  const cases = snaps.slice(0, ctrl.step + 1).map((s) => s.caseName).filter((c) => c !== '—')
  const lastCase = cases.length ? cases[cases.length - 1] : '—'
  const reset = () => { setText('100,56,3,8,10,30,40,50,25,46'); ctrl.reset() }

  return (
    <Panel title="AVL 插入序列播放器" hint="练习：100, 56, 3, 8, 10, 30, 40, 50, 25, 46" accent="blue">
      <p className="prose">每次插入先按 BST 规则挂成叶子，再从新叶父节点向上回溯：刷新高度、判断失衡、按 LL/LR/RL/RR 修复；局部高度不变就停止。</p>
      <div className="slider-row">
        <label>插入序列 =</label>
        <Input value={text} onChange={(e) => { setText(e.target.value); ctrl.reset() }} style={{ maxWidth: 340 }} />
        <Button icon={<RotateCcw size={14} />} onClick={reset}>恢复练习序列</Button>
      </div>
      <DataArray values={seq.slice(0, Math.min(seq.length, Math.max(1, ctrl.step)))} label="已插入的键（依次为输入顺序）" />
      <div className="grid-2" style={{ marginTop: 8 }}>
        <div>
          <TreeSvg root={cur.tree} path={cur.path} active={cur.active} done={cur.done} />
          <div className="metric-row">
            <div className="metric"><strong>{cur.tree?.height ?? -1}</strong><span>当前树高 h</span></div>
            <div className="metric"><strong>{rotations}</strong><span>累计旋转次数</span></div>
            <div className="metric"><strong>{lastCase}</strong><span>最近修复类型</span></div>
          </div>
        </div>
        <div>
          <PseudoCode lines={codeInsert} active={cur.line} title="伪代码 AVL insert(T, k)" />
          <StepControls ctrl={ctrl} total={snaps.length} labels={snaps.map((s) => s.desc)} />
          <div className="step-caption">{cur.desc}</div>
        </div>
      </div>
      <Note tone="success">插入时只需修复<strong>一个</strong>最低失衡祖先：单旋/双旋把子树高度恢复到插入前的高度，更高祖先不再变化。这是插入最多做 2 次旋转的原因。</Note>
    </Panel>
  )
}

export default function L08() {
  return (
    <div>
      <LectureHero number="08" title="平衡树" en="Balanced Trees · Maintaining Short Search Paths"
        keywords={['平衡树 Balanced Tree', 'AVL 树 AVL Tree', '平衡因子 Balance Factor', '旋转 Rotation', 'LL / LR / RL / RR', '树高 Height', '斐波那契 Fibonacci', '最坏情况 Worst Case']}
        intro="普通 BST 的查找路径可能退化成链。AVL 树在每个节点维持左右子树高度差不超过 1，用局部旋转保持全局高度对数，从而让查找、插入、删除都有最坏情况 O(log n) 的保证。" />
      <Section index="01" title="为什么必须维持平衡" en="Why balance is required">
        <p className="lead">路径操作的代价是 <strong>O(h+1)</strong>。七个键可以排成高度 2 的树，也可以排成高度 6 的链。BST 插入保证键有序，却不控制高度；AVL 条件补上这一缺口。</p>
        <div className="grid-2">
          <Panel title="AVL 条件" hint="Adelson-Velskii & Landis, 1962">
            <Formula tex={String.raw`|h_L-h_R|\le 1,\qquad \mathrm{bf}(x)=h_L-h_R\in\{-1,0,1\}`} block
              caption="高度按边数计：空子树 −1，叶子 0；bf > 0 表示左子树更高。" />
            <p className="prose">每个节点的平衡因子只能是 −1、0、+1。插入或删除后若出现 |bf| = 2，必须通过旋转恢复，同时保持 BST 顺序。</p>
          </Panel>
          <Panel title="高度为什么是对数级" hint="Minimum-size recurrence">
            <Formula tex={String.raw`N(-1)=0,\ N(0)=1,\ N(h)=1+N(h-1)+N(h-2)=F_{h+3}-1`} block />
            <MiniTable head={['h', '−1', '0', '1', '2', '3', '4', '5', '6', '7']}
              rows={[['N(h)', '0', '1', '2', '4', '7', '12', '20', '33', '54']]} caption="高度 h 的 AVL 树所需的最少节点数" />
            <Formula tex={String.raw`n\ge N(h)\ge \phi^{h}\ \Longrightarrow\ h\le \frac{\log_2 n}{\log_2\phi}=O(\log n),\quad \phi=\frac{1+\sqrt5}{2}`} block
              caption="归纳证明 N(h) ≥ φʰ；于是 n 个键的 AVL 树高度至多约 1.44 log₂ n。" />
          </Panel>
        </div>
        <Note tone="info">2000 个键：N(14)=1596 ≤ 2000 &lt; N(15)=2583，所以高度最多 14，查找至多访问 15 个存储节点。</Note>
      </Section>
      <Section index="02" title="旋转：在不改顺序的前提下改形状" en="Rotations preserve order">
        <RotationLab />
      </Section>
      <Section index="03" title="插入后的修复策略" en="Repair after insertion">
        <div className="grid-2">
          <Panel title="四种情形的选择规则" hint="Read the first two edges">
            <MiniTable head={['情形', '前两条边', '(bf(x), bf(y))', '修复动作']} rows={[
              ['LL', '左 → 左', '(+2, +1)', '在 x 处右旋'],
              ['LR', '左 → 右', '(+2, −1)', '先在 y 处左旋，再在 x 处右旋'],
              ['RL', '右 → 左', '(−2, +1)', '先在 y 处右旋，再在 x 处左旋'],
              ['RR', '右 → 右', '(−2, −1)', '在 x 处左旋'],
            ]} />
            <Note tone="warn">x 是<strong>最低</strong>失衡祖先，因此较重孩子 y 的 bf 只能是 ±1（插入情形），不会出现 ±2。</Note>
            <PseudoCode lines={codeRebalance} title="伪代码 rebalance(T, x)" />
          </Panel>
          <Panel title="高度Stored 与向上终止" hint="Stopping condition">
            <p className="prose">每个节点存 height 而非深度，刷新 <Formula tex={String.raw`x.\mathrm{height}=1+\max\{h_L,h_R\}`} /> 只需 O(1)。修复后若局部高度等于插入前的 old，更高祖先看不到变化，立即停止。</p>
            <MiniTable head={['位置', '处理', '下一步']} rows={[
              ['失衡', '按 LL/LR/RL/RR 修复，更新高度', '停止'],
              ['平衡但变高', '高度增加 1', '检查父节点'],
              ['平衡且高度不变', '无变化', '停止'],
            ]} />
            <Formula tex={String.raw`\text{LL: }t+3\ \xrightarrow{\text{右旋}}\ t+2=\text{原高度}`} block caption="单旋把子树高度恢复到插入前的 t+2。" />
          </Panel>
        </div>
      </Section>
      <Section index="04" title="完整的 AVL 插入过程" en="AVL insertion in action">
        <AvlInsertLab />
      </Section>
      <Section index="05" title="删除与复杂度" en="Deletion and worst-case costs">
        <p className="lead">删除先做 BST 的「复制 + 拼接」，再从被摘除节点的<strong>旧父节点</strong>向上修复。与插入不同，修复后子树高度可能减少 1，因此可能需要沿祖先链多次修复；当较重孩子的 bf = 0 时，单旋即可。</p>
        <div className="grid-2">
          <Panel title="删除的旋转规则" hint="rebalance table">
            <MiniTable head={['bf(x)', 'bf(y)', '动作']} rows={[
              ['−1, 0, +1', '—', '不旋转，局部根保持 x'],
              ['+2', '≥ 0', '在 x 处右旋'],
              ['+2', '< 0', '先在 y 左旋，再在 x 右旋'],
              ['−2', '≤ 0', '在 x 处左旋'],
              ['−2', '> 0', '先在 y 右旋，再在 x 左旋'],
            ]} />
            <PseudoCode lines={[
              { text: 'x ← p   // 被摘除节点的旧父节点', indent: 0 },
              { text: 'while x ≠ null do', indent: 0 },
              { text: 'old ← x.height;  u ← rebalance(T, x)', indent: 1 },
              { text: 'if u.height = old: return', indent: 1, note: '高度不变才停止' },
              { text: 'x ← u.parent', indent: 1, note: '旋转后沿新根继续' },
            ]} title="伪代码 删除后的向上修复" />
          </Panel>
          <Panel title="最坏情况代价" hint="Worst-case bounds">
            <MiniTable head={['操作', '路径工作', '旋转次数']} rows={[
              ['查找 Search', 'O(log(n+1))', '0'],
              ['插入 Insert', 'O(log(n+1))', '最多 2 次'],
              ['删除 Delete', 'O(log(n+1))', 'O(log(n+1))'],
            ]} />
            <Note tone="success">空间：Θ(n) 存储节点；用 parent 指针的迭代算法只需 O(1) 额外工作空间。三种操作在每次更新后都保持对数最坏情况。</Note>
          </Panel>
        </div>
      </Section>
      <Section index="06" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz question="插入后 bf(x) = +2 且 bf(x.left) = −1，应采取哪种修复？"
            options={['在 x 处右旋（LL）', '先在 x.left 处左旋，再在 x 处右旋（LR）', '在 x 处左旋（RR）', '不需要旋转']}
            answer={1} explanation="左孩子是右重（bf = −1），说明增长来自内侧：先左旋把折线拉直，再对 x 右旋。" />
          <Quiz question="为什么插入修复后一旦 u.height = old 就可以停止？"
            options={['因为树已经变成完全二叉树', '因为更高祖先看不到子树高度变化，它们的平衡与高度都不受影响', '因为旋转次数已用完', '因为父指针被清空']}
            answer={1} explanation="插入的单旋/双旋会把局部高度恢复到插入前；确认这一点后，更高祖先无需继续检查。" />
        </div>
      </Section>
    </div>
  )
}
