import { Board, Dial, Switch, blue, hot, ink, paper, type Setting } from "../../experiments/Board";
import { Digits } from "../../experiments/Digits";
import type { Experiment } from "../../experiments/Principle";
import { mobility, polar } from "../../experiments/kinematics";
import elevation from "../../plates/orbit/mechanism-20.webp";
import { Train } from "./Projection";
import { CountLine, features, pairSetting, pairs, split, trials } from "./trials";
import { Choices } from "./Controls";

function Freedom({value,set}: Setting) {
  const {raw,corrected}=mobility(value);
  const has = (i:number) => Boolean(value & (1<<i));
  return <Board control={<div className="mechanism-controls">
    <Choices names={features} active={has} choose={i=>set(value ^ (1<<i))}/>
    <div className="mechanism-counts">
      <div>直数　<CountLine count={raw}/></div>
      <div>复核　<CountLine count={corrected}/></div>
    </div>
    <p>直数时每处铰销只算一副。{has(0)?"B 处三件共销，应计 2 副。":"B 处两件相连计 1 副。"}
      {has(1)?"保持接触，将滚子和摆杆合并计数。":""}
      {has(2)?"两侧杆等长且平行，中点间距恒定，去掉中杆及其两铰。":""}</p>
    </div>} result={<>有效自由度 F = {corrected.freedom}</>}
    record={<>直数 {raw.freedom}　复核 {corrected.freedom}　{features.filter((_,i)=>has(i)).join(" · ")||"基础四杆"}</>}>
    <g transform="translate(4 -22) scale(.55)">
      <Train slider={+has(0)} roller={+has(1)} tie={+has(2)}/>
    </g>
    <text x="125" y="31">B</text>
    <text x="220" y="201" textAnchor="middle">
      活动件 {corrected.n}　　低副 {corrected.low}　　高副 {corrected.high}
    </text>
    {has(1) && <path d="M74 89L58 117" stroke={hot} strokeWidth="2" markerEnd="url(#force-tip)"/>}
  </Board>;
}

function Overview({value,set}:Setting) {
  const names=["零件","构件","运动链"];
  return <Board control={<div className="mechanism-controls">
    <Choices names={names} active={i=>i===value} choose={set}/>
    <p>{["找出左侧铜色凸轮、蓝色输入臂和连接它们的轴。三件之间有相对运动吗？",
      "轴、凸轮和输入臂固定在一起，同属一个原动件。底座、支架和导轨组成机架。",
      "固定机架，给输入臂一个转角。横杆和斜杆传递运动，滑块沿机架导轨平移。"][value]}</p>
  </div>} result={["同轴装配","固连为一件","一个独立输入"][value]}>
    <g transform="translate(39 -6) scale(.50)">
      <image width="720" height="440" href={elevation} opacity={[1,.33,0][value]} className="support-pair"/>
      <g opacity={value===2?1:0} className="support-pair"><Train slider={1} roller={1}/></g>
      <g opacity={value===1?1:0} className="support-pair" stroke={blue}>
        <circle cx="169.77" cy="252.59" r="72.76" fill={blue} fillOpacity=".22" strokeWidth="4"/>
        <path d="M193 265L269 106" strokeWidth="38" strokeLinecap="round"/>
        <circle cx="193" cy="265" r="12" fill={paper} strokeWidth="4"/>
        <path d="M28 373H692M253 295H635M253 347H635" strokeWidth="8" stroke={ink}/>
      </g>
    </g>
    <path d={"M30 67H80L135 125M362 58H302L225 47M38 193H96L"+(value===2?"171 168":"131 180")} stroke={hot}/>
    <g fill={hot} stroke="none"><circle cx="135" cy="125" r="4"/><circle cx="225" cy="47" r="4"/><circle cx={value===2?171:131} cy={value===2?168:180} r="4"/></g>
    <text x="16" y="58">{value?"原动件":"输入轴"}</text>
    <text x="351" y="49">{value?"从动件":"横杆"}</text>
    <text x="9" y="187">{value?"机架":"底座"}</text>
  </Board>;
}

function Pair({value,set}:Setting) {
  const {kind,position,unit}=pairSetting(value);
  const max=kind===1?100:360;
  const tip=polar(66,position), cam=polar(16,position);
  const x=132+cam.x, y=130-cam.y, gy=y-Math.sqrt(57**2-cam.x**2);
  const limits=kind===2?1:2;
  return <Board control={<div className="mechanism-controls">
    <Choices names={pairs} active={i=>kind===i} choose={i=>set(i*361+Math.round(position*(i===1?100:360)/max))}/>
    <Dial name={kind===1?"沿轨移动":"输入转角"} min={0} max={max} value={position}
      set={v=>set(kind*361+v)} unit={unit}/>
    <p>{["铰心不能相对平移，只剩绕轴转动。","滑块不能转动，也不能横穿导轨，只能沿轨道平移。",
      "改用直动滚子从动件。红点处沿公法线保持接触，导轨的约束另计。"][kind]}</p>
  </div>} result={<>{pairs[kind]} <Digits columns={3}>{position}</Digits>{unit} · 限制 {limits} 个自由度</>}>
    {kind===0 && <>
      <circle cx="132" cy="105" r="66" strokeDasharray="5 4"/>
      <path d={'M132 105l'+tip.x+' '+(-tip.y)} stroke={blue} strokeWidth="18" strokeLinecap="round"/>
      <circle cx="132" cy="105" r="7" fill={paper} strokeWidth="2"/>
      <circle cx={132+tip.x} cy={105-tip.y} r="6" fill={hot} stroke={paper}/>
      <path d="M51 105a81 81 0 0 1 81-81" stroke={hot} strokeWidth="2" markerEnd="url(#force-tip)"/>
    </>}
    {kind===1 && <>
      <path d="M18 75H247M18 133H247" strokeWidth="4"/>
      <path d="M18 104H247M45 50H220" stroke={hot} strokeWidth="2" markerStart="url(#force-tip)" markerEnd="url(#force-tip)"/>
      <rect x={18+position*1.67} y="80" width="62" height="48" stroke={blue} fill={paper} strokeWidth="4"/>
      <circle cx={49+position*1.67} cy="104" r="6" fill={hot} stroke="none"/>
    </>}
    {kind===2 && <>
      <circle cx={x} cy={y} r="40" stroke={blue} strokeWidth="4" fill={blue} fillOpacity=".12"/>
      <path d={'M132 130L'+x+' '+y} stroke={blue} strokeWidth="4"/>
      <circle cx="132" cy="130" r="5" fill={paper}/>
      <path d={'M132 '+gy+'V9'} strokeWidth="10"/>
      <path d="M122 12V37M142 12V37" strokeWidth="3"/>
      <circle cx="132" cy={gy} r="17" fill={paper} strokeWidth="3"/>
      <path d={'M132 '+gy+'L'+x+' '+y} strokeDasharray="4 4"/>
      <circle cx={132+cam.x*17/57} cy={gy+(y-gy)*17/57} r="5" fill={hot} stroke="none"/>
      <path d="M189 57V89" stroke={hot} strokeWidth="2" markerStart="url(#force-tip)" markerEnd="url(#force-tip)"/>
    </>}
    <text x="272" y="59">相对自由度</text><text x="270" y="111" className="display-value">3 − {limits} = {3-limits}</text>
    <text x="272" y="151">{["绕定点转动","沿直线移动","切向滑动与自转"][kind]}</text>
  </Board>;
}

function Diagram({value,set}: Setting) {
  // Keep scale and opacity together when the board is pinned or exchanged.
  const factor=Math.floor(value/101), opacity=value%101, mu=factor/10;
  return <Board control={<div className="mechanism-controls">
    <Dial name="长度比例尺" min={1} max={2} step={.1} value={mu} unit=" mm/mm" set={n=>set(Math.round(n*10)*101+opacity)}/>
    <Dial name="外形透明度" min={0} max={100} value={opacity} unit="%" set={n=>set(factor*101+n)}/>
    <p>取两孔中心距 BC 为 81 mm。比例尺 μₗ 表示每毫米图长对应的实际长度。屏幕示意按比例缩放。</p>
  </div>} result={<>μₗ = {mu.toFixed(1)} mm/mm　透明 <Digits columns={3}>{opacity}</Digits>%</>}>
    <g transform={'translate(220 100) scale('+(.47/mu)+') translate(-360 -220)'}>
      <image href={elevation} width="720" height="440" opacity={1-opacity/100}/>
      <g opacity={.18+.0082*opacity}><Train slider={1} roller={1}/></g>
      <path d="M269 80V34M576 80V34M269 48H576" stroke={hot} strokeWidth={3*mu}/>
    </g>
    <text x={220+29/mu} y={97-81/mu} textAnchor="middle">BC</text>
    <text x="220" y="207" textAnchor="middle">图长 = 81 ÷ {mu.toFixed(1)} ≈ {(81/mu).toFixed(1)} mm</text>
  </Board>;
}

function Structure({value,set}:Setting) {
  const {grade,remaining,next,groups}=split(value);
  const removed=value%3, triad=value>=3;
  const active=next?.grade;
  return <Board control={<div className="mechanism-controls">
    <Choices names={["II 级","III 级"]} active={i=>i===+triad} choose={i=>set(3*i)}/>
    <Switch action={next?"拆出 "+active+" 级杆组":"装回全部杆组"} run={()=>set(next?value+1:+triad*3)}/>
    <p>{next?"蓝色为下一组。"+(triad&&removed===0?"三副构件和三根二副杆必须一起拆。":"连杆和摇杆一起拆，保留原动件。"):
      "只剩红色原动件和机架。原机构取所含基本杆组的最高级别。"} 共拆 {removed} / {groups.length} 组。</p>
  </div>} result={<>原机构 {grade} 级　剩余 F = {remaining.freedom}</>}
    record={<>{grade} 级　已拆 {removed} / {groups.length} 组　剩余 F = {remaining.freedom}</>}>
    <path d="M42 146L85 62" stroke={hot} strokeWidth="9"/>
    <g opacity={next?1:0} className="support-pair" stroke={active==="II"?blue:ink}>
      <path d="M85 62L147 44 210 62 185 146" strokeWidth="8" strokeLinejoin="round"/>
      <path d="M85 62H210" strokeWidth="3"/>
      <circle cx="210" cy="62" r="7" fill={paper} strokeWidth="2"/>
    </g>
    <g opacity={active==="III"?1:0} className="support-pair" stroke={blue}>
      <path d="M147 44L271 33M313 80L393 45M302 122L373 146" strokeWidth="7"/>
      <path d="M271 33L313 80 302 122Z" strokeWidth="4" fill={blue} fillOpacity=".15"/>
      {[[147,44],[271,33],[313,80],[302,122]].map(([x,y])=><circle key={x} cx={x} cy={y} r="6" fill={paper} strokeWidth="2"/>)}
    </g>
    {[[42,146],[185,146],[393,45],[373,146]].map(([x,y],i)=>
      <g key={x} transform={'translate('+x+' '+y+')'} opacity={i===0||i===1&&next||i>1&&active==="III"?1:.15}>
        <path d="M0 0l-12 15h24ZM-20 15H20" strokeWidth="2" fill={paper}/>
        <rect x="-20" y="15" width="40" height="7" stroke="none" fill="url(#section-hatch)"/>
        <circle r="6" fill={paper} strokeWidth="2"/>
      </g>)}
    <circle cx="85" cy="62" r="7" fill={paper} strokeWidth="2"/>
    <text x="220" y="199" textAnchor="middle">{next?active+" 级杆组　3 × "+next.n+" − 2 × "+next.low+" = 0":"原动件　3 × 1 − 2 × 1 = 1"}</text>
  </Board>;
}

export default {
  overview: { initial:0, Drawing:Overview },
  "kinematic-pairs": { initial:55, Drawing:Pair, trial:trials.pair },
  "kinematic-diagram": { initial:1040, Drawing:Diagram },
  "degrees-of-freedom": { initial:3, Drawing:Freedom, trial:trials.mobility },
  "structural-analysis": { initial:3, Drawing:Structure, trial:trials.structure },
} satisfies Record<string,Experiment>;
