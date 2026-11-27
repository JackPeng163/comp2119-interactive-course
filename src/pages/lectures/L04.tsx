import { useMemo, useState } from 'react'
import { Button, Input, InputNumber, Slider } from 'antd'
import { RotateCcw } from 'lucide-react'
import {
  LectureHero, Section, Panel, Note, Formula, Quiz,
  StepControls, useSteps, PseudoCode, MiniTable, Toggle,
} from '../../components/Teach'

type Strategy = 'chain' | 'linear' | 'quadratic'
const STRATEGY_LABEL: Record<Strategy, string> = {
  chain: '分离链接 Chaining',
  linear: '线性探测 Linear Probing',
  quadratic: '二次探测 Quadratic Probing',
}

function parseKeys(s: string): number[] {
  const out = s.split(/[,\s，、]+/).map((x) => Number(x.trim())).filter((x) => Number.isFinite(x)).slice(0, 16)
  return out
}

interface HashEvent {
  key: number
  idx: number
  slots: number[][]
  probes: number[]
  placed: boolean
  pos: number
  collisions: number
  probeCount: number
  alpha: number
  note: string
}

function buildHashEvents(seq: number[], m: number, strategy: Strategy): HashEvent[] {
  const slots: number[][] = Array.from({ length: m }, () => [])
  const events: HashEvent[] = []
  for (let s = 0; s < seq.length; s++) {
    const key = seq[s]
    const idx = ((key % m) + m) % m
    const probes: number[] = []
    let placed = false, pos = -1, collisions = 0
    if (strategy === 'chain') {
      probes.push(idx)
      if (slots[idx].length > 0) collisions = 1
      slots[idx].push(key)
      pos = idx
      placed = true
    } else {
      for (let t = 0; t < m; t++) {
        const p = strategy === 'linear' ? (idx + t) % m : (idx + t * t) % m
        probes.push(p)
        if (slots[p].length === 0) { slots[p].push(key); pos = p; placed = true; break }
        collisions++
      }
    }
    events.push({
      key, idx, slots: slots.map((x) => [...x]), probes, placed, pos, collisions,
      probeCount: probes.length, alpha: (s + 1) / m,
      note: placed
        ? collisions > 0
          ? `h(${key}) = ${idx}，发生冲突；按${strategy === 'linear' ? '线性' : '二次'}探测序列找到空槽 ${pos}`
          : `h(${key}) = ${idx}，槽位空闲，直接放入`
        : `所有候选槽均被占用，插入失败；需要扩容并 rehash`,
    })
  }
  return events
}

/* ---------------- 插入与冲突演示 ---------------- */
function HashInsertLab() {
  const [strategy, setStrategy] = useState<Strategy>('chain')
  const [m, setM] = useState(7)
  const [text, setText] = useState('12, 25, 33, 14, 21, 9, 40')
  const keys = useMemo(() => parseKeys(text), [text])
  const events = useMemo(() => buildHashEvents(keys, m, strategy), [keys, m, strategy])
  const ctrl = useSteps(events.length, 900)
  const ev = events[Math.min(ctrl.step, events.length - 1)]
  const totalCollisions = events.slice(0, Math.min(ctrl.step + 1, events.length)).reduce((a, e) => a + e.collisions, 0)

  const pseudo = [
    { text: 'function Insert(T[0..m−1], k, strategy)', indent: 0 },
    { text: 'idx ← h(k) = k mod m', indent: 1 },
    { text: 'for t ← 0 to m−1 do', indent: 1 },
    { text: 'pos ← probe(idx, t, strategy)', indent: 2 },
    { text: 'if T[pos] is free then', indent: 2 },
    { text: 'T[pos] ← k; return pos', indent: 3 },
    { text: 'return FULL  {扩容并 rehash}', indent: 1 },
  ]
  const active = !ev ? 0 : ev.collisions > 0 ? 3 : ev.placed ? 5 : 6

  return (
    <Panel title="哈希表插入冲突演示" hint="切换策略与表长，逐步播放" accent="blue">
      <p className="prose">“键即地址”：键 k 经哈希函数 h 映射到槽位 T[h(k)]。两个不同的键映射到同一槽就是<strong>冲突 Collision</strong>。冲突不可避免，关键是选择代价可控的处理策略。</p>
      <Formula tex={String.raw`h(k)=k\bmod m,\qquad \alpha=\frac{n}{m}`} block caption="α 为装载因子：n 个元素、m 个槽位；开放寻址要求 α ≤ 1，分离链接可以超过 1。" />
      <div className="toggle-row">
        <Toggle options={[
          { label: '分离链接', value: 'chain' },
          { label: '线性探测', value: 'linear' },
          { label: '二次探测', value: 'quadratic' },
        ]} value={strategy} onChange={(v) => { setStrategy(v as Strategy); ctrl.reset() }} />
      </div>
      <div className="slider-row">
        <label>表长 m =</label>
        <InputNumber min={3} max={19} value={m} onChange={(v) => { setM(v ?? 7); ctrl.reset() }} />
        <label>键序列 =</label>
        <Input value={text} onChange={(e) => { setText(e.target.value); ctrl.reset() }} style={{ maxWidth: 250 }} />
        <Button icon={<RotateCcw size={14} />} onClick={() => { setText('12, 25, 33, 14, 21, 9, 40'); setM(7); ctrl.reset() }}>还原</Button>
      </div>
      <Note tone="info">二次探测最好取 m 为质数；探测位置为 (h(k)+t²) mod m，可缓解线性探测的“一次聚集”。</Note>
      {ev && (
        <div className="grid-2">
          <div>
            <div style={{ fontSize: 11, color: '#8591a8', marginBottom: 7 }}>表 T（橙色为本次探测路径，绿色为落点）</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(74px, 1fr))', gap: 7 }}>
              {ev.slots.map((bucket, i) => {
                const probed = ev.probes.includes(i)
                const landed = i === ev.pos
                const bg = landed ? '#d1fae5' : probed ? '#fef3c7' : '#f8fafc'
                const bd = landed ? '#10b981' : probed ? '#f59e0b' : '#dbe3f0'
                return (
                  <div key={i} style={{
                    border: `2px solid ${bd}`, background: bg, borderRadius: 9, padding: '7px 6px', minHeight: 62,
                  }}>
                    <div style={{ font: '700 10px/1 ui-monospace, monospace', color: '#8591a8' }}>slot {i}</div>
                    <div style={{ marginTop: 5, font: '700 13px/1.4 ui-monospace, monospace', color: '#1e293b', wordBreak: 'break-all' }}>
                      {bucket.length ? bucket.join(strategy === 'chain' ? ' → ' : '') : <span style={{ color: '#cbd5e1' }}>·</span>}
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="legend">
              <span><i style={{ background: '#fef3c7', border: '1px solid #f59e0b' }} />探测过</span>
              <span><i style={{ background: '#d1fae5', border: '1px solid #10b981' }} />插入位置</span>
              <span>{STRATEGY_LABEL[strategy]}</span>
            </div>
          </div>
          <div>
            <PseudoCode lines={pseudo} active={active} title="Insert · 冲突处理伪代码" />
            <div className="metric-row">
              <div className="metric"><strong>{ev.alpha.toFixed(2)}</strong><span>装载因子 α = n/m</span></div>
              <div className="metric"><strong>{ev.probeCount}</strong><span>本次探测次数</span></div>
              <div className="metric"><strong>{ev.collisions}</strong><span>本次冲突数</span></div>
              <div className="metric"><strong style={{ color: totalCollisions ? '#e11d48' : '#0d9488' }}>{totalCollisions}</strong><span>累计冲突数</span></div>
            </div>
            <div className="step-caption"><strong>插入键 {ev.key}：</strong>{ev.note}<br />探测序列：{ev.probes.join(' → ') || '—'}</div>
          </div>
        </div>
      )}
      {events.length === 0 && <Note tone="warn">请输入至少一个整数键。</Note>}
      {events.length > 0 && <StepControls ctrl={ctrl} total={events.length} labels={events.map((e) => `插入 ${e.key} · h=${e.idx} · ${e.probeCount} 次探测`)} />}
    </Panel>
  )
}

/* ---------------- 装载因子与查找代价 ---------------- */
function LoadFactorLab() {
  const [alpha, setAlpha] = useState(0.6)
  const [strategy, setStrategy] = useState<Strategy>('chain')
  const rows = [
    { name: '分离链接', succ: 1 + alpha / 2, fail: alpha, key: 'chain' as Strategy },
    { name: '线性探测', succ: 0.5 * (1 + 1 / (1 - alpha)), fail: 0.5 * (1 + 1 / Math.pow(1 - alpha, 2)), key: 'linear' as Strategy },
    { name: '二次探测（近似）', succ: 0.5 * (1 + 1 / (1 - alpha)), fail: 1 / (1 - alpha), key: 'quadratic' as Strategy },
  ]
  const cur = rows.find((r) => r.key === strategy)!
  return (
    <Panel title="装载因子与查找代价" hint="拖动 α，观察探测次数爆炸" accent="amber">
      <p className="prose">装载因子越大，冲突越频繁，成功/失败查找所需的探测次数越多。分离链接的代价随 α 线性增长；开放寻址在 α 接近 1 时急剧恶化，因此需要设定阈值并扩容重哈希（rehash）。</p>
      <Formula tex={String.raw`\alpha=\frac{n}{m},\qquad \text{线性探测: }\ \frac{1}{2}\Bigl(1+\frac{1}{1-\alpha}\Bigr),\quad \frac{1}{2}\Bigl(1+\frac{1}{(1-\alpha)^2}\Bigr)`} block caption="依次为成功查找与失败查找的平均探测次数（课程标准结论）。" />
      <div className="slider-row">
        <label>装载因子 α =</label>
        <Slider min={0.1} max={0.95} step={0.05} value={alpha} onChange={(v) => setAlpha(v as number)} style={{ flex: 1 }} />
        <InputNumber min={0.1} max={0.95} step={0.05} value={alpha} onChange={(v) => setAlpha(v ?? 0.5)} />
      </div>
      <div className="toggle-row" style={{ marginTop: 4 }}>
        <Toggle options={[
          { label: '分离链接', value: 'chain' },
          { label: '线性探测', value: 'linear' },
          { label: '二次探测', value: 'quadratic' },
        ]} value={strategy} onChange={(v) => setStrategy(v as Strategy)} />
      </div>
      <MiniTable head={['策略', '成功查找（平均探测）', '失败查找（平均探测）']}
        rows={rows.map((r) => [r.name, r.succ.toFixed(2), r.fail.toFixed(2)])} caption={`α = ${alpha.toFixed(2)} 时的理论平均值`} />
      <div className="metric-row">
        <div className="metric"><strong>{cur.succ.toFixed(2)}</strong><span>{STRATEGY_LABEL[strategy]} 成功查找</span></div>
        <div className="metric"><strong>{cur.fail.toFixed(2)}</strong><span>失败查找</span></div>
        <div className="metric"><strong style={{ color: alpha > 0.7 ? '#e11d48' : '#0d9488' }}>{alpha > 0.7 ? '偏高' : '合理'}</strong><span>α 状态</span></div>
      </div>
      <Note tone={alpha > 0.7 ? 'warn' : 'success'}>
        {alpha > 0.7
          ? 'α 已超过常用阈值（开放寻址常取 0.5–0.75）。一旦接近 1，开放寻址会退化；应扩容到更大质数表并重新哈希。'
          : '保持较低装载因子可让哈希表的期望操作接近 O(1)；分离链接对 α 的容忍度更高。'}
      </Note>
    </Panel>
  )
}

export default function L04() {
  return (
    <div>
      <LectureHero
        number="04"
        title="哈希"
        en="Hashing · The Key Is the Address"
        keywords={[
          '哈希表 Hash Table', '哈希函数 Hash Function', '槽位 Slot', '冲突 Collision',
          '分离链接 Separate Chaining', '开放寻址 Open Addressing', '线性探测 Linear Probing',
          '二次探测 Quadratic Probing', '装载因子 Load Factor', '重哈希 Rehash',
        ]}
        intro="键即地址：key k 经过 h(k) 直接定位到槽位 T[h(k)]，目标是期望 O(1) 的查找、插入与删除。但冲突无法避免——必须在分离链接与各种开放寻址策略之间做出取舍，并用装载因子控制性能。" />
      <Section index="01" title="为什么需要哈希" en="From lists to direct addressing">
        <p className="lead">无序链表插入很快（O(1)），但按 key 查找要扫描整条链（O(n)）；有序数组可以二分查找（O(log n)），但插入/删除要搬移后缀（O(n)）。哈希试图把查找也降到常数时间。</p>
        <MiniTable head={['数据结构', '查找 Search', '插入 Insert', '删除 Delete']} rows={[
          ['无序链表 Unsorted list', 'O(n)', 'O(1)', 'O(n)'],
          ['有序数组 Sorted array', 'O(log n)', 'O(n)', 'O(n)'],
          ['哈希表 Hash table', '期望 O(1)', '期望 O(1)', '期望 O(1)'],
        ]} caption="讲义第 2–6 页的字典操作对比；哈希的期望界依赖好的哈希函数与合理装载因子。" />
        <Note tone="info">讲义第 7 页给出一个理想化模型：每轮只知道已读到的信息，计算下一位置，然后读取一个单元格；计算免费，只计探测次数。哈希就是希望用常数轮探测得出“在 / 不在”。</Note>
      </Section>
      <Section index="02" title="哈希函数与冲突" en="Hash function & collisions">
        <div className="grid-2">
          <Panel title="从键到槽位" accent="blue">
            <Formula tex={String.raw`\text{key } k \ \xrightarrow{\ \text{hash } h\ } \ h(k) \ \xrightarrow{\ \text{slot}\ } \ T[h(k)]`} block />
            <p className="prose">一个“好”的哈希函数应当把键均匀散布到 m 个槽位，且容易计算。常用整数哈希 h(k) = k mod m。由于键的数目可能多于槽位数（鸽巢原理），两个键映射到同一槽的冲突无法根除。</p>
            <Formula tex={String.raw`h(k_1)=h(k_2),\ k_1\ne k_2\ \Longrightarrow\ \text{collision}`} block />
          </Panel>
          <Panel title="两条处理路线" accent="violet">
            <MiniTable head={['路线', '做法', '特点']} rows={[
              ['分离链接 Chaining', '每个槽挂一条链表，冲突键放进同一条链', 'α 可大于 1；实现简单'],
              ['开放寻址 Open addressing', '冲突时按探测序列找另一个空槽', '所有数据都在表内；α ≤ 1'],
            ]} />
            <Note tone="warn">开放寻址的探测序列必须是确定且能覆盖足够多槽位的：线性探测 (h+t) mod m，二次探测 (h+t²) mod m。聚集（clustering）会让性能随 α 恶化。</Note>
          </Panel>
        </div>
      </Section>
      <Section index="03" title="插入冲突交互实验" en="Insertion & collision resolution">
        <HashInsertLab />
      </Section>
      <Section index="04" title="装载因子与扩容" en="Load factor & rehashing">
        <LoadFactorLab />
      </Section>
      <Section index="05" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz
            question="采用开放寻址且 m = 7、h(k) = k mod 7，键 14 与键 21 会怎样？"
            options={['互不冲突，因为值不同', '都映射到槽 0，发生冲突', '一个映射到 0、一个映射到 1', '无法计算']}
            answer={1}
            explanation="14 mod 7 = 0，21 mod 7 = 0，哈希值相同。开放寻址必须沿探测序列另找空槽；分离链接则把两者放进槽 0 的同一条链。"
          />
          <Quiz
            question="关于装载因子 α = n/m，下列说法正确的是？"
            options={['分离链接要求 α ≤ 1', '开放寻址允许 α > 1', '开放寻址必须 α ≤ 1，α 接近 1 时性能急剧下降', 'α 与冲突频率无关']}
            answer={2}
            explanation="开放寻址表中每个槽至多放一个键，因此 n ≤ m 即 α ≤ 1；当 α 接近 1 时几乎每次插入都要长距离探测，通常需要设置阈值并扩容重哈希。分离链接没有这个硬限制。"
          />
        </div>
      </Section>
    </div>
  )
}
