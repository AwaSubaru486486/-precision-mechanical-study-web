import type { ReactNode } from "react";
import { Digits } from "../Digits";
import { beamReactions, direction, exampleBeam, inclineForces } from "../mechanics";

export type Trial = {
  prompt:string;
  options:string[];
  correct:number;
  target:number;
  reason:string;
  setting:(value:number)=>ReactNode;
  calculate:(value:number)=>ReactNode[];
};
export const trials = {
  beam: {
    prompt:"把 120 N 的载荷从距 A 两米移到五米，哪端反力会增大？",
    options:["A 端","B 端","都不变"],correct:1,target:5,
    reason:"对 A 取矩，载荷的力臂变长。B 端的力臂仍是 6 m，反力就要从 40 N 增到 100 N。",
    setting: x => "距 A "+x.toFixed(1)+" m",
    calculate: x => {
      const { spanMeters, loadNewtons } = exampleBeam;
      const { left, right } = beamReactions(exampleBeam, x);
      return [
        <>Bᵧ = {loadNewtons} × {x.toFixed(1)} ÷ {spanMeters} = <Digits columns={3}>{Math.round(right)}</Digits> N</>,
        <>Aᵧ = {loadNewtons} − <Digits columns={3}>{Math.round(right)}</Digits> = <Digits columns={3}>{Math.round(left)}</Digits> N</>,
      ];
    },
  },
  friction: {
    prompt:"静摩擦因数为 0.30。把斜面从 15° 抬到 18°，物块还能静止吗？",
    options:["能静止","会下滑"],correct:1,target:18,
    reason:"18° 时需要约 30.90 N 的摩擦力，超过 28.53 N 的上限。物块将沿斜面下滑。",
    setting: x => <>倾角 <Digits columns={4}>{x.toFixed(1)}</Digits>°</>,
    calculate: value => {
      const { demand, limit } = inclineForces(value);
      return [
        <>所需 = 100 sin <Digits columns={4}>{value.toFixed(1)}</Digits>° ≈ <Digits columns={5}>{demand.toFixed(2)}</Digits> N</>,
        <>上限 = 30 cos <Digits columns={4}>{value.toFixed(1)}</Digits>° ≈ <Digits columns={5}>{limit.toFixed(2)}</Digits> N</>,
      ];
    },
  },
  projection: {
    prompt:"力与 x 轴正向的夹角变成 120°，哪个投影为负？",
    options:["水平投影","竖直投影","两个都负"],correct:0,target:120,
    reason:"120° 指向左上方，水平分量向左，竖直分量仍向上。",
    setting: x => <>方向角 <Digits columns={3}>{x}</Digits>°</>,
    calculate:value=>[
      <>Fₓ / F = cos <Digits columns={3}>{value}</Digits>° ≈ <Digits columns={5}>{direction(value).x.toFixed(2)}</Digits></>,
      <>Fᵧ / F = sin <Digits columns={3}>{value}</Digits>° ≈ <Digits columns={5}>{direction(value).y.toFixed(2)}</Digits></>,
    ],
  },
  position: {
    prompt:"指令保持 10.000 mm，实测变成 10.006 mm。偏差怎么变？",
    options:["变成 +6 μm","变成 −6 μm","仍为 −8 μm"],correct:0,target:6,
    reason:"工作台多走了 0.006 mm。实测值减去指令值为正，换算成微米为 +6 μm。",
    setting: x => <>实测 <Digits columns={6}>{(10+x/1000).toFixed(3)}</Digits> mm</>,
    calculate:value=>[<><Digits columns={6}>{(10+value/1000).toFixed(3)}</Digits> − 10.000 = <Digits columns={6}>{(value/1000).toFixed(3)}</Digits> mm</>],
  },
} satisfies Record<string, Trial>;
