import { useMemo, useState } from 'react'
import { Button, InputNumber, Select, Slider } from 'antd'
import {
  LectureHero, Section, Panel, Note, Formula, Quiz,
  StepControls, useSteps, PseudoCode, MiniTable, Toggle,
} from '../../components/Teach'

type FnKey = '1' | 'log n' | '√n' | 'n' | 'n log n' | 'n²' | 'n³' | '2ⁿ'
const FNS: Record<FnKey, (n: number) => number> = {
  '1': () => 1,
  'log n': (n) => Math.log2(Math.max(1, n)),
  '√n': (n) => Math.sqrt(n),
  'n': (n) => n,
  'n log n': (n) => n * Math.log2(Math.max(1, n)),
  'n²': (n) => n * n,
  'n³': (n) => n * n * n,
  '2ⁿ': (n) => Math.pow(2, n),
}
const FN_KEYS = Object.keys(FNS) as FnKey[]

function fmt(v: number): string {
  if (!Number.isFinite(v)) return '∞'
  if (v >= 1e6) return v.toExponential(2)
  if (v >= 100) return String(Math.round(v))
  if (v >= 10) return v.toFixed(1)
  return v.toFixed(2)
}
const eps = (v: number) => Math.max(v, 1e-9)

/* ---------------- 增长率实验 ---------------- */
function GrowthLab() {
  const [n, setN] = useState(16)
  const [f, setF] = useState<FnKey>('n log n')
  const [g, setG] = useState<FnKey>('n²')
  const vals = useMemo(() => FN_KEYS.map((k) => ({ key: k, v: FNS[k](n) })), [n])
  const maxV = Math.max(...vals.map((x) => x.v), 1)
  const logMax = Math.log10(maxV + 1)
  const fv = FNS[f](n), gv = FNS[g](n)
  const ratio = eps(fv) / eps(gv)
  const options = FN_KEYS.map((k) => ({ value: k, label: k }))

  return (
    <Panel title="增长率实验台" hint="输入 n，比较任意两个函数" accent="blue">
      <p className="prose">讲义强调：<strong>n 较小时常数因子占优，n 足够大时增长率决定胜负</strong>。把常见增长函数放在同一个 n 下比较，就能直观看到这种“交叉点”。</p>
      <div className="slider-row">
        <label>输入规模 n =</label>
        <Slider min={1} max={40} value={n} onChange={(v) => setN(v as number)} style={{ flex: 1 }} />
        <InputNumber min={1} max={60} value={n} onChange={(v) => setN(v ?? 1)} />
      </div>
      <div className="slider-row">
        <label>比较 f =</label>
        <Select value={f} onChange={(v) => setF(v as FnKey)} options={options} style={{ width: 130 }} />
        <label>与 g =</label>
        <Select value={g} onChange={(v) => setG(v as FnKey)} options={options} style={{ width: 130 }} />
        <Button onClick={() => { setN(10); setF('n'); setG('n²') }}>n=10: n vs n²</Button>
        <Button onClick={() => { setN(40); setF('2ⁿ'); setG('n³') }}>n=40: 2ⁿ vs n³</Button>
      </div>
      <div style={{ marginTop: 10 }}>
        {vals.map(({ key, v }) => (
          <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
            <span style={{ width: 62, font: '700 12px/1 ui-monospace, monospace', color: key === f ? '#4f46e5' : key === g ? '#d97706' : '#52607a' }}>{key}</span>
            <div style={{ flex: 1, background: '#eef2f8', borderRadius: 5, height: 13, overflow: 'hidden' }}>
              <div style={{
                width: `${Math.max(2, Math.min(100, (Math.log10(v + 1) / logMax) * 100))}%`,
                height: '100%', borderRadius: 5,
                background: key === f ? '#6366f1' : key === g ? '#f59e0b' : '#a5b4fc',
              }} />
            </div>
            <span style={{ width: 84, textAlign: 'right', font: '12px/1 ui-monospace, monospace', color: '#334155' }}>{fmt(v)}</span>
          </div>
        ))}
        <div style={{ fontSize: 10, color: '#8591a8', textAlign: 'right' }}>条形使用对数刻度，便于同时显示差距悬殊的函数</div>
      </div>
      <div className="metric-row">
        <div className="metric"><strong>{fmt(fv)}</strong><span>f(n) = {f}</span></div>
        <div className="metric"><strong>{fmt(gv)}</strong><span>g(n) = {g}</span></div>
        <div className="metric"><strong>{fmt(ratio)}</strong><span>f(n) / g(n)</span></div>
        <div className="metric"><strong style={{ color: '#0d9488' }}>{ratio > 1 ? f : ratio < 1 ? g : '相当'}</strong><span>此 n 下更大</span></div>
      </div>
      <Note tone="info">比较运行时间时必须在同一输入、机器、语言与编译器下进行；实测简单直接，但依赖实现与测试输入，难以外推到更大的 n（讲义第 9 页）。渐近分析正是为了摆脱这些细节。</Note>
    </Panel>
  )
}

/* ---------------- Big-O 定义判定 ---------------- */
const PRESET_PAIRS: { label: string; f: FnKey; g: FnKey }[] = [
  { label: 'n log n 与 n²', f: 'n log n', g: 'n²' },
  { label: 'n² 与 n', f: 'n²', g: 'n' },
  { label: 'log n 与 √n', f: 'log n', g: '√n' },
  { label: '2ⁿ 与 n³', f: '2ⁿ', g: 'n³' },
]

function BigOJudge() {
  const [f, setF] = useState<FnKey>('n log n')
  const [g, setG] = useState<FnKey>('n²')
  const [rel, setRel] = useState('O')
  const [c, setC] = useState(4)
  const [n0, setN0] = useState(10)
  const options = FN_KEYS.map((k) => ({ value: k, label: k }))

  const { ratios, ns, minR, maxR } = useMemo(() => {
    const ns = Array.from({ length: 80 }, (_, i) => n0 + i)
    const ratios = ns.map((n) => eps(FNS[f](n)) / eps(FNS[g](n)))
    return { ns, ratios, minR: Math.min(...ratios), maxR: Math.max(...ratios) }
  }, [f, g, n0])

  const okO = maxR <= c
  const okOmega = minR >= c
  const okTheta = minR > 0 && Number.isFinite(maxR) && maxR / Math.max(minR, 1e-12) < 1e6
  const verdict = rel === 'O' ? okO : rel === 'Ω' ? okOmega : okTheta

  return (
    <Panel title="渐近记号判定器" hint="用定义检验 f 与 g 的关系" accent="violet">
      <p className="prose">形式定义（课程标准内容）：<strong>f(n) = O(g(n))</strong> 表示存在常数 c &gt; 0 与 n₀，使所有 n ≥ n₀ 都有 f(n) ≤ c·g(n)；<strong>Ω</strong> 是下界，<strong>Θ</strong> 要求上下界同时成立。判定器在 n₀ 起的一段范围上采样检验这些不等式。</p>
      <Formula tex={String.raw`f(n)=O(g(n))\iff \exists\, c>0,\ n_0:\ 0\le f(n)\le c\,g(n)\quad \forall n\ge n_0`} block caption="比值 f(n)/g(n) 有上界即为 O；有正的下界即为 Ω；两者兼有即为 Θ。" />
      <div className="slider-row">
        <label>f =</label><Select value={f} onChange={(v) => setF(v as FnKey)} options={options} style={{ width: 120 }} />
        <label>g =</label><Select value={g} onChange={(v) => setG(v as FnKey)} options={options} style={{ width: 120 }} />
      </div>
      <div className="toggle-row" style={{ marginTop: 4 }}>
        <Toggle options={[
          { label: 'O（上界）', value: 'O' },
          { label: 'Ω（下界）', value: 'Ω' },
          { label: 'Θ（紧确界）', value: 'Θ' },
        ]} value={rel} onChange={setRel} />
      </div>
      <div className="slider-row">
        <label>常数 c =</label><InputNumber min={0.1} max={1000} step={0.5} value={c} onChange={(v) => setC(v ?? 1)} />
        <label>n₀ =</label><InputNumber min={1} max={1000} value={n0} onChange={(v) => setN0(v ?? 1)} />
      </div>
      <div className="toggle-row" style={{ marginTop: 4 }}>
        {PRESET_PAIRS.map((p) => (
          <button key={p.label} className={`toggle-btn ${f === p.f && g === p.g ? 'on' : ''}`}
            onClick={() => { setF(p.f); setG(p.g) }}>{p.label}</button>
        ))}
      </div>
      <MiniTable head={['n', 'f(n)', 'g(n)', 'f/g']} rows={[0, 20, 40, 79].map((idx) => [
        ns[idx], fmt(FNS[f](ns[idx])), fmt(FNS[g](ns[idx])), fmt(ratios[idx]),
      ])} caption={`在 n₀=${n0} 起的 80 个采样点上：min(f/g)=${fmt(minR)}，max(f/g)=${fmt(maxR)}`} />
      <div className="step-caption">
        <strong style={{ color: verdict ? '#0d9488' : '#e11d48' }}>
          {verdict ? `✓ 在采样范围内，${f} = ${rel}(${g}) 成立` : `✗ 在采样范围内，${f} = ${rel}(${g}) 不成立`}
        </strong><br />
        {rel === 'O' && `需要 max(f/g) ≈ ${fmt(maxR)} ≤ c = ${c}${okO ? '，满足' : '，不满足'}。`}
        {rel === 'Ω' && `需要 min(f/g) ≈ ${fmt(minR)} ≥ c = ${c}${okOmega ? '，满足' : '，不满足'}。`}
        {rel === 'Θ' && `需要比值既有正下界又有上界：min=${fmt(minR)}，max=${fmt(maxR)}${okTheta ? '，满足' : '，不满足'}。`}
      </div>
      <Note tone="warn">数值采样只能帮助建立直觉，不能代替证明。严格结论需要用定义放缩或取极限（例如 log n ≺ √n ≺ n ≺ n log n ≺ n² ≺ n³ ≺ 2ⁿ）。</Note>
    </Panel>
  )
}

/* ---------------- 成本模型与操作计数 ---------------- */
function CostModelLab() {
  const [model, setModel] = useState('alike')
  const [n, setN] = useState(1000)
  const ctrl = useSteps(3, 1200)
  const t1 = 1
  const t2 = model === 'alike' ? 1 : 20
  const t3 = model === 'alike' ? 1 : 200
  const rows: { name: string; count: string; time: number; formula: string }[] = [
    { name: '算法1：一次乘法', count: '1 次乘法', time: t3, formula: 'T₁(n) = t₃' },
    { name: '算法2：累加 n 次', count: 'n 次加法', time: n * t2, formula: 'T₂(n) = n·t₂' },
    { name: '算法3：双重循环', count: 'n² 次自增', time: n * n * t1, formula: 'T₃(n) = n²·t₁' },
  ]
  const best = [...rows].sort((a, b) => a.time - b.time)[0]
  const pseudo = [
    { text: '算法 1：sum ← n × n', indent: 0 },
    { text: '算法 2：sum ← 0', indent: 0 },
    { text: 'for i ← 1 to n do  sum ← sum + n', indent: 1 },
    { text: '算法 3：sum ← 0', indent: 0 },
    { text: 'for i ← 1 to n do', indent: 1 },
    { text: 'for j ← 1 to n do', indent: 2 },
    { text: 'sum ← sum + 1', indent: 3 },
  ]
  const active = ctrl.step === 0 ? 0 : ctrl.step === 1 ? 2 : 6

  return (
    <Panel title="成本模型改变排名" hint="切换模型，观察三种算法的胜负" accent="amber">
      <p className="prose">讲义用“计算 n²”的三种方法说明：<strong>同一算法在不同计算模型下可能有不同排名</strong>。成本度量必须先明确模型，否则运行时间声称是不完整的。</p>
      <Formula tex={String.raw`C_A(n)=\text{算法 }A\text{ 在规模 }n\text{ 上执行的代表性操作次数}`} block caption="操作计数模型：选一种代表性原语，数它执行了多少次。" />
      <div className="slider-row">
        <label>成本模型</label>
        <Toggle options={[
          { label: '原语代价相同 (t₁=t₂=t₃=1)', value: 'alike' },
          { label: '乘法昂贵 (t₃=20t₂=200t₁)', value: 'expensive' },
        ]} value={model} onChange={(v) => { setModel(v); ctrl.reset() }} />
        <label>n =</label><InputNumber min={1} max={10000} value={n} onChange={(v) => setN(v ?? 1)} />
      </div>
      <div className="grid-2" style={{ marginTop: 10 }}>
        <div>
          <PseudoCode lines={pseudo} active={active} title="三种计算 n² 的算法 · 逐步高亮" />
          <StepControls ctrl={ctrl} total={3} labels={['算法1：一次乘法', '算法2：n 次加法', '算法3：n² 次自增']} />
          <div className="step-caption">当前聚焦：{ctrl.step === 0 ? '一次乘法，操作数最少' : ctrl.step === 1 ? 'n 次加法' : 'n² 次自增，操作数最多'}。</div>
        </div>
        <div>
          <MiniTable head={['方法', '操作次数', '运行时间', '本模型下的数值']}
            rows={rows.map((r) => [r.name, r.count, r.formula, fmt(r.time)])}
            caption={`n = ${n} 时的成本`} />
          <div className="metric-row">
            <div className="metric"><strong style={{ color: '#0d9488' }}>{best.name.split('：')[0]}</strong><span>当前最快</span></div>
            <div className="metric"><strong>{fmt(t1)} / {fmt(t2)} / {fmt(t3)}</strong><span>t₁ / t₂ / t₃</span></div>
          </div>
          <Note tone="info">当 n 很小，常数因子（乘法有多贵）决定胜负；当 n 足够大，增长率 n² 终将压倒 n 与常数。这正是讲义第 11–13 页的交叉点结论。</Note>
        </div>
      </div>
    </Panel>
  )
}

export default function L02() {
  return (
    <div>
      <LectureHero
        number="02"
        title="算法与复杂度"
        en="Analysis of Algorithms · Algorithms and Complexity"
        keywords={[
          '输入规模 Input Size', '成本模型 Cost Model', '操作计数 Operation Counting',
          '上界 Upper Bound', '下界 Lower Bound', '增长率 Growth Rate',
          '渐近记号 Asymptotic Notation', '大 O Big-O', '最优复杂度 Optimal Complexity',
        ]}
        intro="从问题实例到成本度量：规模 n 决定输入，算法决定操作次数，成本模型决定如何折算为时间。小 n 看常数因子，大 n 看增长率；上界给出一个算法能保证多少，下界说明任何算法至少要付出多少。" />
      <Section index="01" title="输入、输出与成本模型" en="Input, output and cost measures">
        <p className="lead">讲义从“成对差值”问题出发：输入是 n 个数，输出是完整的 n×n 表 D[i,j] = |A[i] − A[j]|。程序 = 数据结构 + 算法；分析时先确定输入规模，再选定成本度量 C<sub>A</sub>(n)。</p>
        <div className="grid-2">
          <Panel title="输入规模怎么选" accent="blue">
            <MiniTable head={['计算问题', '自然规模度量', '输入规模']} rows={[
              ['求一组整数之和', '整数个数', 'n'],
              ['排序一个列表', '元素个数', 'n'],
              ['m×k 矩阵乘 k×n 矩阵', '两个矩阵的维数', 'mk + kn'],
              ['解 p×q 线性方程组 Ax=b', '矩阵维数与向量长度', 'pq + p'],
            ]} caption="讲义第 6 页：规模必须依据问题自然选定。" />
            <Note tone="info">矩阵乘 n×n 矩阵时，输入条目 N = 2n²，而标准乘法要 n³ 次乘法——因此要说清“n 度量的是什么”。</Note>
          </Panel>
          <Panel title="成本度量的三条标准" accent="green">
            <p className="prose">对算法 A 与规模 n，定义 C<sub>A</sub>(n) 为 A 使用的某种资源的量。它应：①度量我们真正关心的资源；②是可以比较的数值；③能预测更大输入上的成本。最常用的是时间与空间成本。</p>
            <Formula tex={String.raw`C_A(n)=\text{amount of one chosen resource used by }A`} block />
            <Note tone="warn">运行时间的声称在 computational model 明确之前是不完整的（讲义第 38 页）：乘法昂贵，还是所有原语代价相同，会改变排名。</Note>
          </Panel>
        </div>
      </Section>
      <Section index="02" title="操作计数与交叉点" en="Operation counting and crossover points">
        <CostModelLab />
      </Section>
      <Section index="03" title="增长率与渐近记号" en="Growth of functions & asymptotic notation">
        <div className="grid-2"><GrowthLab /><BigOJudge /></div>
        <Note tone="success">常见增长率由慢到快：<Formula tex={String.raw`1 \prec \log n \prec \sqrt n \prec n \prec n\log n \prec n^2 \prec n^3 \prec 2^n`} />。渐近分析忽略常数与低阶项，让不同规模下的比较变得可操作。</Note>
      </Section>
      <Section index="04" title="最好、最坏与平均" en="Best, worst and average cases">
        <p className="lead">固定输入规模 n 时，实际成本仍随具体实例变化。设 𝒥<sub>n</sub> 是所有规模 n 的输入，c<sub>A</sub>(I) 是算法 A 在实例 I 上的成本。</p>
        <MiniTable head={['情形', '定义', '含义']} rows={[
          ['最好 Best', <Formula key="b" tex={String.raw`B_A(n)=\min_{I\in\mathcal J_n} c_A(I)`} />, '最有利的输入'],
          ['最坏 Worst', <Formula key="w" tex={String.raw`W_A(n)=\max_{I\in\mathcal J_n} c_A(I)`} />, '对任意输入的保证'],
          ['平均 Average', <Formula key="a" tex={String.raw`E_A(n)=\sum_{I\in\mathcal J_n} p(I)\,c_A(I)`} />, '在概率分布 p 下的期望成本'],
        ]} />
        <Note tone="info">线性查找在 n 固定时仍可能是 1 次比较（命中首位）或 n 次比较（命中末位或缺失）；最坏情形常用于给出可靠保证。</Note>
      </Section>
      <Section index="05" title="上界、下界与最优性：汉诺塔" en="Upper bound, lower bound and optimality">
        <div className="grid-2">
          <Panel title="精确代价：上界" accent="blue">
            <p className="prose">汉诺塔模型的第一步是“把 n−1 个盘子从 A 移到 B，用 C 作缓冲”，再移最大盘，最后把 n−1 个盘移到 C。递归式 f(1)=1, f(n)=2f(n−1)+1，解得：</p>
            <Formula tex={String.raw`f(n)+1=2\bigl(f(n-1)+1\bigr)=\cdots=2^{n-1}\bigl(f(1)+1\bigr)=2^n`} block />
            <Formula tex={String.raw`f(n)=2^n-1`} block caption="这是该算法的精确成本，也给出问题所需步数的一个上界。" />
          </Panel>
          <Panel title="匹配下界：最优性" accent="amber">
            <p className="prose">任意合法解法中，最大盘 n 的第一次移动之前，其余 n−1 个盘必须已堆到第三根柱；最后一次移动之后，又必须把 n−1 个盘移到目标柱。两段不重叠，加上最大盘至少动一次：</p>
            <Formula tex={String.raw`g(n)\ge g(n-1)+1+g(n-1)=2g(n-1)+1\ \Longrightarrow\ g(n)\ge 2^n-1`} block />
            <Formula tex={String.raw`2^n-1\le \mathrm{OPT}(n)\le 2^n-1\ \Longrightarrow\ \mathrm{OPT}(n)=2^n-1`} block caption="上界与下界相遇，说明递归算法是最优的。" />
          </Panel>
        </div>
        <Note tone="warn">64 个盘子按每秒一步需要 2⁶⁴−1 秒 ≈ 5.845×10¹¹ 年。指数增长的“增长”远比常数因子可怕——这正是渐近分析要揭示的。</Note>
      </Section>
      <Section index="06" title="检查一下理解" en="Quick check">
        <div className="grid-2">
          <Quiz
            question="关于上界（upper bound）与下界（lower bound），下列说法正确的是？"
            options={['上界说明每个算法都必须付出的代价', '下界是某个算法的成本保证', '上界由某个算法给出，下界适用于所有算法', '两者都只针对最优算法']
            }
            answer={2}
            explanation="上界：存在一个算法最多用这么多资源，是成本保证；下界：任何合法算法都至少需要这么多，刻画问题难度。两者相遇即证明最优。"
          />
          <Quiz
            question="按渐近记号，f(n) = 3n² + 5n + 2 属于下列哪一类？"
            options={['O(n)', 'O(n²)', 'O(n³)', 'Θ(1)']}
            answer={1}
            explanation="渐近分析忽略常数系数与低阶项：主导项是 n²，故 f(n) = Θ(n²)，自然也属于 O(n²)。"
          />
        </div>
      </Section>
    </div>
  )
}
