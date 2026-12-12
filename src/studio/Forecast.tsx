import { beamReactions, direction, exampleBeam, inclineForces } from "../mechanics";
import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { Readout } from "./Moment";

type Trial = {
  prompt:string;
  options:string[];
  correct:number;
  target:number;
  reason:string;
  setting:(value:number)=>string;
  calculate:(value:number)=>string[];
};
const trials:Record<string,Trial>={
  "statics/equilibrium": {
    prompt:"把 120 N 的载荷从距 A 两米移到五米，哪端反力会增大？",
    options:["A 端","B 端","都不变"],correct:1,target:5,
    reason:"对 A 取矩，载荷的力臂变长。B 端的力臂仍是 6 m，反力就要从 40 N 增到 100 N。",
    setting: x => "距 A "+x.toFixed(1)+" m",
    calculate: x => {
      const { spanMeters, loadNewtons } = exampleBeam;
      const { left, right } = beamReactions(exampleBeam, x);
      return [
        "Bᵧ = "+loadNewtons+" × "+x.toFixed(1)+" ÷ "+spanMeters+" = "+Math.round(right)+" N",
        "Aᵧ = "+loadNewtons+" − "+Math.round(right)+" = "+Math.round(left)+" N",
      ];
    },
  },
  "statics/friction": {
    prompt:"静摩擦因数为 0.30。把斜面从 15° 抬到 18°，物块还能静止吗？",
    options:["能静止","会下滑"],correct:1,target:18,
    reason:"18° 时需要约 30.90 N 的摩擦力，超过 28.53 N 的上限。物块将沿斜面下滑。",
    setting: x => "倾角 "+x.toFixed(1)+"°",
    calculate: value => {
      const { demand, limit } = inclineForces(value);
      return [
        "所需 = 100 sin "+value.toFixed(1)+"° ≈ "+demand.toFixed(2)+" N",
        "上限 = 30 cos "+value.toFixed(1)+"° ≈ "+limit.toFixed(2)+" N",
      ];
    },
  },
  "statics/force-properties": {
    prompt:"力与 x 轴正向的夹角变成 120°，哪个投影为负？",
    options:["水平投影","竖直投影","两个都负"],correct:0,target:120,
    reason:"120° 指向左上方，水平分量向左，竖直分量仍向上。",
    setting: x => "方向角 "+x+"°",
    calculate:value=>[
      "Fₓ / F = cos "+value+"° ≈ "+direction(value).x.toFixed(2),
      "Fᵧ / F = sin "+value+"° ≈ "+direction(value).y.toFixed(2),
    ],
  },
  "introduction/requirements": {
    prompt:"指令保持 10.000 mm，实测变成 10.006 mm。偏差怎么变？",
    options:["变成 +6 μm","变成 −6 μm","仍为 −8 μm"],correct:0,target:6,
    reason:"工作台多走了 0.006 mm。实测值减去指令值为正，换算成微米为 +6 μm。",
    setting: x => "实测 "+(10+x/1000).toFixed(3)+" mm",
    calculate:value=>[(10+value/1000).toFixed(3)+" − 10.000 = "+(value/1000).toFixed(3)+" mm"],
  },
};

export function Forecast({path,value,set,initial}: {path:string;value:number;set:(n:number)=>void;initial:number}) {
  const trial=trials[path];
  const [answer,pick]=useState<number>();
  const [done,verify]=useState(false);
  if(!trial) return null;
  return <section className="forecast" aria-label="先猜再验证">
    <p><strong>先猜一猜</strong>{trial.prompt}</p>
    {!done ? <div className="forecast-actions">
      {trial.options.map((title,i)=><button key={title} aria-pressed={answer===i} onClick={()=>pick(i)}>{title}</button>)}
      <button disabled={answer===undefined} onClick={()=>{set(trial.target);verify(true);}}>验证<ArrowRight size={15}/></button>
    </div> : <div className="forecast-result" role="status">
      <small>预测结果 · {trial.setting(trial.target)}</small>
      <p><b>{answer===trial.correct?"猜对了。":"再看一眼。"} </b>{trial.reason}</p>
      <small>随图验算 · {trial.setting(value)}</small>
      {trial.calculate(value).map((line,i)=><div key={i}><Readout text={line}/></div>)}
      <button onClick={()=>{pick(undefined);verify(false);set(initial);}}><RotateCcw size={14}/>再试一次</button>
    </div>}
  </section>;
}
