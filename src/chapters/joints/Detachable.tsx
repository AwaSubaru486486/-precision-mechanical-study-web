import { Board, blue, hot, ink, paper, sequence, type Setting } from "../../experiments/Board";
import { Meter, Num } from "../cams/Controls";
import { Choices } from "../mechanisms/Controls";
import { cases, caseNotes, fasteners, keyBench, keyValue, type KeyBench } from "./trials";

function Fixture({mode,view}:{mode:number; view:number}) {
  const pin=mode===2, broken=pin&&view;
  return <>
    <g strokeWidth="2">
      <rect x="78" y="109" width="284" height="65" fill="url(#section-hatch)"/>
      <g transform={`translate(${broken?36:0} 0)`}>
        <rect x="78" y="51" width="284" height="58" stroke={blue} fill={blue} fillOpacity=".09"/>
        {pin ? <path d="M201 42H239V109H201Z" fill={paper}/> : <>
          <path fill={paper} d={view?"M181 21H259V51H235V109H205V51H181Z":"M205 15H235V109H205Z"}/>
          {sequence(7).map(i=><path key={i} d={`M205 ${56+i*7}l30 6`}/>)}
          {view===1 && <path d="M176 24V51H268V74" stroke={hot} strokeWidth="6"/>}
        </>}
      </g>
      {pin?<path d="M201 109H239V168H201Z" fill={paper}/>:
        view?<path d="M205 109V160H235V109M205 120l30 6m-30 4l30 6m-30 4l30 6" fill={paper}/>:
          <path d="M205 109L220 131L235 109" fill={paper} stroke={hot} strokeWidth="4"/>}
      {broken?<path d="M201 109H275" stroke={hot} strokeWidth="5" strokeDasharray="6 3"/>:
        pin?<path d="M201 51V108M239 110V168" stroke={hot} strokeWidth="5"/>:null}
      <path d={`M22 80H${broken?105:76}M419 141H364`} markerEnd="url(#force-tip)" stroke={hot} strokeWidth="3"/>
    </g>
    <text x="220" y="202" textAnchor="middle">{cases[mode][view]}</text>
  </>;
}

export function Detachable({value,set}:Setting) {
  const {config,pressure,shear,state,force}=keyBench(value);
  const {T,d,b,h,l,mode,view}=config;
  const update=(change:Partial<KeyBench>)=>set(keyValue({...config,...change}));
  const r=d*1.15, edge=109-r, width=b*2.3, height=h*2.3;
  const face=(view?b:h/2)*5;
  return <Board control={<div className="mechanism-controls">
    <Choices names={fasteners} active={i=>i===mode} choose={i=>update({mode:i,view:0})}/>
    <Choices names={cases[mode]} active={i=>i===view} choose={i=>update({view:i})}/>
    {mode===0 && <>
      <Meter name="转矩 T" min={0} max={240} value={T} set={T=>update({T})} unit=" N·m"/>
      <Meter name="轴径 d" min={24} max={60} value={d} set={d=>update({d})} unit=" mm"/>
      <Meter name="键宽 b" min={6} max={16} value={b} set={b=>update({b})} unit=" mm"/>
      <Meter name="键高 h" min={6} max={12} step={2} value={h} set={h=>update({h})} unit=" mm"/>
      <Meter name="工作长度 l" min={10} max={40} value={l} set={l=>update({l})} unit=" mm"/>
      <div className="drive-readings">
        <span>σₚ <Num n={pressure}/> / 100 MPa</span>
        <span>τ <Num n={shear}/> / 60 MPa</span>
      </div>
      <p>左图沿轴看，右图展开所选工作面。示例许用值分别为 100、60 MPa。尺寸独立调节以比较影响，选用标准键还需按轴径查规格。</p>
    </>}
    <p>{caseNotes[mode][view]}</p>
  </div>} result={mode?<>{cases[mode][view]} · {view&&mode===2?"过载剪断":"保持联接"}</>:<>F = <Num n={force} width={8}/> N　{state}</>}
    record={mode?<>{fasteners[mode]} · {cases[mode][view]}</>:<>{T} N·m　σₚ <Num n={pressure}/>　τ <Num n={shear}/> MPa</>}>
    {mode?<Fixture mode={mode} view={view}/>:<>
      <circle cx="99" cy="109" r="92" strokeWidth="2"/>
      <circle cx="99" cy="109" r={r} strokeWidth="2" stroke={blue}/>
      <path d="M87 109H111M99 97V121"/>
      <rect x={99-width/2} y={edge-height/2} width={width} height={height} fill={paper} strokeWidth="2"/>
      <path d={view?`M${99-width/2} ${edge}h${width}`:`M${99+width/2} ${edge}v${-height/2}`} stroke={hot} strokeWidth="4"/>
      {T>0 && <path d={`M${103+width/2} ${edge-height/4}h${16+force*.002}`} stroke={hot} strokeWidth="3" markerEnd="url(#force-tip)"/>}
      <text x="99" y="140" textAnchor="middle">d</text>
      <text x="318" y="26" textAnchor="middle">{view?"剪切面":"挤压面"}</text>
      <g transform={`translate(${317-l*2.5} ${110-face/2})`}>
        <rect width={l*5} height={face} fill="url(#section-hatch)" stroke={hot} strokeWidth="2.5"/>
        <path d={`M0 -7v-12m0 6h${l*5}m0 -6v12`} stroke={ink}/>
        <text x={l*2.5} y="-20" textAnchor="middle">l</text>
        <text x={l*2.5} y={face+24} textAnchor="middle">{view?"b":"h/2"} × l = {(view?b:h/2)*l} mm²</text>
      </g>
    </>}
  </Board>;
}
