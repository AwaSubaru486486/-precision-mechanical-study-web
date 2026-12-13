import type { Trial } from "../../experiments/Forecast";
import { Digits } from "../../experiments/Digits";
import { classify, design, distance, extremes, polar, pose, rig } from "../../experiments/kinematics";

export const links=["AB","BC","CD","AD"];
export const lengths=[rig.a,rig.b,rig.c,rig.d];

// Keep letters on the physical bars when choosing a new ground link.
// Rotate the length tuple so classify() always receives the frame in d.
export function inversion(frame:number) {
  const [d,a,b,c]=[...lengths,...lengths].slice(frame,frame+4);
  const result=classify({a,b,c,d});
  const neighbors=[(frame+1)%4,(frame+3)%4];
  const cranks=neighbors.filter(i=>frame===0 || i===0);
  return {...result, neighbors, cranks};
}

export const extended=361, folded=362;
export const crankValue=(a:number,setting:number)=>a*1000+setting;
export function crank(value:number) {
  // Two encoded detents preserve exact collinearity between integer dial ticks.
  const bars={...rig,a:Math.floor(value/1000)}, setting=value%1000;
  const limits=extremes(bars);
  const angle=setting===extended && limits ? limits.extended
    : setting===folded && limits ? limits.folded : setting;
  const state=pose(bars,angle);
  const span=distance(polar(bars.a,angle),{x:bars.d,y:0});
  return {bars,setting,limits,angle,state,span,classification:classify(bars)};
}

export const designValue=(ratio:number,swing:number)=>Math.round(100*ratio)*100+swing;
export function construction(value:number) {
  const ratio=Math.floor(value/100)/100, swing=value%100;
  return {ratio,swing,...design(ratio,swing)};
}

export function Angle({value}: {value:number}) {
  return <><Digits columns={6}>{value.toFixed(2)}</Digits>°</>;
}

export const trials={
  overview:{
    prompt:"AB 从 0° 转到 360°，装配支路保持不变。连杆中点 P 会到哪里？",
    options:["回到起点","停在最高点","沿直线前进"],correct:0,target:360,
    reason:"B 回到起点。给定装配支路后，两圆的交点 C 也回到起点，所以 BC 中点 P 走完一条闭合曲线。",
    setting: value=><>{value>=361?"端点 C":"中点 P"}，输入角 <Digits columns={3}>{value%361}</Digits>°</>,
    calculate: value=>{
      const {B,C}=pose(rig,value%361)!;
      if(value>=361) return ["C 绕 D 往复摆动，CD 始终为 60 mm。",<>摇杆角 ≈ <Angle value={pose(rig,value%361)!.rocker}/></>];
      return [<>以 A 为原点，沿 AD 向右、向上为正</>,
        <>Pₓ = (Bₓ + Cₓ) / 2 ≈ <Digits columns={5}>{((B.x+C.x)/2).toFixed(2)}</Digits> mm</>,
        <>Pᵧ = (Bᵧ + Cᵧ) / 2 ≈ <Digits columns={5}>{((B.y+C.y)/2).toFixed(2)}</Digits> mm</>];
    },
  },
  types:{
    prompt:"四根杆的长度保持不变，改把最短的 AB 固定。两根连架杆中有几根能整周转动？",
    options:["没有","一根","两根"],correct:2,target:0,
    reason:"30 + 100 < 90 + 60。最短杆 AB 作机架时，两根相邻杆 BC、AD 都能相对机架整转。",
    setting: value=>"固定 "+links[value],
    calculate: value=>{
      const {neighbors,cranks,type}=inversion(value);
      return ["连架杆　"+neighbors.map(i=>links[i]).join("、"),
        "可整转　"+(cranks.map(i=>links[i]).join("、")||"无")+"　·　"+type];
    },
  },
  conditions:{
    prompt:"把 AB 加长到 51 mm，保持其余三杆不变。AB 能从 0° 连续转到 180° 吗？",
    options:["能通过","刚好共线","到达前就卡住"],correct:2,target:crankValue(51,180),
    reason:"转到 180° 需要 BD = 151 mm，而 BC 与 CD 伸直后也只有 150 mm。缩短 AB 到 50 mm 试试共线临界。",
    setting: value=>{
      const {bars,angle}=crank(value);
      return <>AB = {bars.a} mm，输入 <Angle value={angle}/></>;
    },
    calculate: value=>{
      const {state,span,limits,classification:{sum,other,margin}}=crank(value);
      return [<>杆长和　{sum} {margin===0?"=":margin>0?"<":">"} {other} mm</>,
        <>BD ≈ <Digits columns={6}>{span.toFixed(2)}</Digits> mm　{!state?"两圆相离":state.gamma===0?"两圆相切":"两圆相交"}</>,
        limits ? <>K = (180° + θ) / (180° − θ) ≈ <Digits columns={5}>{limits.ratio.toFixed(3)}</Digits></>
          : "此例不按普通曲柄摇杆计算整周速比。"];
    },
  },
  design:{
    prompt:"规定快、慢程平均速度之比 K = 1.40，摇杆摆角为 60°。极位夹角 θ 是多少？",
    options:["20°","30°","60°"],correct:1,target:designValue(1.4,60),
    reason:"θ 由行程速比决定。180° × (1.40 − 1) / (1.40 + 1) = 30°。60° 是摇杆绕 D 转过的角度。",
    setting: value=>{
      const {ratio,swing}=construction(value);
      return <>K = {ratio.toFixed(2)}，摆角 {swing}°</>;
    },
    calculate: value=>{
      const {theta,short,long,check}=construction(value);
      return [<>θ = 180° × (K − 1) / (K + 1) ≈ <Angle value={theta}/></>,
        <>AC₁ ≈ {short.toFixed(2)} mm　AC₂ ≈ <Digits columns={6}>{long.toFixed(2)}</Digits> mm</>,
        "a 取两距之差的一半，b 取两距之和的一半。",
        check ? <>回代　K ≈ {check.ratio.toFixed(2)}　摆角 ≈ <Angle value={check.swing}/></> : "需重新选择固定铰 A。"];
    },
  },
} satisfies Record<string,Trial>;
