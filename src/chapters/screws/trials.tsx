import type { Trial } from "../../experiments/Forecast";
import { Num } from "../cams/Controls";
import { drive, driveValue, pair, pairValue, profiles, thread, threadValue, wheel, wheelValue } from "./settings";

export const trials = {
  sliding: {
    prompt:"升角 7°，f = 0.12。把矩形牙改成半角 15° 的梯形牙，轴向力还能反驱吗？",
    options:["仍能反驱","转为自锁","恰好临界"], correct:1,
    target:driveValue({lambda:7,f:.12,beta:15,load:3,height:16}),
    reason:"矩形牙的摩擦角约 6.84°。换成梯形牙，f / cos β 增大，当量摩擦角升到 7.08°，略高于升角。比较两个角才能判定自锁。",
    setting:v=>{
      const {lambda,f,beta,load,height}=drive(v);
      return <>λ <Num n={lambda} dp={1} width={4}/>°　f <Num n={f} width={4}/>　β <Num n={beta} dp={0} width={2}/>°　F <Num n={load} dp={1} width={3}/> kN　H {height} mm</>;
    },
    calculate:v=>{
      const {rho,forward,torque,pressure,locked,overload}=drive(v);
      return [
        <>ρᵥ = arctan(f / cos β) ≈ <Num n={rho} dp={3}/>°　{locked?"λ ≤ ρᵥ，自锁":"λ > ρᵥ，可反驱"}</>,
        <>η = tan λ / tan(λ + ρᵥ) ≈ <Num n={100*forward} width={5}/>%</>,
        <>T = Fd₂ tan(λ + ρᵥ) / 2 ≈ <Num n={torque}/> N·m</>,
        <>p = 2F / (πd₂H) ≈ <Num n={pressure} width={5}/> MPa　{overload?"超过 8 MPa":"面压合格"}</>,
      ];
    },
  },
  differential: {
    prompt:"两段都是右旋单头，螺距分别为 1.00 和 0.95 mm。手轮正转一圈，滑台走多远？",
    options:["0.05 mm","0.95 mm","1.95 mm"], correct:0,
    target:wheelValue({first:1,second:.95,opposite:false,turns:1}),
    reason:"丝杠向右移 1.00 mm，滑台相对丝杠向左移 0.95 mm。两次移动方向相反，滑台只向右走 0.05 mm，相当于把第一段进给细分 20 倍。",
    setting:v=>{
      const {first,second,opposite,turns}=wheel(v);
      return <>{opposite?"异旋":"同旋"}　P₁ <Num n={first} width={4}/> mm　P₂ <Num n={second} width={4}/> mm　<Num n={turns} width={5}/> 转</>;
    },
    calculate:v=>{
      const {first,second,opposite,turns,step,travel,ratio}=wheel(v);
      return [
        <>s = <Num n={first} width={4}/> {opposite?"+":"−"} <Num n={second} width={4}/> = <Num n={step} width={5}/> mm/转</>,
        <>x = <Num n={turns} width={5}/> × <Num n={step} width={5}/> = <Num n={travel} dp={4} width={7}/> mm</>,
        ratio===null?"每转净位移为零，不能用它作除数。":<>P₁ / |s| ≈ <Num n={ratio}/></>,
      ];
    },
  },
  overview: {
    prompt:"螺母固定。螺距 4 mm、中径 20 mm，右旋单头改为双头。丝杠正转一圈，导程与升角怎样变？",
    options:["都不变","都恰好加倍","导程加倍，升角略小于两倍"], correct:2,
    target:threadValue({pitch:4,diameter:20,starts:2,left:false,profile:1}),
    reason:"沿同一条螺旋线走一圈要跨过两个螺距。导程从 4 变成 8 mm，升角从 3.64° 变为 7.26°。正切值恰好加倍，角度本身没有加倍。",
    setting:v=>{
      const {left,starts,pitch,diameter,profile}=thread(v);
      return <>{left?"左":"右"}旋{starts}头 · {profiles[profile]}　P <Num n={pitch} dp={1} width={3}/> mm　d₂ {diameter} mm</>;
    },
    calculate:v=>{
      const {starts,pitch,circumference,lead,lambda,travel}=thread(v);
      return [
        <>Pₕ = {starts} × <Num n={pitch} dp={1} width={3}/> = <Num n={lead} dp={1} width={4}/> mm</>,
        <>λ = arctan(<Num n={lead} dp={1} width={4}/> / <Num n={circumference}/>) ≈ <Num n={lambda} width={5}/>°</>,
        <>正转一圈，丝杠位移 <Num n={travel} dp={1} width={5}/> mm</>,
      ];
    },
  },
  ball: {
    prompt:"升角 5°。双螺母原有 12 μm 空回，垫片调入 12 μm 后，反向指令为 8 μm。此时怎样？",
    options:["仍在走空程","走 8 μm，尚未预紧","走 8 μm，已自锁"], correct:1,
    target:pairValue({lambda:5,adjust:12,reversal:8,reverse:true}),
    reason:"调入量刚好抵消初隙，还没有弹性压陷。继续调入才产生预紧。消除空回不保证自锁，滚珠副仍可反驱，竖直轴要另设防坠措施。",
    setting:v=>{
      const {lambda,adjust,reversal,reverse}=pair(v);
      return <>{reverse?"反驱":"正驱"}　λ <Num n={lambda} dp={1} width={4}/>°　调入 <Num n={adjust} dp={0} width={2}/> μm　换向 <Num n={reversal} dp={0} width={2}/> μm</>;
    },
    calculate:v=>{
      const {play,lost,travel,u,preload,stiffness,ball,sliding,reverse}=pair(v);
      const direction=reverse?"reverse":"forward";
      return [
        <>滑动 η <Num n={100*sliding[direction]} width={5}/>%　滚珠 η <Num n={100*ball[direction]} width={5}/>%</>,
        <>剩余间隙 <Num n={play} dp={0} width={2}/> μm，空走 <Num n={lost} dp={0} width={2}/> μm，实走 <Num n={travel} dp={0} width={2}/> μm</>,
        <>每母压陷 u = <Num n={u} dp={1} width={3}/> μm，预紧力 <Num n={preload}/> N</>,
        <>两侧接触刚度之和 72√u ≈ <Num n={stiffness}/> N/μm</>,
      ];
    },
  },
} satisfies Record<string, Trial>;
