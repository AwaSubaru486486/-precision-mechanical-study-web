import { Board, blue, ink, sequence, type Setting } from "../../experiments/Board";
import type { Experiment } from "../../experiments/Principle";
import { beltRig, timing } from "../../experiments/drives";
import { Meter, Num } from "../cams/Controls";
import { Choices } from "../mechanisms/Controls";
import { Drive, red } from "./Drive";
import { Mechanics } from "./Mechanics";
import { Travel } from "./Travel";
import { baseLoad, groove, grooves, grooveValue, loadValue, pair, pairValue, pulleys, rig, rigValue, travelValue, trials } from "./trials";

function Overview({value,set}:Setting) {
  const {drive,angle,ratio}=rig(value);
  const {center,alpha,length}=drive;
  const x=76+.92*center;
  return <Board control={<div className="mechanism-controls">
    <Meter name="中心距 a" value={center} min={160} max={300} unit=" mm" set={a=>set(rigValue(a,angle))}/>
    <Meter name="小轮转角" value={angle} min={0} max={360} unit="°" set={a=>set(rigValue(center,a))}/>
    <div className="drive-readings">
      <span>α₁ = <Num n={alpha}/>°</span>
      <span>带长 <Num n={length} width={7}/> mm</span>
      <span>大轮转角 <Num n={angle/ratio}/>°</span>
    </div>
    <p>直径 96 和 156 mm，开口传动，两轮同向。小轮逆时针转，直线段箭头指向带的运动方向，红弧为小轮包角。
      忽略带厚和滑动。改变中心距时重新配带，比较两条公切线的倾斜程度。</p>
  </div>} result={<>i = n₁ / n₂ = <Num n={ratio} width={5} dp={3}/></>}
    record={<>a = {center} mm　输入 {angle}°　α₁ = <Num n={alpha}/>°</>}>
    <g transform="translate(76 102) scale(.92)">
      <Drive drive={drive} angle={angle} wrap={1} moving/>
    </g>
    <g textAnchor="middle">
      <text x="76" y="36">小轮包角 α₁</text>
      <path d={"M76 153V199M"+x+" 181V199M76 190H"+x} markerEnd="url(#axis-tip)" strokeWidth="1.4"/>
      <path d={"M"+x+" 190H76"} markerEnd="url(#axis-tip)" strokeWidth="1.4"/>
      <text x={(x+76)/2} y="181">a</text>
    </g>
  </Board>;
}

const pitches=[5,8,10];
function Timing({value,set}:Setting) {
  const c=pulleys(value), {z1,z2,center,pitch}=c;
  const update=(change:Partial<typeof c>)=>set(pairValue({...c,...change}));
  const {drive,ratio,d1,d2,engaged,teeth}=timing(c);
  const arcX=-48*Math.sin(drive.beta),arcY=48*Math.cos(drive.beta);
  return <Board control={<div className="mechanism-controls">
    <Choices names={pitches.map(n=>"节距 "+n+" mm")} active={i=>pitches[i]===pitch} choose={i=>update({pitch:pitches[i]})}/>
    <Meter name="小轮齿数 z₁" value={z1} min={12} max={32} unit=" 齿" set={z1=>update({z1})}/>
    <Meter name="大轮齿数 z₂" value={z2} min={32} max={60} unit=" 齿" set={z2=>update({z2})}/>
    <Meter name="中心距 a" value={center} min={155} max={245} unit=" mm" set={center=>update({center})}/>
    <div className="drive-readings">
      <span>d₁ = <Num n={d1}/> mm</span><span>d₂ = <Num n={d2}/> mm</span>
      <span>α₁ = <Num n={drive.alpha}/>°</span>
      <span>L / p ≈ <Num n={teeth}/></span>
    </div>
    <p>左图单独放大小轮，蓝色刻线表示齿距。右图按 πd = pz 画节圆。用红弧包角占整圆的比例估算啮合齿数，向下取整。
      L / p 是试算带齿数，实际选定整齿数的标准带后还要反算中心距。</p>
  </div>} result={<>i ≈ <Num n={ratio} width={5} dp={3}/>　小轮啮合 <Num n={engaged} width={2} dp={0}/> 齿</>}
    record={<>{z1} / {z2} 齿　p = {pitch} mm　a = {center} mm　啮合 {engaged} 齿</>}>
    <g transform="translate(58 106)">
      <circle r="43" stroke={blue} strokeWidth="2"/>
      {sequence(z1).map(i=><path key={i} d="M32 0H43" stroke={blue} strokeWidth="2"
        transform={"rotate("+(360*i/z1)+")"}/>)}
      <path d={"M"+arcX+" "+(-arcY)+"A48 48 0 0 0 "+arcX+" "+arcY} stroke={red} strokeWidth="4"/>
      <text x="0" y="6" textAnchor="middle">{engaged} 齿</text>
    </g>
    <g transform="translate(160 106) scale(.78)">
      <Drive drive={drive} teeth={[z1,z2]} wrap={1}/>
    </g>
    <text x="58" y="35" textAnchor="middle">z₁ = {z1}</text>
    <text x={160+center*.78} y="22" textAnchor="middle">z₂ = {z2}</text>
    <text x="58" y="196" textAnchor="middle">p = {pitch} mm</text>
  </Board>;
}

// For a 100 N inward load, 2 N sin(θ/2) = 100. The contact force arrows
// have a common scale and terminate on the two sloping flanks.
function Groove({value,set}:Setting) {
  const {angle,f,mode,effective}=groove(value);
  const a=angle*Math.PI/360, slope=Math.tan(a);
  const top=25+100*slope,wall=25+(mode?12:0);
  const x=25+50*slope,dx=32/slope;
  return <Board control={<div className="mechanism-controls">
    <Choices names={grooves} active={i=>i===mode} choose={i=>set(grooveValue(angle,f,i))}/>
    <Meter name="槽角 θ" min={30} max={60} step={2} value={angle} unit="°" set={n=>set(grooveValue(n,f,mode))}/>
    <Meter name="摩擦系数 f" min={.2} max={.4} step={.01} value={f} unit="" dp={2} set={n=>set(grooveValue(angle,n,mode))}/>
    <div className="drive-readings">
      <span>平带上限 <Num n={100*f} width={5}/> N</span>
      <span>槽内上限 <Num n={100*effective}/> N</span>
    </div>
    <p>红箭头为径向载荷，黑箭头为支承力，摩擦力沿带长方向，垂直纸面。
      {mode?"两侧有间隙时，即使缩小槽角，槽底单独承载也没有楔紧增益。":"两侧对称，每侧支承力的竖直分量只有 N sin(θ/2)。减小槽角，比较两个支承力的长度。"}</p>
  </div>} result={<>等效系数 <Num n={effective} dp={3} width={5}/>　摩擦力为平带的 <Num n={effective/f} width={4}/> 倍</>}
    record={<>{grooves[mode]}　{angle}°　f = {f.toFixed(2)}　上限 <Num n={effective*100}/> N</>}>
    <g transform="translate(207 0)">
      <path d={"M-"+top+" 41H"+top+"L25 141H-25Z"} stroke={blue} strokeWidth="2.5" fill={blue} fillOpacity=".1"/>
      {[-1,1].map(i=><g key={i} transform={"scale("+i+" 1)"}>
        <path d={"M"+(wall+110*slope)+" 31L"+(wall-(mode?0:16)*slope)+" "+(mode?141:157)+"H0"} strokeWidth="4"/>
        {!mode && <path d={"M"+(x+dx)+" 123L"+x+" 91"} strokeWidth="3" markerEnd="url(#axis-tip)"/>}
      </g>)}
      {mode===1 && <path d="M0 205V141" stroke={ink} strokeWidth="3" markerEnd="url(#axis-tip)"/>}
      <path d="M0 13V77" stroke={red} strokeWidth="3" markerEnd="url(#force-tip)"/>
      <text x="0" y="102" textAnchor="middle">100 N</text>
    </g>
    {!mode && [-1,1].map(i=><text key={i} x={207+i*(x+dx)} y="145" textAnchor="middle">N</text>)}
    <g transform="translate(371 103)">
      <path d={"M-"+(70*slope)+" -70L0 0 "+(70*slope)+" -70"} strokeWidth="2"/>
      <path d={"M-"+(45*Math.sin(a))+" "+(-45*Math.cos(a))+"A45 45 0 0 1 "+(45*Math.sin(a))+" "+(-45*Math.cos(a))} stroke={blue} strokeWidth="3"/>
      <text x="0" y="68" textAnchor="middle">θ = {angle}°</text>
    </g>
  </Board>;
}

export default {
  overview:{
    initial:rigValue(beltRig.center,90),Drawing:Overview,trial:trials.overview,
    alternative:{labels:["平带包角","V 带楔紧"],initial:grooveValue(40,.3,0),Drawing:Groove,trial:trials.groove},
  },
  "belt-mechanics":{initial:loadValue({...baseLoad,critical:false,stress:false}),Drawing:Mechanics,trial:trials.mechanics},
  "timing-belt":{initial:pairValue(pair),Drawing:Timing,trial:trials.timing},
  "other-belts":{initial:travelValue(60,30),Drawing:Travel,trial:trials.travel},
} satisfies Record<string,Experiment>;
