import type { Trial } from "./trials";
import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { Readout } from "./Moment";

export function Forecast({trial,value,set,initial}: {trial:Trial;value:number;set:(n:number)=>void;initial:number}) {
  const [answer,pick]=useState<number>();
  const [done,verify]=useState(false);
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
