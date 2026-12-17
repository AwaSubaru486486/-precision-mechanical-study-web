import { Board, blue, ink, sequence, type Setting } from "../../experiments/Board";
import type { Experiment } from "../../experiments/Principle";
import { camRig, motion, phases, profile } from "../../experiments/drives";
import { Choices } from "../mechanisms/Controls";
import { decimal, Meter, Num } from "./Controls";
import { Motion } from "./Motion";
import { Profile, red, xy } from "./Profile";
import { Sizing } from "./Sizing";
import { critical, lawValue, pack, read, start, trials } from "./trials";

const cycle=sequence(361).map(t=>(225+t*.54)+","+(141-4*motion(t).s)).join(" ");
function Overview({value,set}:Setting) {
  const {s,phase}=motion(value), x=225+value*.54, y=141-4*s;
  return <Board control={<div className="mechanism-controls">
    <Meter name="凸轮转角" min={0} max={360} value={value} set={set} unit="°"/>
    <p>凸轮逆时针转动，弹簧让滚子贴住轮廓。导杆只能沿竖直导路往复。看红点走过曲线的水平段，试着找出两段休止。</p>
  </div>} result={<>{phases[phase]}　s = <Num n={s} width={5}/> mm</>}
    record={<><Num n={value} width={3} dp={0}/>°　{phases[phase]}　s = <Num n={s} width={5}/> mm</>}>
    <g transform={"translate(100 127) scale(1.27 -1.27) rotate("+value+")"}>
      <Profile cam={camRig} angle={value}/>
      <path d="M0 0H19" stroke={ink} strokeWidth="2.5"/>
    </g>
    <path d="M94 27v17m27-17v17" strokeWidth="2.5"/>
    <path d="M24 90a85 85 0 0 0 0 74" strokeWidth="2.5" markerEnd="url(#axis-tip)"/>
    <g textAnchor="middle">
      <text x="226" y="36">s / mm</text><text x="206" y="66">20</text>
      <path d="M225 47V141H429M225 61H420" opacity=".55"/>
      {[0,120,180,300,360].map(t=><path key={t} d={"M"+(225+t*.54)+" 61V147"} strokeDasharray="3 3" opacity=".5"/>)}
      <text x="225" y="166">0°</text><text x="306" y="166">150°</text><text x="418" y="166">360°</text>
      <polyline points={cycle} stroke={blue} strokeWidth="3"/>
      <path d={"M"+x+" 46V147"} stroke={red} strokeWidth="1.6"/>
      <circle cx={x} cy={y} r="5" fill={red} stroke="none"/>
      <text x="320" y="201" className="active-label">{phases[phase]}</text>
    </g>
  </Board>;
}

function Reversal({value,set}:Setting) {
  const {s,start,pitch}=profile(camRig,value);
  return <Board control={<div className="mechanism-controls">
    <Meter name="原转角 φ" min={0} max={360} value={value} set={set} unit="°"/>
    <Choices names={["起点","转 90°","转 180°","闭合"]} active={i=>[0,90,180,360][i]===value}
      choose={i=>set([0,90,180,360][i])}/>
    <p>固定凸轮，导路从 x = 6 mm 处顺时针反转。沿导路从基圆交点量红色线段 s，每隔 15° 画一个滚子圆。
      连接圆心得蓝虚线，取靠轴心一侧的包络得实线。</p>
  </div>} result={<>导路 <Num n={-value} width={4} dp={0}/>°　s = <Num n={s} width={5}/> mm</>}>
    <g transform="translate(109 106) scale(1.42 -1.42)">
      <path d="M-70 0H70M0 -69V69M6 0V69" opacity=".48" strokeWidth=".7"/>
      <Profile cam={camRig} angle={value} end={value} construction/>
    </g>
    <text x="213" y="111">x</text><text x="82" y="21">y</text>
    <g textAnchor="middle">
      <text x="333" y="29" className="active-label">反转后圆心 P</text>
      <text x="333" y="59">x = {decimal(pitch.x)} mm</text>
      <text x="333" y="85">y = {decimal(pitch.y)} mm</text>
      <path d="M259 103H407" opacity=".4"/>
      <text x="333" y="131">沿导路到垂足</text>
      <text x="333" y="158">√(36² − 6²) + s</text>
      <text x="333" y="185">= {(start+s).toFixed(2)} mm</text>
    </g>
  </Board>;
}

function Coordinates({value,set}:Setting) {
  const c=read(value), {angle,roller,outside}=c;
  const {pitch,normal,inner,outer}=profile(c,angle);
  const q=outside?outer:inner;
  const theta=Math.atan2(normal.y,normal.x)*180/Math.PI;
  return <Board control={<div className="mechanism-controls">
    <Choices names={["内包络","外包络"]} active={i=>Number(outside)===i} choose={i=>set(pack({...c,outside:i===1}))}/>
    <Meter name="凸轮转角" value={angle} min={0} max={360} unit="°" set={angle=>set(pack({...c,angle}))}/>
    <Meter name="滚子 rT" value={roller} min={4} max={14} unit=" mm" set={roller=>set(pack({...c,roller}))}/>
    <div className="drive-readings">
      <span>P (<Num n={pitch.x}/>, <Num n={pitch.y}/>) mm</span>
      <span>Q (<Num n={q.x}/>, <Num n={q.y}/>) mm</span>
    </div>
    <p>凸轮坐标系中 x 向右、y 向上。右图放大滚子，虚线为 P 处切线。沿外法向 n 加减半径，红点 Q 落在包络上。
      本例是外接盘形凸轮，实际加工取内包络。</p>
  </div>} result={<>{outside?"外":"内"}包络　OQ = <Num n={Math.hypot(q.x,q.y)} width={5}/> mm</>}
    record={<>{angle}°　rT = {roller} mm　{outside?"外":"内"}包络　OQ = <Num n={Math.hypot(q.x,q.y)} width={5}/> mm</>}>
    <g transform="translate(109 106) scale(1.4 -1.4)">
      <path d={"M0 0L"+xy(q)} strokeDasharray="2 2"/>
      <Profile cam={c} angle={angle} fixed showNormal outside={outside}/>
    </g>
    <g transform={"translate(331 91) rotate("+(-theta)+")"}>
      <circle r={roller*4.6} stroke={blue} strokeWidth="2.5" fill={blue} fillOpacity=".07"/>
      <path d="M0 -72V72" strokeDasharray="6 4" strokeWidth="2"/>
      <path d="M-67 0H81" strokeWidth="2" markerEnd="url(#axis-tip)"/>
      <path d="M10 0V10H0"/>
      <circle r="4" fill={blue} stroke="none"/>
      <circle cx={(outside?1:-1)*roller*4.6} r="5" fill={red} stroke="none"/>
    </g>
    <text x="331" y="203" textAnchor="middle">Q = P {outside?"+":"−"} rT n</text>
  </Board>;
}

export default {
  overview:{initial:60,Drawing:Overview,trial:trials.overview},
  "follower-motion":{initial:lawValue(2,60),Drawing:Motion,trial:trials.movement},
  "graphical-profile":{initial:45,Drawing:Reversal,trial:trials.reversal},
  "analytical-profile":{initial:pack(start),Drawing:Coordinates,trial:trials.coordinates},
  "cam-sizing":{initial:pack({...critical,roller:16}),Drawing:Sizing,trial:trials.sizing},
} satisfies Record<string,Experiment>;
