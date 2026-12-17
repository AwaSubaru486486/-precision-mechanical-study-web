import type { Trial } from "../../experiments/Forecast";
import { beltRig, beltTravel, openBelt, timing, traction, wedge, type Load, type Timing } from "../../experiments/drives";
import { Num } from "../cams/Controls";

const {r1,r2}=beltRig;
export const rigValue=(center:number,angle:number)=>center*361+angle;
export function rig(value:number) {
  const center=Math.floor(value/361);
  return {drive:openBelt(r1,r2,center),angle:value%361,ratio:r2/r1};
}

// Preserve the exact limit between whole-newton slider ticks. A pinned
// critical setting keeps its own f, wrap, speed and preload when swapped.
export const baseLoad:Load={demand:120,preload:200,friction:.3,wrap:166,speed:10};
export type Bench=Load & {critical:boolean; stress:boolean};
export function loadValue({demand,preload,friction,wrap,speed,critical,stress}:Bench) {
  return ((((Number(stress)*100+speed)*100+Math.round(friction*100))*1000+wrap)*1000+preload)*1000+(critical?999:demand);
}
export function load(value:number) {
  const demand=value%1000;
  const config:Bench={
    demand,critical:demand===999,preload:Math.floor(value/1e3)%1000,wrap:Math.floor(value/1e6)%1000,
    friction:(Math.floor(value/1e9)%100)/100,speed:Math.floor(value/1e11)%100,stress:value>=1e13,
  };
  if(config.critical) config.demand=traction(config).limit;
  const result=traction(config);
  return {config,result,slip:result.state==="整体打滑"};
}

export const pair:Timing={z1:12,z2:48,pitch:5,center:180};
export const pairValue=({z1,z2,pitch,center}:Timing)=>((z1*100+z2)*100+pitch)*1000+center;
export function pulleys(value:number):Timing {
  return {z1:Math.floor(value/1e7),z2:Math.floor(value/1e5)%100,pitch:Math.floor(value/1e3)%100,center:value%1000};
}
export const grooves=["双侧接触","仅槽底接触"];
export const grooveValue=(angle:number,f:number,mode:number)=>(100*mode+Math.round(f*100))*100+angle;
export function groove(value:number) {
  const angle=value%100,f=(Math.floor(value/100)%100)/100,mode=Math.floor(value/1e4);
  return {angle,f,mode,effective:mode?f:wedge(f,angle)};
}

export const travelValue=(input:number,radius:number)=>radius*200+input+60;
export const travel=(value:number)=>beltTravel(value%200-60,Math.floor(value/200));

export const trials={
  overview:{
    prompt:"两轮直径不变，把中心距从 245 mm 缩到 180 mm。小轮包角和理想传动比怎样变？",
    options:["都减小","包角减小，速比不变","包角增大，速比不变"],correct:1,target:rigValue(180,90),
    reason:"两轮半径相差 30 mm。中心距越短，公切线越斜，小轮被带包住的部分越少。无滑动时速比只由直径比决定。",
    setting:v=><>a = <Num n={rig(v).drive.center} dp={0} width={3}/> mm</>,
    calculate:v=>{
      const {drive,ratio}=rig(v);
      return [<>α₁ = 180° − 2 arcsin(30 / <Num n={drive.center} dp={0} width={3}/>)</>,
        <>α₁ ≈ <Num n={drive.alpha}/>°　i = 156 / 96 = <Num n={ratio} dp={3} width={5}/></>];
    },
  },
  mechanics:{
    prompt:"初拉力 200 N，摩擦系数 0.30，小轮包角 166°。要求有效拉力 180 N，会怎样？",
    options:["恰好临界","仍能稳定传动","发生整体打滑"],correct:2,
    target:loadValue({...baseLoad,demand:180,critical:false,stress:false}),
    reason:"把包角换成弧度，临界张力比约为 2.385。按张力和 400 N 算，最多可提供约 163.66 N。需求超过上限，不能继续用静摩擦公式求滑后的实际张力。",
    setting:v=>{
      const {config:c}=load(v);
      return <>需求 <Num n={c.demand}/> N，F₀ = <Num n={c.preload} dp={0} width={3}/> N，f = <Num n={c.friction} width={4}/>，α₁ = <Num n={c.wrap} dp={0} width={3}/>°，<span className="drive-unit">v = <Num n={c.speed} dp={0} width={2}/> m/s</span></>;
    },
    calculate:v=>{
      const {config,result,slip}=load(v);
      return [<>k = exp(f α₁) ≈ <Num n={result.ratio} dp={3} width={5}/>（α₁ 用弧度）</>,
        <>上限 = 2F₀ (k − 1) / (k + 1) ≈ <span className="drive-unit"><Num n={result.limit}/> N</span></>,
        <>{slip?"临界时":"当前"} F₁ − F₂ = <Num n={result.transmitted}/> N　{result.state}</>,
        <>{slip?"临界时":"当前"} P = (F₁ − F₂) v ≈ <Num n={result.transmitted*config.speed/1000} dp={3}/> kW</>];
    },
  },
  timing:{
    prompt:"12 齿小轮带动 48 齿大轮。换成同齿数的 8 mm 节距带轮和配套带，原来的 5 mm 节距传动比会变吗？",
    options:["变为 6.4","仍为 4","变为 2.5"],correct:1,target:pairValue({...pair,pitch:8}),
    reason:"小轮每转一圈带走 12 个齿距，大轮只转四分之一圈。节距同时放大两个节圆，约去后只剩齿数比。还要重新核对带长与啮合齿数。",
    setting:v=>{
      const c=pulleys(v);
      return <><Num n={c.z1} width={2} dp={0}/> 齿带动 <Num n={c.z2} width={2} dp={0}/> 齿，p = <Num n={c.pitch} width={2} dp={0}/> mm，<span className="drive-unit">a = <Num n={c.center} width={3} dp={0}/> mm</span></>;
    },
    calculate:v=>{
      const c=pulleys(v),{ratio,drive,engaged}=timing(c);
      return [<>i = z₂ / z₁ = <Num n={c.z2} dp={0} width={2}/> / <Num n={c.z1} dp={0} width={2}/> ≈ <Num n={ratio} dp={3} width={5}/></>,
        <>包角 <Num n={drive.alpha}/>°，包住 <Num n={c.z1*drive.alpha/360} width={5}/> 个齿距，按 <Num n={engaged} dp={0} width={2}/> 齿校核。</>];
    },
  },
  groove:{
    prompt:"V 带两侧贴合，槽角 60°，摩擦系数 0.30。等效摩擦系数是多少？",
    options:["0.60","0.30","0.35"],correct:0,target:grooveValue(60,.3,0),
    reason:"每侧法向力只有 sin 30° 的分量支承径向载荷。两侧法向力之和等于径向载荷的两倍，因而可用摩擦力也是平带的两倍。",
    setting:v=>{
      const {angle,f,mode}=groove(v);
      return <>{grooves[mode]}，槽角 {angle}°，f = <Num n={f} width={4}/></>;
    },
    calculate:v=>{
      const {angle,f,mode,effective}=groove(v);
      return [mode?<>仅底面承载，等效系数 = <Num n={f} width={4}/></>
        : <>等效系数 = <Num n={f} width={4}/> / sin {angle/2}° ≈ <Num n={effective} width={5} dp={3}/></>,
        <>径向载荷 100 N，摩擦力上限 ≈ <Num n={100*effective}/> N</>];
    },
  },
  travel:{
    prompt:"输入轮半径 12 mm，收带时转过 60°。把输出轮半径从 30 mm 改为 20 mm，同样的带长让它转过多少度？",
    options:["16°","24°","36°"],correct:2,target:travelValue(60,20),
    reason:"输入轮收带 4π mm。输出轮放出同样的弧长，半径越小，转角越大。用 4π 除以 20 得 π/5 rad，即 36°。",
    setting:v=>{
      const {input,radius}=travel(v);
      return <>输入 {input}°，输出轮半径 {radius} mm</>;
    },
    calculate:v=>{
      const {input,radius,length,output}=travel(v);
      return [<>s = 12 × ({input}° × π / 180°) ≈ <span className="drive-unit"><Num n={length} dp={3} width={7}/> mm</span></>,
        <>φ₂ = s / {radius} ≈ <span className="drive-unit"><Num n={length/radius} dp={3}/> rad</span> ≈ <span className="drive-unit"><Num n={output}/>°</span></>];
    },
  },
} satisfies Record<string,Trial>;
