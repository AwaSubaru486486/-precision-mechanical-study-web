import { Board, Dial, blue, ink, paper, sequence, type Setting } from "../../experiments/Board";
import { Digits } from "../../experiments/Digits";
import type { Experiment } from "../../experiments/Principle";
import { polar, pose, rig, type Point } from "../../experiments/kinematics";
import { Choices } from "../mechanisms/Controls";
import { Chain, Pin, red, xy, type Pose } from "./Chain";
import {
  Angle, construction, crank, crankValue, designValue, extended, folded, inversion, lengths, links, trials,
} from "./trials";
import "./linkages.css";

const middle=({B,C}:Pose)=>({x:(B.x+C.x)/2,y:(B.y+C.y)/2});
const cycle=sequence(181).map(i=>pose(rig,2*i)!);
const curves=[middle,({C}:Pose)=>C].map(point=>cycle.map(state=>xy(point(state))).join(" "));

function Overview({value,set}:Setting) {
  const track=Math.floor(value/361), angle=value%361;
  const state=pose(rig,angle)!, point=track?state.C:middle(state);
  return <Board control={<div className="mechanism-controls">
    <Choices names={["连杆中点 P","摇杆端点 C"]} active={i=>track===i} choose={i=>set(i*361+angle)}/>
    <Dial name="曲柄转角" min={0} max={360} value={angle} unit="°" set={v=>set(track*361+v)}/>
    <p>{track?"C 到固定铰 D 的距离始终为 60 mm。转完一周，观察 C 如何沿同一段圆弧往返。":
      "P 是 BC 的中点。沿蓝色虚线追踪 P，比较它和摇杆端点 C 的轨迹。P 的高度从 AD 算起。"} 角度从 AD 向上逆时针量起。</p>
  </div>} result={<>输入 <Digits columns={3}>{angle}</Digits>°　{track?"摇杆角 ":"P 高度 "}
    {track?<Angle value={state.rocker}/>:<><Digits columns={5}>{point.y.toFixed(2)}</Digits> mm</>}</>}>
    <g transform="translate(128 134) scale(1.82 -1.82)">
      <circle r={rig.a} strokeDasharray="3 2" opacity=".4"/>
      <Chain state={state}/>
      <polyline points={curves[track]} stroke={blue} strokeDasharray="2 2" strokeWidth="1.4"/>
      <circle cx={point.x} cy={point.y} r="3.6" fill={red} stroke={paper} strokeWidth="1"/>
    </g>
    <g className="linkage-letters">
      <text x="121" y="167">A</text><text x="305" y="167">D</text>
      <text x={108+1.82*state.B.x} y={128-1.82*state.B.y}>B</text>
      <text x={141+1.82*state.C.x} y={137-1.82*state.C.y}>C</text>
      {!track && <text x={123+1.82*point.x} y={120-1.82*point.y}>P</text>}
    </g>
  </Board>;
}

const snapshot=pose(rig,60)!;
const joints=[snapshot.A,snapshot.B,snapshot.C,snapshot.D];
const positions=[[76,175],[111,98],[330,29],[335,174]];

function Types({value,set}:Setting) {
  const {neighbors,cranks,type}=inversion(value);
  return <Board control={<div className="mechanism-controls">
    <Choices names={links.map(l=>"固定 "+l)} active={i=>value===i} choose={set}/>
    <p>杆长不变，30 + 100 &lt; 90 + 60。用斜线标记机架，红色为能整转的连架杆，蓝色为摇杆。
      最短杆 AB {["被固定","与机架相邻","在机架对面","与机架相邻"][value]}。</p>
  </div>} result={<>{links[value]} 固定　{type} · {cranks.length} 根曲柄</>}>
    <g transform="translate(102 159) scale(2.15 -2.15)">
      {joints.map((p,i)=>{
        const q=joints[(i+1)%4], length=lengths[i];
        const angle=Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI;
        const fixed=i===value, color=cranks.includes(i)?red:neighbors.includes(i)?blue:ink;
        return <g key={i} transform={"translate("+xy(p)+") rotate("+angle+")"}>
          {fixed && <rect y="-4" width={length} height="8" fill="url(#section-hatch)" stroke={ink} strokeWidth=".6"/>}
          <path d={"M0 0H"+length} stroke={color} strokeWidth={fixed?1:3.8}/>
        </g>;
      })}
      {joints.map((point,i)=><Pin key={i} point={point}/>)}
    </g>
    {positions.map(([x,y],i)=><text key={i} x={x} y={y}>{"ABCD"[i]}</text>)}
    <text x="220" y="202" textAnchor="middle">连架杆　{neighbors.map(i=>links[i]).join("、")}　　整转　{cranks.map(i=>links[i]).join("、")||"无"}</text>
  </Board>;
}

// At C use the acute angle between the two lines. For an obtuse interior
// angle, measure from the extension of BC rather than the ray toward B.
function Transmission({state}: {state:Pose}) {
  const {B,C,D}=state;
  const reverse=(B.x-C.x)*(D.x-C.x)+(B.y-C.y)*(D.y-C.y)<0;
  const ray=(p:Point,length:number,r:number)=>({x:(p.x-C.x)*r/length,y:(p.y-C.y)*r/length});
  const start=ray(B,rig.b,reverse?-16:16), end=ray(D,rig.c,16);
  return <g transform={"translate("+xy(C)+")"} stroke={red} strokeWidth="1.2">
    {reverse && <path d={"M0 0L"+xy(ray(B,rig.b,-23))} strokeDasharray="2 2"/>}
    <path d={"M0 0L"+xy(start)+"A16 16 0 0 "+(reverse?0:1)+" "+xy(end)+"Z"} fill={red} fillOpacity=".18"/>
  </g>;
}

// Show only the facing arcs so the full construction circles do not cover
// the readouts. The separation along BD is exactly BD − (b + c).
function Gap({B,D}: {B:Point;D:Point}) {
  const direction=Math.atan2(-B.y,D.x-B.x)*180/Math.PI;
  return <g strokeWidth="1.2">
    {[B,D].map((center,i)=>{
      const r=i?rig.c:rig.b;
      return <g key={i} transform={"translate("+xy(center)+") rotate("+(direction+180*i)+")"}
        stroke={i?blue:ink}>
        <path d={"M"+xy(polar(r,-28))+"A"+r+" "+r+" 0 0 1 "+xy(polar(r,28))} strokeDasharray="3 2"/>
        <path d={"M0 0H"+r+"m0 -4v8"}/>
      </g>;
    })}
  </g>;
}

function Conditions({value,set}:Setting) {
  const {angle,setting,bars,limits,state,span,classification}=crank(value);
  const B=polar(bars.a,angle), D={x:bars.d,y:0};
  const label=polar(bars.a*1.44+14,angle);
  const stops=limits?[180,extended,folded]:[0,180];
  const note=!state?"沿 BD 量取 BC 和 CD，两圆相离，没有交点 C。缩短 AB 或让输入角远离 180°。"
    :state.gamma===0?"四铰共线，装配支路可能改变。即使满足等号，也要检查如何通过这个位置。"
    :state.aligned?"AB 与 BC 共线。若改由 CD 主动，BC 的力通过 A，对 A 的力矩为零，这才是反向驱动的死点。"
    :limits?"AB 主动时，红色扇形为传动角 γ，压力角 α 与它互余。比较两个极位，再检查 180° 能否闭合。"
    :"当前角度可以闭合。把 AB 转到 180°，检查 BC、CD 能否连上 B、D。";
  return <Board control={<div className="mechanism-controls">
    <Dial name="杆长 AB" min={20} max={60} value={bars.a} unit=" mm"
      set={a=>set(crankValue(a,Math.round(angle)))}/>
    <Dial name="整度调节" min={0} max={360} value={Math.round(angle)} unit="°"
      set={v=>set(crankValue(bars.a,v))}/>
    <Choices names={limits?["验 180°","伸直极位","折叠极位"]:["回到 0°","验 180°"]}
      active={i=>stops[i]===setting} choose={i=>set(crankValue(bars.a,stops[i]))}/>
    <div className="linkage-readings">
      <span>AB = <Digits columns={2}>{bars.a}</Digits> mm</span><span>输入 <Angle value={angle}/></span>
      <span>BD ≈ <Digits columns={6}>{span.toFixed(2)}</Digits> mm</span>
    </div>
    <p>{note}</p>
  </div>} result={<>{classification.type}　{state?<span>γ = <Angle value={state.gamma}/>　α = <Angle value={state.alpha}/></span>:"无法闭合"}</>}
    record={<>AB = {bars.a} mm　<Angle value={angle}/>　{state?<>γ = <Angle value={state.gamma}/></>:"无法闭合"}</>}>
    <g transform="translate(128 106) scale(1.44 -1.44)">
      <circle r={bars.a} strokeDasharray="3 3" opacity=".45"/>
      <path d={"M"+xy(B)+"L"+xy(D)} strokeDasharray="4 2" strokeWidth="1.2" stroke={state?ink:red} opacity=".66"/>
      {state?<><Chain state={state}/><Transmission state={state}/></>:<>
        <path d={"M0 0L"+xy(B)} stroke={red} strokeWidth="3.6"/>
        <Gap B={B} D={D}/>
        <Pin point={{x:0,y:0}} fixed/><Pin point={B}/><Pin point={D} fixed/>
      </>}
    </g>
    <g className="linkage-letters">
      <text x={B.x>=0?108:140} y="130">A</text><text x="265" y="137">D</text>
      <text textAnchor="middle" x={128+label.x} y={111-label.y-(state?.aligned && setting===extended?12:0)}>B</text>
      {state&&<text textAnchor="middle" x={128+state.C.x*1.44} y={Math.max(14,95-state.C.y*1.44)}>C</text>}
    </g>
    <g textAnchor="middle">
      <text x="380" y="68">杆长和</text>
      <text x="380" y="95" className="active-label">{classification.sum} {classification.margin>0?"<":classification.margin<0?">":"="} {classification.other}</text>
      <text x="380" y="119">mm</text>
      <text x="380" y="167">{limits?"K ≈ "+limits.ratio.toFixed(3):state?"可闭合":"差 "+(span-bars.b-bars.c).toFixed(2)+" mm"}</text>
    </g>
  </Board>;
}

function Design({value,set}:Setting) {
  const {ratio,swing,theta,near,far,radius,A,bars,check}=construction(value);
  const r=radius+" "+radius;
  const ray=(p:Point,l:number)=>({x:A.x+(p.x-A.x)*14/l,y:A.y+(p.y-A.y)*14/l});
  return <Board control={<div className="mechanism-controls">
    <Dial name="行程速比 K" min={1.25} max={1.6} step={.01} value={ratio} unit=""
      set={k=>set(designValue(k,swing))}/>
    <Dial name="摇杆摆角" min={40} max={75} value={swing} unit="°" set={v=>set(designValue(ratio,v))}/>
    <div className="linkage-readings">
      <span>K = <Digits columns={4}>{ratio.toFixed(2)}</Digits></span><span>摆角 <Digits columns={2}>{swing}</Digits>°</span><span>θ ≈ <Angle value={theta}/></span>
    </div>
    <p>取 CD = 60 mm。虚线圆弧上有多个 A 可选，这里取 AC₁ 为弦 C₁C₂ 的 3/4。由两极位距离的半差求 a，半和求 b。注意最小传动角的变化。</p>
  </div>} result={<span className="linkage-readings">
    <span>a ≈ <Digits columns={5}>{bars.a.toFixed(2)}</Digits> mm</span>{" "}<span>b ≈ <Digits columns={5}>{bars.b.toFixed(2)}</Digits> mm</span>{" "}
    <span>d ≈ <Digits columns={5}>{bars.d.toFixed(2)}</Digits> mm</span>{" "}{check && <span>γ 最小 <Angle value={check.gammaMin}/></span>}
  </span>} record={<>K = {ratio.toFixed(2)}　摆角 {swing}°　θ ≈ <Angle value={theta}/></>}>
    <g transform="translate(248 167) scale(1.94 -1.94)">
      <path d={"M"+xy(A)+"A"+r+" 0 0 0 "+xy(near)+"A"+r+" 0 0 0 "+xy(far)} strokeDasharray="3 2" stroke={ink}/>
      <path d={"M"+xy(near)+"H"+far.x+"M0 0L"+xy(A)} stroke={ink} strokeDasharray="5 2"/>
      <path d={"M"+xy(near)+"L0 0 "+xy(far)} stroke={blue} strokeWidth="2.5"/>
      <path d={"M"+xy(near)+"L"+xy(A)+" "+xy(far)} stroke={ink} strokeWidth="1.5"/>
      <path d={"M"+xy(ray(near,bars.b-bars.a))+"A14 14 0 0 0 "+xy(ray(far,bars.b+bars.a))} stroke={red} strokeWidth="2.2"/>
      <Pin point={A} fixed/><Pin point={{x:0,y:0}} fixed/>
      <Pin point={near}/><Pin point={far}/>
    </g>
    <text x={219+A.x*1.94} y={171-A.y*1.94}>A</text><text x="263" y="181">D</text>
    <text x={222+near.x*1.94} y={158-near.y*1.94}>C₁</text>
    <text x={256+far.x*1.94} y={158-far.y*1.94}>C₂</text>
    <text x="21" y="27">∠C₁AC₂ = θ</text>
    <text x="419" y="203" textAnchor="end">AD 为机架</text>
  </Board>;
}

export default {
  overview: {initial:60, Drawing:Overview, trial:trials.overview},
  "four-bar-types": {initial:3, Drawing:Types, trial:trials.types},
  "crank-conditions": {initial:crankValue(30,60), Drawing:Conditions, trial:trials.conditions},
  "linkage-design": {initial:designValue(1.25,60), Drawing:Design, trial:trials.design},
} satisfies Record<string,Experiment>;
