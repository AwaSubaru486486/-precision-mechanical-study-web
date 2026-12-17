import type { Trial } from "../../experiments/Forecast";
import { camLimits, camRig, laws, motion, phases, profile, type Cam } from "../../experiments/drives";
import { Num } from "./Controls";

export type Config = Cam & {angle:number; outside:boolean};
// One numeric snapshot for the whole board, including direction and sweep.
// Two digits each for base, biased eccentricity and roller, three for angle.
export function pack({base,offset,roller,angle,outside,sweep}:Config) {
  const mode = (sweep===60?2:0)+Number(outside);
  return (((mode*100+base)*100+offset+12)*100+roller)*1000+angle;
}
export function read(value:number):Config {
  const flags=Math.floor(value/1e9);
  return {angle:value%1000, roller:Math.floor(value/1000)%100, offset:Math.floor(value/1e5)%100-12,
    base:Math.floor(value/1e7)%100, outside:!!(flags&1), sweep:flags>=2?60:120};
}
export const start = {...camRig,angle:60,outside:false};
export const critical:Config = {...start,base:40,offset:0,roller:24,sweep:60};
export const lawValue = (law:number,angle:number)=>law*361+angle;
export const lawState = (v:number)=>({law:Math.floor(v/361),angle:v%361});
export const allowed = 30;
export const meets = (alpha:number)=>alpha<=allowed+1e-8;
const setting=(v:number)=>{
  const {base,offset,roller,sweep}=read(v);
  return <>{sweep}° 推程，r₀ = <Num n={base} dp={0} width={2}/>，e = <Num n={offset} dp={0} width={3}/>，<span className="drive-unit">rT = <Num n={roller} dp={0} width={2}/> mm</span></>;
};

export const trials = {
  overview:{
    prompt:"由 120° 转到 150°，滚子中心又上升了多少？",
    options:["0 mm","5 mm","10 mm"], correct:0, target:150,
    reason:"120° 已推到最高处。远休止时凸轮仍在转动，导杆的高度却保持不变。",
    setting:v=><>φ = <Num n={v} width={3} dp={0}/>°</>,
    calculate:v=>{
      const {phase,s}=motion(v);
      return [<>{phases[phase]}　s = <Num n={s} width={5}/> mm</>,<>相对 120° 的变化　s − 20 = <Num n={s-20}/> mm</>];
    },
  },
  movement:{
    prompt:"简谐推程接入远休止的瞬间，哪一项跳变？",
    options:["位移","速度","加速度"], correct:2, target:lawValue(2,120),
    reason:"速度已降到零，加速度从 −22.50 mm/s² 跳到零，形成柔性冲击。换成摆线再看同一点。",
    setting:v=><>{laws[lawState(v).law]}，φ = <Num n={v%361} width={3} dp={0}/>°</>,
    calculate:v=>{
      const {angle,law}=lawState(v), l=motion(angle,law,true), r=motion(angle,law);
      return [<>左、右速度　<Num n={l.v}/> → <Num n={r.v}/> mm/s</>,
        law===0 && Math.abs(l.v-r.v)>1e-6 ? "速度突变处有理想冲量，不能用有限加速度表示。"
          : <>左、右加速度　<Num n={l.a}/> → <Num n={r.a}/> mm/s²</>];
    },
  },
  reversal:{
    prompt:"固定凸轮，把导路反转到 −90°，正偏距 6 mm 的导路在哪里？",
    options:["y = 6 mm","y = −6 mm","x = 6 mm"], correct:1, target:90,
    reason:"原导路上的点 (6, u) 顺时针转 90° 后变为 (u, −6)。导路与偏距圆始终相切。",
    setting:v=><>反转 <Num n={-v} dp={0} width={4}/>°</>,
    calculate:v=>{
      const {pitch,s}=profile(camRig,v);
      return [<>沿导路量 s = <Num n={s}/> mm</>,<>滚子中心 (<Num n={pitch.x}/>, <Num n={pitch.y}/>) mm</>];
    },
  },
  coordinates:{
    prompt:"在近休止起点，理论基圆半径 36 mm，滚子半径 8 mm。内包络点离轴心多远？",
    options:["28 mm","36 mm","44 mm"], correct:0, target:pack({...start,angle:300}),
    reason:"休止圆弧的法线通过轴心，向内退 8 mm。运动段要沿公法线偏移，径向相减一般不成立。",
    setting:v=><>{setting(v)}，φ = <Num n={v%1000} dp={0} width={3}/>°，{read(v).outside?"外":"内"}包络</>,
    calculate:v=>{
      const c=read(v), p=profile(c,c.angle), q=c.outside?p.outer:p.inner;
      return [<>Q = P {c.outside?"+":"−"} rT n，PQ = <Num n={c.roller}/> mm</>,<>OQ = √(x′² + y′²) ≈ <Num n={Math.hypot(q.x,q.y)}/> mm</>];
    },
  },
  sizing:{
    prompt:"对心，60° 简谐推程，基圆 40 mm。把滚子半径增至 24 mm，凸轮边缘怎样变化？",
    options:["仍然光滑","恰好变尖","已经反折"], correct:1, target:pack(critical),
    reason:"推程末端左侧 u = 60 mm，s′ = 0，s″ = −90 mm/rad²。ρ = 60² / (60 + 90) = 24 mm。再增大滚子，内包络会反折。",
    setting,
    calculate:v=>{
      const c=read(v), {pressure,rho,margin,edge}=camLimits(c);
      return [<>α 最大 <Num n={pressure.alpha}/>° {meets(pressure.alpha)?"≤":">"} {allowed}°</>,
        <>ρ 最小 <Num n={rho}/> − <Num n={c.roller} dp={0} width={2}/> = <Num n={margin}/> mm，{edge}</>];
    },
  },
} satisfies Record<string,Trial>;
