import { Digits } from "../../experiments/Digits";
import type { Trial } from "../../experiments/Forecast";
import {
  coolingPaths, couponReading, coupons, elasticGauge, finishReading, gaugeReading, heatCycle, instrument, tensileTest,
} from "../../experiments/mechanics";

export const gauges = {
  load:instrument([0,10,1],[50,100,5]),
  pull:instrument([0,100,1]),
  samples:instrument([0,4,1]),
  heat:instrument([680,880,100],[0,3,1]),
  film:instrument([0,3,1],[0,10,1]),
  select:instrument([0,4,1],[-20,20,1],[0,200,10]),
};

export function num(n:number, columns=5, decimals=1) {
  const text=n.toFixed(decimals);
  return <Digits columns={columns}>{Number(text)===0?(0).toFixed(decimals):text}</Digits>;
}
const integer=(n:number)=>num(n,3,0);

export const trials = {
  load:{
    prompt:"同一材料、同样的标距。保持 10 kN 拉力，把截面积从 50 加到 100 mm²，伸长量怎么变？",
    options:["加倍","减半","不变"],correct:1,target:gauges.load.encode(10,100),
    reason:"应力从 200 降为 100 MPa。弹性模量不变，50 mm 长的标距段只伸长 0.025 mm。",
    setting:v=>{const [f,a]=gauges.load.decode(v);return <>F = {integer(f)} kN · A₀ = {integer(a)} mm²</>},
    calculate:v=>{
      const [f,a]=gauges.load.decode(v),r=elasticGauge(f*1000,a);
      return [<>σ = {integer(f)} × 1000 / {integer(a)} ≈ {num(r.stress)} MPa</>,
        <>ΔL = 50 × σ / 200 000 ≈ {num(r.extension,6,4)} mm</>];
    },
  },
  pull:{
    prompt:"越过抗拉强度点，继续拉到颈缩末期。按原面积计算的工程应力怎样变化？",
    options:["继续升高","保持峰值","下降"],correct:2,target:100,
    reason:"局部截面收缩，试样承受的拉力已从峰值回落。工程应力仍除以原面积。颈部实际面积更小，不能据此断定真应力也下降。",
    setting:v=><>{tensileTest(v).stage} · ε = {num(tensileTest(v).strain*100,6,3)}%</>,
    calculate:v=>{
      const r=tensileTest(v);
      return [<>工程应力 F / A₀ ≈ {num(r.stress)} MPa</>,
        <>弹性恢复 σ / E ≈ {num(r.stress/r.E*100,5,3)}%</>,
        <>卸载残余 ε − σ / E ≈ {num(r.residual*100,6,3)}%</>];
    },
  },
  samples:{
    prompt:"合金钢试样强度 780 MPa、密度 7.8 g/cm³，铝合金为 324 MPa、2.7 g/cm³。哪件的比强度高？",
    options:["铝合金","合金钢","相同"],correct:0,target:3,
    reason:"铝合金的比强度为 120 kJ/kg，合金钢为 100 kJ/kg。若外形尺寸相同，铝合金弹性模量较低，受同样的力时变形更大。",
    setting:i=>coupons[i].name+"试样",
    calculate:i=>{
      const r=couponReading(i);
      return [<>σᵦ / ρ = {integer(r.strength)} / {num(r.density,4,2)} ≈ {num(r.specific)} kJ/kg</>,
        <>E = {integer(r.modulus)} GPa　α = {integer(r.alpha)} μm/(m·K)</>];
    },
  },
  heat:{
    prompt:"初始为珠光体的共析钢只加热到 680 ℃，再快速冷却，能得到高硬度马氏体吗？",
    options:["能，只要冷得快","不能，未奥氏体化"],correct:1,target:gauges.heat.encode(680,2),
    reason:"这次没有进入奥氏体区。即使冷却很快，也没有可供转变的奥氏体。再试 780 ℃ 充分保温后的急冷。",
    setting:v=>{const [t,p]=gauges.heat.decode(v);return <>{integer(t)} ℃ · {coolingPaths[p]}</>},
    calculate:v=>{
      const [t,p]=gauges.heat.decode(v),r=heatCycle(t,p);
      return [<>{r.transformed?"充分奥氏体化":"未奥氏体化"} → {r.structure}</>,
        <>示例硬度 {integer(r.hardness)} HRC　相对韧性{r.toughness}</>];
    },
  },
  film:{
    prompt:"钢轴与孔原有 30 μm 直径间隙。只在轴上均匀电镀 15 μm 镍，剩多少间隙？",
    options:["15 μm","0 μm","−15 μm"],correct:1,target:gauges.film.encode(0,5),
    reason:"轴的直径两边都向外增加 15 μm，直径共增 30 μm，恰好用尽间隙。换成转化膜要先分清向外增长的部分。",
    setting:v=>{const [i,s]=gauges.film.decode(v),r=finishReading(i,s);return <>{r.name} · {num(r.thickness,4)} μm</>},
    calculate:v=>{
      const [i,s]=gauges.film.decode(v),r=finishReading(i,s);
      return [<>单侧增高 {num(r.thickness)} × {r.ratio.toFixed(1)} = {num(r.outward,5,2)} μm</>,
        <>直径间隙 30 − {num(r.increase)} = {num(r.clearance)} μm</>];
    },
  },
  select:{
    prompt:"测杆长 100 mm，截面 25 mm²。温升 10 K、拉力 100 N，限值分别为 15 和 4 μm。换成铝合金会怎样？",
    options:["只有温漂超限","只有伸长超限","两项都超限"],correct:2,target:gauges.select.encode(3,10,100),
    reason:"自由热伸长 23 μm，受力伸长约 5.71 μm，两项均超限。比强度高仍不能保证测量稳定。",
    setting:v=>{const [i,t,f]=gauges.select.decode(v);return <>{coupons[i].name} · ΔT = {integer(t)} K · {integer(f)} N</>},
    calculate:v=>{
      const [i,t,f]=gauges.select.decode(v),r=gaugeReading(i,t,f);
      return [<>热伸长 {integer(coupons[i].alpha)} × 0.1 × {integer(t)} = {num(r.thermal,6)} μm</>,
        <>受力伸长 FL / (EA) ≈ {num(r.elastic,6,2)} μm</>];
    },
  },
} satisfies Record<string,Trial>;
