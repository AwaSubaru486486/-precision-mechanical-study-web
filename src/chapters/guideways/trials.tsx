import type { Trial } from "../../experiments/Forecast";
import { film, flexure, guideSupport, rolling, slide } from "../../experiments/structures";
import { Num } from "../cams/Controls";

export const faces=["三角形","矩形","燕尾形"];
export const guides=["双簧片","静压油膜","静压气膜"];
export const supportValue=(temp:number,moment:number,mode:number)=>mode*10000+moment*100+temp+40;
export function support(value:number) {
  const mode=Math.floor(value/10000), temp=value%100-40, moment=Math.floor(value/100)%100;
  return {mode,temp,moment,...guideSupport(temp,moment,!!mode)};
}

// Integer ticks, including hundredths of friction. The pin owns the entire setting.
export const slideValue=(e:number,mu:number,L:number,a:number,face:number)=>
  (((face*1000+a)*1000+L)*100+Math.round(100*mu))*1000+e;
export function slider(v:number) {
  const face=Math.floor(v/1e11), a=Math.floor(v/1e8)%1000, L=Math.floor(v/1e5)%1000;
  const mu=(Math.floor(v/1000)%100)/100, e=v%1000;
  return {face,e,mu,L,a,...slide(e,mu,L,a)};
}

export const cageValue=(S:number,n:number,u:number)=>(u*100+n)*1000+S;
export function cage(v:number) {
  const S=v%1000,n=Math.floor(v/1000)%100,u=Math.floor(v/100000);
  return {S,n,u,...rolling(S,n,u)};
}
export const microValue=(x:number,mode:number,position:number,ports:number)=>
  ((mode*10+ports)*100+position)*100+Math.round(x*10)+30;
export function micro(v:number) {
  const mode=Math.floor(v/1e5),ports=Math.floor(v/1e4)%10,position=Math.floor(v/100)%100,x=(v%100-30)/10;
  return {mode,ports,position,x,...flexure(x),...film(position,ports)};
}

export const trials={
  overview:{
    prompt:"力封导轨承受 600 N，跨距 80 mm。温差为零，倾覆力矩加到 32 N·m，哪一侧先失去接触？",
    options:["卸载侧","加压侧","两侧都不脱离"],correct:0,target:supportValue(0,32,0),
    reason:"绕加压侧取矩，重力只能抵抗 24 N·m。继续平衡需要另一侧向下拉住滑台，单靠重力办不到。换自封式观察压板。",
    setting:v=>{const {mode,temp,moment}=support(v);return <>{mode?"自封":"力封"}　ΔT = <Num n={temp} dp={0} width={3}/> K　M = {moment} N·m</>;},
    calculate:v=>{
      const {low,clearance,state}=support(v);
      return [<>所需小反力 = 300 − M / 0.08 = <Num n={low} dp={0} width={4}/> N</>,
        <>Δ = 12 − 0.6 ΔT = <Num n={clearance} dp={1} width={5}/> μm　{state}</>];
    },
  },
  sliding:{
    prompt:"接触长度 60 mm，摩擦系数 0.25。把推力移到偏心距 120 mm 处，再增加推力能否消除卡死？",
    options:["可以，推力增加","不能，恰到临界","要看导轨面压"],correct:1,target:slideValue(120,.25,60,60,0),
    reason:"对角接触的法向力随推力同比增长，两个摩擦上限之和恰等于推力。缩小偏心距或加长滑块才能降低这个比值。",
    setting:v=>{const {e,mu,L,a,face}=slider(v);return <>{faces[face]}　e = {e} mm，μ = <Num n={mu} width={4}/>，L = {L} mm，a = {a} mm</>;},
    calculate:v=>{
      const {mu,e,L,ratio,state,normal,pressure,overload}=slider(v);
      return [<>2 × <Num n={mu} width={4}/> × {e} / {L} = <Num n={ratio} dp={3} width={5}/>　{state}</>,
        <>重载侧 F = 300 + 6000 / a ≈ <Num n={normal}/> N</>,
        <>p = F / (10L) ≈ <Num n={pressure} dp={3}/> MPa　{overload?"超限":"合格"}</>];
    },
  },
  rolling:{
    prompt:"保持架有 8 个球位，节距 8 mm，限动槽长 104 mm。滑台从起点走 80 mm，保持架在哪里？",
    options:["还余 20 mm","越过槽端","恰到槽端"],correct:2,target:cageValue(80,8,8),
    reason:"保持架长 64 mm，可移动 40 mm。上下接触点速度一动一静，保持架只走滑台行程的一半。",
    setting:v=>{const {S,n,u}=cage(v);return <>S = {S} mm，{n} 球，调入 {u} μm</>;},
    calculate:v=>{
      const {S,length,margin,travel,state,stiffness}=cage(v);
      return [<>槽余量 = 104 − {length} − {S} / 2 = <Num n={margin} dp={1}/> mm</>,
        <>实际架移 <Num n={travel} dp={1}/> mm　{state}</>,<>接触刚度 <Num n={stiffness}/> N/μm</>];
    },
  },
  other:{
    prompt:"双簧片向右移 2 mm，再改为向左移 2 mm。台面的寄生位移如何变化？",
    options:["仍向下，大小不变","改向上","变为零"],correct:0,target:microValue(-2,0,6,3),
    reason:"小位移下，簧片的竖直投影缩短量与横移的平方成正比。反向弯曲不会把缩短变成伸长。",
    setting:v=>{const {mode,x,position,ports}=micro(v);return mode?<>{guides[mode]}　{position} mm，{ports} 孔</>:<>双簧片　x = <Num n={x} dp={1} width={4}/> mm</>;},
    calculate:v=>{
      const {mode,ports,drop,shift}=micro(v);
      return mode?[<>等刚度腔的平均误差 = Σeᵢ / {ports} ≈ <Num n={shift}/> μm</>]
        :[<>下降量 ≈ 3x² / (5 × 60) = <Num n={drop} dp={1}/> μm</>];
    },
  },
} satisfies Record<string,Trial>;
