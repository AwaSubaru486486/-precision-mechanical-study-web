import { Board, blue, hot, ink, paper, sequence, type Setting } from "../../experiments/Board";
import type { Experiment } from "../../experiments/Principle";
import { compareScrews } from "../../experiments/screws";
import { Meter, Num, decimal } from "../cams/Controls";
import { Choices } from "../mechanisms/Controls";
import { Chart } from "./Chart";
import { Differential, Sliding } from "./Sliding";
import { driveValue, pair, pairValue, profiles, thread, threadValue, wheelValue, type Pair, type Thread } from "./settings";
import { trials } from "./trials";

function Overview({value,set}: Setting) {
  const s=thread(value);
  const {pitch,starts,diameter,left,profile,beta,lead,travel,lambda,circumference}=s;
  const update=(change:Partial<Thread>)=>set(threadValue({...s,...change}));
  const rise=234*lead/circumference;
  const spacing=4*pitch, slant=spacing*starts/2;
  const side=42*Math.tan(beta*Math.PI/180), tip=profile===2?0:14;
  return <Board control={<div className="mechanism-controls">
    <Choices names={["单头","双头","三头"]} active={i=>i+1===starts} choose={i=>update({starts:i+1})}/>
    <Choices names={["右旋","左旋"]} active={i=>i===+left} choose={i=>update({left:!!i})}/>
    <Choices names={profiles} active={i=>i===profile} choose={profile=>update({profile})}/>
    <Meter name="螺距 P" min={2} max={6} step={.5} dp={1} value={pitch} unit=" mm" set={pitch=>update({pitch})}/>
    <Meter name="中径 d₂" min={12} max={36} value={diameter} unit=" mm" set={diameter=>update({diameter})}/>
    <div className="drive-readings">
      <span>Pₕ <Num n={lead} dp={1} width={4}/> mm</span>
      <span>λ <Num n={lambda} width={5}/>°</span>
      <span>β <Num n={beta} dp={0} width={2}/>°</span>
    </div>
    <p>沿蓝色螺旋线绕中径一圈，轴向跨过 n 个螺距。左图按同一比例展开，斜率为 Pₕ / (πd₂)。牙型半角改变牙侧斜度，不改变导程。</p>
    <p>固定螺母，从右端看丝杠逆时针转一圈，向右为正。换旋向只改变位移方向。右图示意牙线和轴向截面。</p>
  </div>} result={<>丝杠位移 <Num n={travel} dp={1} width={5}/> mm</>}
    record={<>{left?"左":"右"}旋{starts}头 · {profiles[profile]}　Pₕ {decimal(lead,1)} mm　λ {decimal(lambda)}°</>}>
    <text x="137" y="23" textAnchor="middle">Pₕ = {starts} × {decimal(pitch,1)} mm</text>
    <path d={`M21 161H255V${161-rise}Z`} strokeWidth="2" fill={blue} fillOpacity=".07"/>
    <path d={`M21 161L255 ${161-rise}`} stroke={blue} strokeWidth="3"/>
    <path d={`M255 161v${-rise}`} stroke={hot} strokeWidth="4"/>
    {sequence(starts-1).map(i=><path key={i} d={`M246 ${161-rise*(i+1)/starts}h18`} strokeWidth="1.6"/>)}
    <text x="262" y={155-rise/2}>Pₕ</text>
    <path d={`M92 161L101 ${146-80*rise/234}`} stroke={blue}/>
    <text x="103" y={142-80*rise/234}>λ</text>
    <path d="M21 167v12m0 -6H255m0 -6v12"/>
    <text x="138" y="201" textAnchor="middle">πd₂ ≈ {decimal(circumference)} mm</text>
    <path d={left?"M407 18H313":"M313 18H407"} stroke={hot} strokeWidth="3" markerEnd="url(#force-tip)"/>
    <rect x="299" y="35" width="122" height="49" strokeWidth="2"/>
    <path d="M289 59.5h143" strokeDasharray="6 4"/>
    {sequence(Math.floor((122-slant)/spacing)+1).map(i=>{
      const start=360+spacing*(i-Math.floor((122-slant)/spacing)/2);
      return <path key={i} d={`M${start-slant/2} ${left?84:35}l${slant} ${left?-49:49}`}
        stroke={i%starts?ink:blue} strokeWidth={i%starts?1.6:3}/>;
    })}
    <text x="360" y="109" textAnchor="middle">{left?"左":"右"}旋 · {starts} 头</text>
    <path d={`M303 165H${360-tip-side}l${side} -42h${tip*2}l${side} 42H417v10H303Z`}
      stroke={blue} strokeWidth="2.5" fill={blue} fillOpacity=".10"/>
    <path d={`M${360+tip} 117v55`} strokeDasharray="5 4"/>
    <text x="360" y="201" textAnchor="middle">{profiles[profile]} · β {beta}°</text>
  </Board>;
}

function BallScrews({value,set}: Setting) {
  const s=pair(value);
  const {lambda,reverse,adjust,reversal,ball,sliding,play,stiffness,preload,state,travel}=s;
  const update=(change:Partial<Pair>)=>set(pairValue({...s,...change}));
  const direction=reverse?"reverse":"forward";
  const gap=5+adjust, center=350+travel;
  return <Board control={<div className="mechanism-controls">
    <Choices names={["正行程效率","反行程效率"]} active={i=>i===+reverse} choose={i=>update({reverse:!!i})}/>
    <Meter name="升角 λ" min={.5} max={18} step={.1} dp={1} value={lambda} set={lambda=>update({lambda})} unit="°"/>
    <div className="drive-readings">
      <span>滑动 <Num n={100*sliding[direction]} width={5}/>% · {sliding.locked?"自锁":"可反驱"}</span>
      <span>滚珠 <Num n={100*ball[direction]} width={5}/>% · {ball.locked?"自锁":"可反驱"}</span>
    </div>
    <p>拖动红线比较同一升角。滑动副取 f = 0.12、β = 15°，滚珠副用等效摩擦系数 0.004 估算。自锁时反向输出记零。滚珠副通常可反驱，竖直轴需另设制动器等防坠装置。</p>
    <Meter name="垫片调入量" min={0} max={20} value={adjust} set={adjust=>update({adjust})} unit=" μm"/>
    <Meter name="反向指令" min={0} max={24} value={reversal} set={reversal=>update({reversal})} unit=" μm"/>
    <div className="drive-readings">
      <span>空回 <Num n={play} dp={0} width={2}/> μm</span>
      <span>预紧力 <Num n={preload}/> N</span>
      <span>刚度 <Num n={stiffness}/> N/μm</span>
    </div>
    <p>右图放大换向行程。调入先抵消 12 μm 初隙，两螺母再平分过盈量。每母压陷 u μm，示例预紧力为 24u³ᐟ² N。刚度取无外载时的接触切线值，未将预紧阻力计入左图。</p>
  </div>} result={<>{state}　换向实走 <Num n={travel} dp={0} width={2}/> μm</>}
    record={<>{reverse?"反":"正"}驱　滚珠 {decimal(100*ball[direction])}%　空回 {play} μm　刚度 {decimal(stiffness)} N/μm</>}>
    <Chart lambda={lambda} max={18} curve={a=>compareScrews(a).ball[direction]}
      second={a=>compareScrews(a).sliding[direction]} change={lambda=>update({lambda})}/>
    <text x="360" y="21" textAnchor="middle">双螺母 · 垫片</text>
    <path d="M285 79H435M285 99H435" strokeWidth="2"/>
    <path d="M285 89H435" strokeDasharray="7 4"/>
    <rect x={center-gap/2} y="60" width={gap} height="57" fill={hot} fillOpacity=".2" stroke={hot} strokeWidth="2"/>
    {[-1,1].map(sign=><g key={sign} transform={`translate(${center+sign*gap/2} 0) scale(${sign} 1)`}>
      <path d="M9 59V45Q9 35 19 35H25Q35 35 35 45V59" strokeWidth="5"/>
      <path d="M0 59H44V79H0ZM0 99H44V118H0Z" stroke={blue} strokeWidth="2" fill={blue} fillOpacity=".13"/>
      {[9,22,35].map(x=><circle key={x} cx={x} cy="88" r="6" fill={paper} strokeWidth="2"/>)}
      {preload>0 && <path d={`M4 108h${12+preload/8}`} stroke={hot} strokeWidth="2.5" markerEnd="url(#force-tip)"/>}
    </g>)}
    <path d="M294 139h133M294 172h133" opacity=".45"/>
    <path d={`M294 139h${5.5*reversal}`} strokeWidth="6"/>
    <path d={`M294 172h${5.5*travel}`} stroke={blue} strokeWidth="6"/>
    <text x="360" y="159" textAnchor="middle">指令 {reversal} μm</text>
    <text x="360" y="197" textAnchor="middle">实走 {travel} μm</text>
  </Board>;
}

export default {
  overview: {
    initial:threadValue({pitch:4,starts:1,diameter:20,left:false,profile:1}), Drawing:Overview, trial:trials.overview,
  },
  "sliding-screws": {
    initial:driveValue({lambda:7,f:.12,beta:0,load:3,height:16}), Drawing:Sliding, trial:trials.sliding,
    alternative:{
      labels:["效率与自锁","差动微调"], initial:wheelValue({first:1,second:.95,opposite:false,turns:0}),
      Drawing:Differential, trial:trials.differential,
    },
  },
  "ball-screws": {
    initial:pairValue({lambda:5,adjust:0,reversal:8,reverse:false}), Drawing:BallScrews, trial:trials.ball,
  },
} satisfies Record<string,Experiment>;
