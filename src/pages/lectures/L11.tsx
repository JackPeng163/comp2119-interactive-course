import { useMemo, useState } from 'react'
import { Button, Input, InputNumber } from 'antd'
import { motion } from 'motion/react'
import { ArrowRightLeft, RotateCcw } from 'lucide-react'
import {
  LectureHero, Section, Panel, Note, Formula, Quiz, StepControls,
  PseudoCode, useSteps, MiniTable, DataArray, Toggle,
} from '../../components/Teach'

type WeightItem = { symbol: string; weight: number }

interface HNode {
  id: number
  symbol: string | null
  weight: number
  left: HNode | null
  right: HNode | null
}

interface HeapItem { id: number; label: string; weight: number }

interface Frame {
  heap: HeapItem[]
  focusIds: number[]
  createdIds: number[]
  cost: number
  note: string
  activeLine: number
  merged?: { a: string; b: string; sum: number }
}

const TREE_W = 660

const PRESETS: Record<string, WeightItem[]> = {
  weights: [3, 5, 9, 14, 16, 35].map((w, i) => ({ symbol: String.fromCharCode(65 + i), weight: w })),
  tennis: [
    { symbol: 'E', weight: 1 }, { symbol: 'T', weight: 1 }, { symbol: 'N', weight: 2 },
    { symbol: 'I', weight: 1 }, { symbol: 'S', weight: 1 },
  ],
  skew: [
    { symbol: 'A', weight: 45 }, { symbol: 'B', weight: 13 }, { symbol: 'C', weight: 12 },
    { symbol: 'D', weight: 16 }, { symbol: 'E', weight: 9 }, { symbol: 'F', weight: 5 },
  ],
}

const labelOf = (n: HNode) => n.symbol ?? `w=${n.weight}`

function collectIds(roots: HNode[]): number[] {
  const ids: number[] = []
  const walk = (n: HNode | null) => {
    if (!n) return
    ids.push(n.id)
    walk(n.left)
    walk(n.right)
  }
  roots.forEach(walk)
  return ids
}

function buildHuffman(items: WeightItem[]) {
  let nextId = 0
  let heap: HNode[] = items.map((it) => ({
    id: nextId++, symbol: it.symbol, weight: it.weight, left: null, right: null,
  }))
  const snapshot = (): HeapItem[] => [...heap]
    .sort((a, b) => a.weight - b.weight || a.id - b.id)
    .map((n) => ({ id: n.id, label: labelOf(n), weight: n.weight }))
  const frames: Frame[] = []
  let cost = 0

  frames.push({
    heap: snapshot(), focusIds: [], createdIds: collectIds(heap), cost,
    note: '把每个符号当成一棵单节点树，插入按权排序的最小堆。', activeLine: 2,
  })

  while (heap.length > 1) {
    heap.sort((a, b) => a.weight - b.weight || a.id - b.id)
    const a = heap.shift()!
    const b = heap.shift()!
    frames.push({
      heap: snapshot(), focusIds: [a.id, b.id], createdIds: [...collectIds(heap), a.id, b.id],
      cost, note: `DeleteMin 两次，取出最轻的两棵树：${labelOf(a)}（${a.weight}）与 ${labelOf(b)}（${b.weight}）。`,
      activeLine: 4,
    })
    const merged: HNode = {
      id: nextId++, symbol: null, weight: a.weight + b.weight, left: a, right: b,
    }
    cost += merged.weight
    heap.push(merged)
    frames.push({
      heap: snapshot(), focusIds: [merged.id], createdIds: collectIds(heap), cost,
      note: `合并成新根 ${merged.weight} = ${a.weight} + ${b.weight}：左孩子边标 0，右孩子边标 1；代价累计 +${merged.weight}。`,
      activeLine: 5, merged: { a: labelOf(a), b: labelOf(b), sum: merged.weight },
    })
    frames.push({
      heap: snapshot(), focusIds: [merged.id], createdIds: collectIds(heap), cost,
      note: `把新树放回堆中，堆里还剩 ${heap.length} 棵；堆的总权保持不变。`,
      activeLine: 6,
    })
  }

  const root = heap[0] ?? null
  frames.push({
    heap: snapshot(), focusIds: root ? [root.id] : [], createdIds: collectIds(root ? [root] : []), cost,
    note: '堆中只剩一棵树——它就是哈夫曼树，所有内部权之和即最小代价 C(T)。', activeLine: 7,
  })

  const codes: Record<string, string> = {}
  const walkCodes = (n: HNode | null, prefix: string) => {
    if (!n) return
    if (n.symbol !== null) {
      codes[n.symbol] = prefix || '0'
      return
    }
    walkCodes(n.left, prefix + '0')
    walkCodes(n.right, prefix + '1')
  }
  walkCodes(root, '')

  return { root, frames, codes, cost, totalWeight: items.reduce((s, x) => s + x.weight, 0) }
}

function treeLayout(root: HNode | null) {
  const countLeaves = (n: HNode | null): number => {
    if (!n) return 0
    if (!n.left && !n.right) return 1
    return countLeaves(n.left) + countLeaves(n.right)
  }
  const leaves = Math.max(1, countLeaves(root))
  const nodes: { n: HNode; x: number; y: number }[] = []
  const edges: { p: HNode; c: HNode; bit: string }[] = []
  let i = 0
  let maxDepth = 0
  const walk = (n: HNode | null, depth: number): number => {
    if (!n) return 0
    maxDepth = Math.max(maxDepth, depth)
    const y = 32 + depth * 54
    if (!n.left && !n.right) {
      const x = 42 + (i + 0.5) * ((TREE_W - 84) / leaves)
      i += 1
      nodes.push({ n, x, y })
      return x
    }
    const lx = walk(n.left, depth + 1)
    const rx = walk(n.right, depth + 1)
    const x = (lx + rx) / 2
    nodes.push({ n, x, y })
    edges.push({ p: n, c: n.left!, bit: '0' }, { p: n, c: n.right!, bit: '1' })
    return x
  }
  walk(root, 0)
  return { nodes, edges, maxDepth, leaves }
}

function TreeView({ root, frame }: { root: HNode | null; frame: Frame }) {
  const { nodes, edges, maxDepth } = useMemo(() => treeLayout(root), [root])
  const created = new Set(frame.createdIds)
  const focus = new Set(frame.focusIds)
  const height = Math.max(170, 46 + (maxDepth + 1) * 54)
  return (
    <div className="svg-stage">
      <svg width={TREE_W} height={height} viewBox={`0 0 ${TREE_W} ${height}`}
        style={{ maxWidth: '100%', height: 'auto' }}>
        {edges.map(({ p, c, bit }) => {
          const pp = nodes.find((x) => x.n.id === p.id)!
          const cp = nodes.find((x) => x.n.id === c.id)!
          const shown = created.has(p.id) && created.has(c.id)
          const hot = focus.has(p.id) || focus.has(c.id)
          const mx = (pp.x + cp.x) / 2
          const my = (pp.y + cp.y) / 2
          return (
            <g key={`${p.id}-${c.id}`} opacity={shown ? 1 : 0.16}>
              <line x1={pp.x} y1={pp.y} x2={cp.x} y2={cp.y}
                stroke={hot ? '#f59e0b' : '#94a3b8'} strokeWidth={hot ? 3.5 : 2} />
              <rect x={mx - 8} y={my - 9} width={16} height={16} rx={4}
                fill={hot ? '#fef3c7' : '#eef2ff'} />
              <text x={mx} y={my + 3} textAnchor="middle" fontSize="11" fontWeight="700"
                fill={hot ? '#b45309' : '#4f46e5'}>{bit}</text>
            </g>
          )
        })}
        {nodes.map(({ n, x, y }) => {
          const isLeaf = !n.left && !n.right
          const hot = focus.has(n.id)
          const shown = created.has(n.id)
          return (
            <motion.g key={n.id}
              initial={false}
              animate={{ opacity: shown ? 1 : 0.16, scale: hot ? 1.1 : 1 }}
              style={{ transformOrigin: `${x}px ${y}px`, cursor: 'default' }}>
              <circle cx={x} cy={y} r={isLeaf ? 17 : 19}
                fill={hot ? '#f59e0b' : isLeaf ? '#0d9488' : '#4f46e5'}
                stroke={hot ? '#b45309' : isLeaf ? '#0f766e' : '#4338ca'} strokeWidth="2" />
              <text x={x} y={y + 3} textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff">
                {isLeaf ? n.symbol : n.weight}
              </text>
              {isLeaf && (
                <text x={x} y={y + 31} textAnchor="middle" fontSize="10" fill="#52607a">w={n.weight}</text>
              )}
            </motion.g>
          )
        })}
      </svg>
      <div className="legend">
        <span><i style={{ background: '#4f46e5' }} /> 内部节点（数字＝子树总权）</span>
        <span><i style={{ background: '#0d9488' }} /> 叶子（字符＋频率）</span>
        <span><i style={{ background: '#f59e0b' }} /> 当前合并的两个节点</span>
        <span>左分支 = 0，右分支 = 1</span>
      </div>
    </div>
  )
}

function HuffmanBuilder() {
  const [preset, setPreset] = useState('weights')
  const [items, setItems] = useState<WeightItem[]>(PRESETS.weights)
  const built = useMemo(() => buildHuffman(items), [items])
  const ctrl = useSteps(built.frames.length, 1400)
  const frame = built.frames[Math.min(ctrl.step, built.frames.length - 1)]

  const lines = [
    { text: 'Huffman(w₁, …, wₙ)', indent: 0 },
    { text: 'H ← new MinHeap()', indent: 1 },
    { text: 'for i ← 1 to n do  H.Insert(Tree(wᵢ))', indent: 1 },
    { text: 'while H.Size() > 1 do', indent: 1 },
    { text: 'T₁ ← H.DeleteMin();  T₂ ← H.DeleteMin()', indent: 2 },
    { text: 'T₃ ← Merge(T₁, T₂)      // T₁ 标 0，T₂ 标 1', indent: 2 },
    { text: 'H.Insert(T₃);  C ← C + weight(T₃)', indent: 2 },
    { text: 'return H.DeleteMin()   // 哈夫曼树', indent: 1 },
  ]

  const changePreset = (v: string) => {
    setPreset(v)
    setItems(PRESETS[v].map((x) => ({ ...x })))
    ctrl.reset()
  }
  const changeWeight = (i: number, v: number | null) => {
    setItems((prev) => prev.map((x, j) => j === i ? { ...x, weight: Math.max(1, v ?? 1) } : x))
    ctrl.reset()
  }

  return (
    <Panel title="哈夫曼构造实验室" hint="改频率 · 单步合并 · 看代价累积" accent="violet">
      <div style={{ marginBottom: 10 }}>
        <Toggle value={preset} onChange={changePreset} options={[
          { label: '例题 3,5,9,14,16,35', value: 'weights' },
          { label: 'TENNIS 字频', value: 'tennis' },
          { label: '偏斜分布', value: 'skew' },
        ]} />
      </div>
      <p className="prose">每个字符的频率都可编辑。最小堆每一步取出两个最轻的子树合并；点击播放，观察伪代码高亮与树的生长。</p>
      <div className="slider-row" style={{ gap: 10 }}>
        {items.map((it, i) => (
          <div key={it.symbol} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <strong style={{ fontSize: 13 }}>{it.symbol}</strong>
            <InputNumber min={1} max={999} value={it.weight} onChange={(v) => changeWeight(i, v)}
              style={{ width: 84 }} />
          </div>
        ))}
        <Button size="small" icon={<RotateCcw size={13} />} onClick={() => { setItems(PRESETS[preset].map((x) => ({ ...x }))); ctrl.reset() }}>还原</Button>
      </div>
      <DataArray values={items.map((x) => x.weight)} label="输入权 wᵢ（柱高＝频率，点击方块无副作用，仅作示意）" />

      <div className="grid-2" style={{ marginTop: 12 }}>
        <div>
          <PseudoCode lines={lines} active={frame.activeLine} title="Huffman(w₁,…,wₙ) · 最小堆实现" />
          <StepControls ctrl={ctrl} total={built.frames.length}
            labels={built.frames.map((f, i) => f.note || `步骤 ${i + 1}`)} />
        </div>
        <div>
          <TreeView root={built.root} frame={frame} />
          <div className="step-caption">
            <strong>{frame.note}</strong><br />
            当前堆（按权升序）：{frame.heap.map((h) => `${h.label}[${h.weight}]`).join('  ·  ') || '∅'}　|　已累计合并代价 <b>{frame.cost}</b>
          </div>
        </div>
      </div>

      <MiniTable head={['量', '说明', '当前值']} rows={[
        ['叶子数 n', '符号个数', items.length],
        ['合并次数', '循环执行 n−1 次', Math.max(0, items.length - 1)],
        ['内部节点', '每个新根一个', Math.max(0, items.length - 1)],
        ['最小代价 C(T)', '所有合并（内部）权之和', built.cost],
        ['定长码对照', '⌈log₂n⌉ × 总权', Math.ceil(Math.log2(items.length) || 0) * built.totalWeight],
      ]} caption="构造不变量：堆中树数逐次减一，总权始终不变，最后得到满二叉树（n 叶 + n−1 内部节点）。" />
      <Note tone="info">权重打平时合并顺序不唯一，所以哈夫曼<strong>编码不唯一</strong>，但最小代价 C(T) 唯一。复杂度为 <Formula tex={String.raw`O(n\log n)`} /> 时间、<Formula tex={String.raw`O(n)`} /> 空间。</Note>
    </Panel>
  )
}

type Built = ReturnType<typeof buildHuffman>

function decodeBits(bits: string, codes: Record<string, string>): string {
  const entries = Object.entries(codes).sort((a, b) => b[1].length - a[1].length)
  let out = ''
  let i = 0
  while (i < bits.length) {
    const hit = entries.find(([, code]) => bits.startsWith(code, i))
    if (!hit) return out + '?'
    out += hit[0]
    i += hit[1].length
  }
  return out
}

function CodecLab({ built, symbols, weights }: { built: Built; symbols: string[]; weights: Record<string, number> }) {
  const sample = symbols.slice(0, 4).join('') + symbols[0]
  const [text, setText] = useState(sample)
  const [bits, setBits] = useState('')
  const encoded = text.split('').map((c) => built.codes[c] ?? '?').join('')
  const decoded = decodeBits(bits, built.codes)
  const sorted = symbols.map((s) => ({ symbol: s, code: built.codes[s] ?? '' }))
    .sort((a, b) => a.code.length - b.code.length || a.symbol.localeCompare(b.symbol))
  const fixedLen = Math.max(1, Math.ceil(Math.log2(symbols.length) || 0))
  const fixedCost = fixedLen * built.totalWeight
  const saving = fixedCost > 0 ? Math.round((1 - built.cost / fixedCost) * 100) : 0

  return (
    <Panel title="编码器 / 解码器" hint="任意文本 ↔ 比特串" accent="green">
      <p className="prose">左侧用刚刚生成的码表把文本压成比特串；右侧沿树走位解码。前缀码保证解码<strong>无需回溯</strong>。</p>
      <div className="grid-2">
        <div>
          <div className="slider-row"><label>明文 =</label>
            <Input value={text} onChange={(e) => setText(e.target.value.slice(0, 40))} style={{ maxWidth: 220 }} />
            <Button size="small" icon={<ArrowRightLeft size={13} />} onClick={() => setBits(encoded)}>送去解码</Button>
          </div>
          <div className="step-caption" style={{ wordBreak: 'break-all', fontFamily: 'ui-monospace, monospace' }}>
            <small>编码结果（{encoded.length} bit）</small><br /><b>{encoded || '∅'}</b>
          </div>
        </div>
        <div>
          <div className="slider-row"><label>比特串 =</label>
            <Input value={bits} onChange={(e) => setBits(e.target.value.replace(/[^01]/g, '').slice(0, 160))}
              placeholder="只接受 0 / 1" style={{ maxWidth: 240 }} />
          </div>
          <motion.div key={decoded} initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }}
            className="step-caption" style={{ borderLeftColor: '#0d9488' }}>
            <small>解码结果</small><br /><b style={{ fontSize: 16 }}>{decoded || '∅'}</b>
          </motion.div>
        </div>
      </div>
      <MiniTable head={['字符', '频率 w', '码字', '深度 d', 'w · d']}
        rows={sorted.map(({ symbol, code }) => [
          symbol,
          weights[symbol],
          <code key={symbol}>{code || '∅'}</code>,
          code.length || 0,
          code.length * (weights[symbol] ?? 0),
        ])} caption="码字长度正好等于叶子深度；短码给高频符号。" />
      <div className="metric-row">
        <div className="metric"><strong>{built.totalWeight}</strong><span>总权 Σw</span></div>
        <div className="metric"><strong>{built.cost}</strong><span>哈夫曼编码总位数 C(T)</span></div>
        <div className="metric"><strong>{fixedCost}</strong><span>{fixedLen} 位定长码</span></div>
        <div className="metric"><strong style={{ color: '#0d9488' }}>{saving}%</strong><span>节省比例</span></div>
      </div>
      <Note tone="success">等权时平均深度 ≥ <Formula tex={String.raw`\log_2 n`} />，最优码几乎是定长码；压缩来自<strong>权重不均</strong>：重符号靠近根，轻符号沉到深处。</Note>
    </Panel>
  )
}

const DEFAULT_ITEMS = PRESETS.weights

export default function L11() {
  const built = useMemo(() => buildHuffman(DEFAULT_ITEMS), [])
  const symbols = DEFAULT_ITEMS.map((x) => x.symbol)
  const weights = Object.fromEntries(DEFAULT_ITEMS.map((x) => [x.symbol, x.weight]))

  return (
    <div>
      <LectureHero number="11" title="哈夫曼编码" en="Huffman Coding · Prefix Codes and a Greedy Algorithm"
        keywords={['编码 Coding', '前缀码 Prefix Code', '码树 Code Tree', '加权路径长度 Weighted Path Length', '贪心 Greedy', '最小堆 Min-Heap']}
        intro="目标是用更少的比特表示同样的消息。频繁的字符拿到短码字，但必须保证解码唯一——前缀码让这件事变得自然，而哈夫曼算法在全部前缀码中最优。" />

      <Section index="01" title="从编码到前缀码" en="Codes, decoding and prefix-free">
        <p className="lead">编码是把字符变成比特串。<strong>定长码</strong>容易解码但浪费；<strong>变长码</strong>能省比特，却要回答：一个码字在哪里结束？</p>
        <div className="grid-2">
          <Panel title="唯一可解码 vs 前缀码" hint="Uniquely decodable / Prefix code">
            <p className="prose">若没有码字是另一个码字的前缀，从左到右读到码字就立刻输出，永不回头：</p>
            <MiniTable head={['符号', '前缀码 E/T/N/I/S', '歧义码 E/T/N/I/S']} rows={[
              ['E', '0', '0'], ['T', '11', '10'], ['N', '100', '100'],
              ['I', '1010', '0111'], ['S', '1011', '1010'],
            ]} />
            <Note tone="warn">歧义码中 T=10 是 N=100 与 S=1010 的前缀：串 <code>100</code> 既可读作 N，也可读作 T E。前缀码可解除这种二义。</Note>
          </Panel>
          <Panel title="码树：路径即码字" hint="Left = 0, Right = 1" accent="amber">
            <p className="prose">把每个码字画成从根到叶的路径：<strong>左边标 0，右边标 1</strong>。码长就是叶子深度。</p>
            <Formula tex={String.raw`\text{codeword}(i)=\text{root}\leadsto\text{leaf}_i\ \text{的边标号串},\qquad |c_i|=d_T(i)`} block />
            <Note tone="success">前缀码 ⇔ 所有码字都在叶子上：到叶子的路径不会穿过另一个叶子，因此没有码字互为前缀；反之若码字停在内部节点，它就是其下方码字的前缀。</Note>
            <PseudoCode title="Decode(root, bits) · 沿树走位" lines={[
              { text: 'v ← root', indent: 1 },
              { text: 'for each bit b in bits do', indent: 1 },
              { text: 'if b = 0 then v ← v.left else v ← v.right', indent: 2 },
              { text: 'if v is a leaf then', indent: 2 },
              { text: 'output v.symbol;  v ← root', indent: 3 },
            ]} />
          </Panel>
        </div>
      </Section>

      <Section index="02" title="最优性与贪心规则" en="Cost, exchange argument and the greedy rule">
        <Formula tex={String.raw`C(T)=\sum_{i=1}^{n} w_i\, d_T(i)`} block caption="若 wᵢ 是出现次数，C(T) 就是整个消息的比特数；若是概率，C(T) 是平均码长。" />
        <div className="grid-2">
          <Panel title="重符号应靠近根" hint="Exchange argument">
            <p className="prose">交换深度为 dₓ、dᵧ 的两片叶子，代价变化为</p>
            <Formula tex={String.raw`\Delta C=(w_x-w_y)(d_y-d_x)`} block />
            <p className="prose">若较重者反而更深，令它上移、较轻者下移，则 <Formula tex={String.raw`w_x>w_y,\, d_x>d_y \Rightarrow \Delta C<0`} />，代价严格下降。故最优树中不会“重的比轻的深”。</p>
          </Panel>
          <Panel title="最稀有者必是兄弟" hint="Key Lemma" accent="amber">
            <p className="prose">最优树是满树（无单孩子节点）。取最深的一对兄弟叶，把两个最轻的权换上去，代价不增。于是存在最优树让 wₖ₋₁ 与 wₖ 成为兄弟，可合并为权 z = wₖ₋₁ + wₖ 的单一叶子。</p>
            <Formula tex={String.raw`C(T)=C(T')+w_{k-1}+w_k`} block caption="代价恒等式：展开 z 后两叶深度各加 1，额外代价恒为 wₖ₋₁+wₖ。" />
          </Panel>
        </div>
        <Note tone="info">由此得到递推 <Formula tex={String.raw`\mathrm{OPT}(w_1,\ldots,w_n)=\mathrm{OPT}(w_1,\ldots,w_{n-2},w_{n-1}+w_n)+w_{n-1}+w_n`} />。哈夫曼算法就是逐次贪心地求解它，由关键引理与代价恒等式保证最优。</Note>
      </Section>

      <Section index="03" title="交互：构造你自己的哈夫曼树" en="Build a Huffman tree step by step">
        <HuffmanBuilder />
      </Section>

      <Section index="04" title="交互：编码与解码" en="Encode / decode with the generated code">
        <CodecLab built={built} symbols={symbols} weights={weights} />
      </Section>

      <Section index="05" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz question="下列哪一组码字构成前缀码（prefix code）？"
            options={['0 / 01 / 011', '1 / 10 / 11', '0 / 10 / 11', '00 / 10 / 110']}
            answer={2} explanation="{0,10,11} 中没有码字是另一个的前缀；第一组 0 是 01 的前缀，第二组 1 是 10/11 的前缀，第四组 10 是 110 的前缀。" />
          <Quiz question="对权值 3, 5, 9, 14, 16, 35 运行哈夫曼算法，第一次合并得到的内部权与最终 C(T) 分别是？"
            options={['3+5=8，C(T)=184', '3+5=8，C(T)=246', '14+16=30，C(T)=184', '9+14=23，C(T)=184']}
            answer={0} explanation="最小堆先取 3 与 5 合并为 8；所有内部权之和 8+17+30+47+82=184，比 3 位定长码的 246 位省约 25%。" />
        </div>
      </Section>
    </div>
  )
}
