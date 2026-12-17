import { useState, type ComponentType } from "react";
import { ArrowLeftRight, DraftingCompass, Pin, X } from "lucide-react";
import { Choices, Layer, type Setting } from "./Board";
import { Forecast, type Trial } from "./Forecast";
import "./principle.css";

type Bench = {
  initial: number;
  Drawing: ComponentType<Setting>;
  trial?: Trial;
};

export type Experiment = Bench & {
  alternative?: Bench & { labels: [string,string] };
  afterFirstEquation?: ComponentType;
};

export function Principle({ experiment }: { experiment: Experiment }) {
  const [index, select] = useState(0);
  const other = experiment.alternative;
  if (!other) return <Panel experiment={experiment}/>;
  return <>
    <div role="group" aria-label="切换实验">
      <Choices names={other.labels} active={i=>i===index} choose={select}/>
    </div>
    {/* A pinned value and its prediction belong to a single drawing. */}
    <Panel key={index} experiment={index===0 ? experiment : other}/>
  </>;
}

function Panel({ experiment }: { experiment: Bench }) {
  const { Drawing, initial, trial } = experiment;
  const [value, set] = useState(initial);
  const [reference, pin] = useState<number | null>(null);
  return <>
    <div className="tracing-tools">
      <span><DraftingCompass size={17}/>原理实验</span>
      {reference === null ?
        <button onClick={() => pin(value)}><Pin size={15}/>定格对照</button> :
        <>
          <button disabled={value === reference} onClick={() => {set(reference); pin(value);}}>
            <ArrowLeftRight size={16}/>交换读数
          </button>
          <button aria-label="退出对照" onClick={() => pin(null)}><X size={18}/></button>
        </>}
    </div>
    <div className="tracing-table">
      <Layer.Provider value={reference === null ? "solo" : "current"}>
        <Drawing value={value} set={set}/>
      </Layer.Provider>
      {reference !== null && <div className="tracing" role="group" aria-label="定格读数">
        <Layer.Provider value="reference"><Drawing value={reference} set={() => {}}/></Layer.Provider>
      </div>}
    </div>
    {trial && <Forecast trial={trial} value={value} set={set} initial={initial}/>}
  </>;
}
