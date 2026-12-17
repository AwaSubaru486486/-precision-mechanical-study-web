import { Board, blue, hot, ink, sequence, type Setting } from "../../experiments/Board";
import type { Experiment } from "../../experiments/Principle";
import { Meter, Num } from "../cams/Controls";
import { Choices } from "../mechanisms/Controls";
import { Sliding } from "./Sliding";
import { cage, cageValue, guides, micro, microValue, slideValue, support, supportValue, trials } from "./trials";

function Overview({value,set}:Setting) {
  const {mode,temp,moment,clearance,low,high,state}=support(value);
  const lift=!mode&&low<0 ? (moment-24)*.64 : 0;
  return <Board control={<div className="mechanism-controls">
    <Choices names={["力封式","自封式"]} active={i=>mode===i} choose={i=>set(supportValue(temp,moment,i))}/>
    <Meter name="温差 ΔT" min={-30} max={40} value={temp} set={n=>set(supportValue(n,moment,mode))} unit=" K"/>
    <Meter name="倾覆矩 M" min={0} max={40} value={moment} set={n=>set(supportValue(temp,n,mode))} unit=" N·m"/>
    <div className="drive-readings">
      <span>所需 R₁ <Num n={low} dp={1}/> N</span>
      <span>R₂ <Num n={high} dp={1}/> N</span>
    </div>
    <p>左图沿 x 看。保持接触时，限制 y、z 平移和三项转动。滑台重 600 N，跨距 80 mm。R₁ 为负时，{mode?"压板可从上方压住。":"力封面不能下拉，左边翘起，静力解失效。"}</p>
    <p>右图放大侧隙。60 mm 宽的凸轨每升温 1 K 比槽多胀 0.6 μm。Δ ≥ 0 才无热干涉。两项校核相互独立。</p>
  </div>} result={<>{state}　Δ = <Num n={clearance} dp={1} width={5}/> μm</>}
    record={<>{mode?"自封":"力封"}　{moment} N·m　{temp} K　{state}　Δ {clearance} μm</>}>
    <path d="M24 137H97V162H192V137H266V181H24Z" fill="url(#section-hatch)" strokeWidth="2"/>
    {!!mode && <path d="M24 137V74H66V94H42V137M266 137V74H224V94H248V137" strokeWidth="3"/>}
    <g transform={`rotate(${lift} 218 137)`}>
      <path d="M45 95H245V137H189V155H100V137H45Z" stroke={blue} strokeWidth="3" fill={blue} fillOpacity=".08"/>
      <circle cx="145" cy="115" r="11" strokeWidth="2"/><circle cx="145" cy="115" r="3" fill={ink}/>
      <text x="164" y="121">x</text>
      <path d="M145 36V91" stroke={hot} strokeWidth="3" markerEnd="url(#force-tip)"/>
      <text x="145" y="26" textAnchor="middle">600 N</text>
    </g>
    {moment>0 && <path d="M185 34Q227 32 236 67" markerEnd="url(#axis-tip)" strokeWidth="2.5"/>}
    {low>0 && <path d={`M72 ${145+low*.14}V137`} markerEnd="url(#axis-tip)" strokeWidth="3"/>}
    {low<0 && !!mode && <path d="M55 44V94" markerEnd="url(#axis-tip)" strokeWidth="3"/>}
    <path d={`M218 ${145+high*.075}V137`} markerEnd="url(#axis-tip)" strokeWidth="3"/>
    <text x="145" y="203" textAnchor="middle">{lift?"左侧脱离":"保留沿 x 移动"}</text>
    <g strokeWidth="3">
      <path d="M372 55H408V160H372Z" fill="url(#section-hatch)"/>
      <rect x="297" y="80" width={75-1.4*clearance} height="55" stroke={clearance<0?hot:blue} fill={blue} fillOpacity=".2"/>
    </g>
    <text x="354" y="30" textAnchor="middle">侧隙 Δ</text>
    <text x="354" y="193" textAnchor="middle">{clearance<0?"干涉":clearance?"有隙":"贴合"}</text>
  </Board>;
}

function Rolling({value,set}:Setting) {
  const {S,n,u,travel,actual,length,margin,play,preload,stiffness,state}=cage(value);
  const k=1.8, start=130, left=start+k*travel;
  const slideStart=start-k*(104-length)+k*actual;
  return <Board control={<div className="mechanism-controls">
    <Meter name="滑台行程 S" min={0} max={120} value={S} unit=" mm" set={s=>set(cageValue(s,n,u))}/>
    <Meter name="滚珠数 n" min={5} max={11} value={n} unit=" 个" set={m=>set(cageValue(S,m,u))}/>
    <Meter name="预紧调入量" min={0} max={12} value={u} unit=" μm" set={d=>set(cageValue(S,n,d))}/>
    <div className="drive-readings">
      <span>槽余量 <Num n={margin} dp={1} width={5}/> mm</span><span>反向隙 <Num n={play} dp={0} width={1}/> μm</span>
      <span>预紧力 <Num n={preload}/> N</span><span>刚度 <Num n={stiffness}/> N/μm</span>
    </div>
    <p>每球占 8 mm，保持架从 104 mm 槽的左端起步。纯滚动时架移 S/2。余量按请求行程算，触限后图中两件一起停下。</p>
    <p>调入先消除 4 μm 反向隙，余量为压陷 u。示例中每球载荷 2u³ᐟ² N，n 球并联的切线刚度为 3n√u。运动图按接触后绘制。</p>
  </div>} result={<>{state}　架移 <Num n={travel} dp={1} width={4}/> mm</>}
    record={<>{n} 球　S {S} mm　架移 {travel} mm　刚度 <Num n={stiffness}/> N/μm</>}>
    <text x="16" y="25">滑台 {actual} mm</text>
    <text x="424" y="25" textAnchor="end">{play?"有隙":preload?"过盈预紧":"刚好消隙"}</text>
    <rect x={slideStart} y="53" width={104*k} height="33" stroke={blue} strokeWidth="3" fill={blue} fillOpacity=".10"/>
    {sequence(13).map(i=><path key={i} d={`M${slideStart+(i+.5)*8*k} 54v${i%4===0?17:8}`} stroke={blue}/>)}
    <path d="M52 100H390V126H52Z" fill="url(#section-hatch)" strokeWidth="2"/>
    {sequence(n).map(i=><g key={i} transform={`translate(${left+(8*i+4)*k} 93) rotate(${k*travel/7*180/Math.PI})`}>
      <circle r="7" strokeWidth="1.6"/><path d="M0 0V-7" strokeWidth="2.5"/>
    </g>)}
    <path d={`M${left} 93h${length*k}M${left} 93V156h${length*k}V93`} stroke={hot} strokeWidth="2.5"/>
    <path d={`M${start} 142V168h${104*k}V142`} strokeWidth="3"/>
    <text x="225" y="198" textAnchor="middle">限动槽 104 mm</text>
  </Board>;
}

function Other({value,set}:Setting) {
  const {x,mode,position,ports,drop,shift,errors}=micro(value);
  const dx=25*x, dy=drop*.22;
  const wave=(i:number)=>136-3*6*Math.sin((position+(i-160)/10)*Math.PI/12);
  return <Board control={<div className="mechanism-controls">
    <Choices names={guides} active={i=>mode===i} choose={i=>set(microValue(x,i,position,ports))}/>
    {mode===0 ? <>
      <Meter name="主位移 x" min={-3} max={3} step={.1} dp={1} value={x} unit=" mm" set={v=>set(microValue(v,mode,position,ports))}/>
      <p>两片长 60 mm 的簧片上下固接，靠弯曲导向，运动面无滑动摩擦。小挠度下按三次挠曲线估算，下降量约为 3x²/(5L)。位移均放大。</p>
    </> : <>
      <Meter name="扫描位置" min={0} max={24} value={position} unit=" mm" set={p=>set(microValue(x,mode,p,ports))}/>
      <Choices names={["单孔","三孔","六孔"]} active={i=>[1,3,6][i]===ports} choose={i=>set(microValue(x,mode,position,[1,3,6][i]))}/>
      <p>外供{mode===1?"压力油，液膜提供阻尼":"压缩空气，气膜可压缩"}。按等刚度、姿态固定的小扰动模型，台面只跟随各腔局部误差的平均值。孔距 4 mm，波长 24 mm，幅值 6 μm。未模拟介质的动态差异。</p>
    </>}
  </div>} result={mode?<>台面偏移 <Num n={shift}/> μm</>:<>下降 <Num n={drop} dp={1} width={4}/> μm</>}
    record={mode?<>{guides[mode]}　{ports} 孔　{position} mm　偏移 <Num n={shift}/> μm</>:<>x {x} mm　下降 <Num n={drop} dp={1}/> μm</>}>
    {!mode ? <>
      <path d="M108 171H332V193H108ZM151 171V57M289 171V57" strokeDasharray="6 5"/>
      <rect x="108" y="171" width="224" height="22" fill="url(#section-hatch)"/>
      <rect x={120+dx} y={32+dy} width="200" height="25" fill={blue} fillOpacity=".13" stroke={blue} strokeWidth="2"/>
      {[151,289].map(a=><path key={a} d={`M${a} 171c0 -57 ${dx} ${dy-57} ${dx} ${dy-114}`} stroke={blue} strokeWidth="5"/>)}
      <path d={`M220 18h${dx}v${dy}`} stroke={hot} strokeWidth="3"/>
      <text x={220+dx/2} y={119+dy/2} textAnchor="middle">双簧片</text>
    </> : <>
      <text x="220" y="23" textAnchor="middle">{guides[mode]} · 等刚度均化</text>
      <path d="M36 78H408" strokeDasharray="5 6"/>
      <rect x="54" y={50-3*shift} width="332" height="28" stroke={blue} fill={blue} fillOpacity=".08" strokeWidth="2"/>
      <polyline points={sequence(381).map(i=>[i+30,wave(i+30)].join(",")).join(" ")} strokeWidth="2"/>
      {errors.map((err,i)=><g key={i} transform={`translate(${160+i*40} 0)`}>
        <path d={`M0 194V${136-3*err}`} stroke={hot} strokeWidth="2"/>
        <circle cy={136-3*err} r="4" fill={hot} stroke="none"/>
        <path d={`M0 ${124-3*err}V${82-3*shift}`} stroke={blue} strokeWidth="2" markerEnd="url(#axis-tip)"/>
      </g>)}
      <path d={`M91 194H${160+(ports-1)*40}`} stroke={hot} strokeWidth="2"/>
      <text x="30" y="199">供压</text>
    </>}
  </Board>;
}

export default {
  overview:{initial:supportValue(0,12,0),Drawing:Overview,trial:trials.overview},
  "sliding-guideways":{initial:slideValue(60,.25,60,60,0),Drawing:Sliding,trial:trials.sliding},
  "rolling-guideways":{initial:cageValue(40,8,0),Drawing:Rolling,trial:trials.rolling},
  "other-guideways":{initial:microValue(2,0,6,3),Drawing:Other,trial:trials.other},
} satisfies Record<string,Experiment>;
