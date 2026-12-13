import type { Trial } from "../../experiments/Forecast";
import { Digits } from "../../experiments/Digits";
import {
  axialRod, cantilever, combinedShaft, doubleShear, instrument, roundShaft, sectionCheck,
} from "../../experiments/mechanics";

export const rigs = {
  cut:instrument([0,24,1],[1,4,1]),
  pull:instrument([-16,16,1],[10,24,1]),
  pin:instrument([0,16,1],[8,16,1],[3,16,1]),
  twist:instrument([-100,100,5],[16,32,1]),
  bend:instrument([0,400,10],[0,300,5]),
  pair:instrument([0,120,5],[0,120,5],[18,32,1]),
};

export function reading(value:number, columns=6, precision=1) {
  const str = value.toFixed(precision);
  return <Digits columns={columns}>{Number(str)===0 ? (0).toFixed(precision) : str}</Digits>;
}
const whole = (x:number) => reading(x,3,0);
const size = (d:number) => <>d = {whole(d)} mm</>;
const load = (f:number) => <>F = {whole(f)} kN</>;
const torque = (t:number) => <>T = {reading(t,4,0)} N·m</>;

export const trials = {
  cut:{
    prompt:"截面 100 mm²，拉力 15 kN。把安全系数从 2 提到 3，哪个量会变小？",
    options:["内力","工作应力","许用应力"], correct:2, target:rigs.cut.encode(15,3),
    reason:"截面还是传递 15 kN。以 300 MPa 为极限，许用应力从 150 降到 100 MPa，原来的杆已不满足要求。",
    setting:v=>{const [f,s]=rigs.cut.decode(v); return <>{load(f)} · S = {s}</>},
    calculate:v=>{
      const [f,s]=rigs.cut.decode(v), r=sectionCheck(f*1000,s);
      return [<>σ = {whole(f)} × 1000 ÷ 100 = {whole(r.stress)} MPa</>,
        <>[σ] = 300 ÷ {s} = {whole(r.allowable)} MPa</>];
    },
  },
  pull:{
    prompt:"长 200 mm 的钢杆承受 10 kN 压力。直径由 10 增至 20 mm，长度变化是多少？",
    options:["−31.8 μm","+31.8 μm","−63.7 μm"],correct:0,target:rigs.pull.encode(-10,20),
    reason:"直径翻倍，面积变成四倍。受压缩短，长度变化为原来的四分之一，仍取负号。",
    setting:v=>{const [f,d]=rigs.pull.decode(v);return <>{load(f)} · {size(d)}</>},
    calculate:v=>{
      const [f,d]=rigs.pull.decode(v), r=axialRod(f*1000,d);
      return [<>A = π × {whole(d)}² / 4 ≈ {reading(r.area)} mm²</>,
        <>σ = {whole(f)} × 1000 / A ≈ {reading(r.stress)} MPa</>,
        <>Δl = σ × 200 / E ≈ {reading(r.extension*1000)} μm</>];
    },
  },
  pin:{
    prompt:"销径 10 mm，中板厚 4 mm。载荷升到 8 kN 时，哪一项先超限？",
    options:["销的双剪","中板挤压","都合格"],correct:1,target:rigs.pin.encode(8,10,4),
    reason:"两个剪面分担载荷，切应力约 50.9 MPa。中板独自传递全部力，挤压应力 200 MPa，超过 160 MPa。",
    setting:v=>{const [f,d,h]=rigs.pin.decode(v);return <>{load(f)} · {size(d)} · t = {whole(h)} mm</>},
    calculate:v=>{
      const [f,d,h]=rigs.pin.decode(v), r=doubleShear(f*1000,d,h);
      return [<>τ = 2F / (πd²) ≈ {reading(r.shear)} MPa</>,
        <>中板 F / (dt) ≈ {reading(r.tongue)} MPa</>,
        <>单耳 F / (2 × d × 6) ≈ {reading(r.cheek)} MPa</>];
    },
  },
  twist:{
    prompt:"同样施加 80 N·m，轴径从 16 加到 32 mm。转角降到原来的多少？",
    options:["1/4","1/8","1/16"],correct:2,target:rigs.twist.encode(80,32),
    reason:"抗扭截面系数随 d³ 变化，最大切应力降到 1/8。转角由极惯性矩控制，随直径四次方反比变化。",
    setting:v=>{const [t,d]=rigs.twist.decode(v);return <>{torque(t)} · {size(d)}</>},
    calculate:v=>{
      const [t,d]=rigs.twist.decode(v), r=roundShaft(t,d);
      return [<>Iₚ = πd⁴ / 32 ≈ {reading(r.polar,7,0)} mm⁴</>,
        <>|τ|max = |T| / Wₚ ≈ {reading(Math.abs(r.tau))} MPa</>,
        <>φ = Tl / (GIₚ) ≈ {reading(r.radians,8,5)} rad</>];
    },
  },
  bend:{
    prompt:"120 N 从跨中移到自由端。根部弯矩的大小翻倍，端部挠度也翻倍吗？",
    options:["正好两倍","超过两倍","不到两倍"],correct:1,target:rigs.bend.encode(120,300),
    reason:"力臂从 150 变到 300 mm，根部弯矩大小从 18 增至 36 N·m。挠度还取决于弯曲段长度，从约 0.211 增至 0.675 mm，变为 3.2 倍。",
    setting:v=>{const [f,a]=rigs.bend.decode(v);return <>F = {whole(f)} N · a = {whole(a)} mm</>},
    calculate:v=>{
      const [f,a]=rigs.bend.decode(v), r=cantilever(f,a);
      return [<>M₀ = −({whole(f)} × {whole(a)}) / 1000 = {reading(r.rootNm,7,2)} N·m</>,
        <>|σ|max = Fa / 800 ≈ {reading(r.maxStress,6,2)} MPa</>,
        <>f = Fa²(3L − a) / (6EI) ≈ {reading(r.tip,6,3)} mm</>];
    },
  },
  pair:{
    prompt:"轴径 20 mm，弯矩 100 N·m，扭矩 80 N·m。按 160 MPa 校核，哪种理论判为超限？",
    options:["只有第三","只有第四","两者都超"],correct:0,target:rigs.pair.encode(100,80,20),
    reason:"同一外缘点的切应力平方在第三理论中乘 4，第四理论中乘 3。当量应力约为 163.1 和 154.9 MPa，分处限值两侧。选用理论须依据材料和准则。",
    setting:v=>{const [m,t,d]=rigs.pair.decode(v);return <>M / T = {whole(m)} / {whole(t)} N·m · {size(d)}</>},
    calculate:v=>{
      const [m,t,d]=rigs.pair.decode(v),r=combinedShaft(m,t,d);
      return [<>σ = {reading(r.normal)} MPa　τ = {reading(r.tau)} MPa</>,
        <>σᵣ₃ = √(σ² + 4τ²) ≈ {reading(r.third,6,2)} MPa</>,
        <>σᵣ₄ = √(σ² + 3τ²) ≈ {reading(r.fourth,6,2)} MPa</>,
        <>φ = {reading(r.degrees,5,3)}°　{r.twistOK?"满足":"超过"} 1° 限值</>];
    },
  },
} satisfies Record<string,Trial>;
