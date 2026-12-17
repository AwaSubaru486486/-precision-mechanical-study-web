import { Board, blue, Dial, ink, type Setting } from "../../experiments/Board";
import { Meter, Num } from "../cams/Controls";
import { Choices } from "../mechanisms/Controls";
import { Drive, red, Tensions } from "./Drive";
import { load, loadValue, type Bench } from "./trials";

type Result=ReturnType<typeof load>["result"];

// Follow a material point from the tight span into the small driver.
// Within the arcs the shape is schematic. Jumps are the bending terms.
function Stresses({result}:{result:Result}) {
  const {high,low,centrifugal,bending}=result;
  const y=(stress:number)=>168-8.8*(stress+centrifugal);
  const a=y(high), b=y(low);
  const c=y(high+bending[0]), d=y(low+bending[0]);
  const e=y(low+bending[1]), f=y(high+bending[1]);
  return <g>
    <path d="M22 15V168H424" strokeWidth="1.5"/>
    {[117,217,317].map(x=><path key={x} d={"M"+x+" 12V176"} opacity=".55" strokeDasharray="4 4"/>)}
    <path d={"M22 "+y(0)+"H424"} stroke={red} strokeDasharray="6 4" strokeWidth="2"/>
    <path d={"M22 "+a+"H117L217 "+b+"H317L417 "+a}
      stroke={ink} strokeWidth="1.75" strokeDasharray="5 4"/>
    <path d={"M22 "+a+"H117V"+c+"L217 "+d+"V"+b+"H317V"+e+"L417 "+f+"V"+a}
      stroke={blue} strokeLinejoin="round" strokeWidth="3"/>
    <circle cx="117" cy={c} r="5" fill={red} stroke="none"/>
    <text x="108" y={c-9} textAnchor="end">最大</text>
    <text x="405" y="25" textAnchor="end">σ / MPa</text>
    {["紧边","小轮","松边","大轮"].map((name,i)=>
      <text key={name} x={69+100*i} y="198" textAnchor="middle">{name}</text>)}
  </g>;
}

export function Mechanics({value,set}:Setting) {
  const {config,result,slip}=load(value);
  const {preload,friction,wrap,speed,demand,critical,stress}=config;
  const {drive,limit,state,tight,slack,high,centrifugal,bending,maximum}=result;
  const update=(change:Partial<Bench>)=>set(loadValue({...config,...change}));
  const scope=slip?"临界":"";
  // Only the critical detent may sit between two whole-newton ticks.
  // Move to the next integer in the direction of the first key press.
  const tick=Number(demand.toFixed(2));
  const adjust=(n:number)=>update({critical:false,demand:n<tick?Math.floor(n):Math.ceil(n)});
  return <Board control={<div className="mechanism-controls">
    <Choices names={["张力与打滑","一周应力"]} active={i=>i===Number(stress)} choose={i=>update({stress:!!i})}/>
    <div className="drive-meter">
      <Dial name="需求拉力" min={0} max={400} step={critical ? .01 : 1} value={tick} set={adjust} unit=" N"/>
      <span><Num n={demand}/> N</span>
    </div>
    <Choices names={["空载","调到临界","超载 400 N"]} active={i=>[!demand,critical,demand===400][i]}
      choose={i=>update({critical:i===1,demand:i===2?400:0})}/>
    <Meter name="初拉力 F₀" min={100} max={300} value={preload} set={preload=>update({preload})} unit=" N"/>
    <Meter name="摩擦系数 f" min={.2} max={.5} step={.01} value={friction} set={friction=>update({friction})} unit="" dp={2}/>
    <Meter name="小轮包角" min={154} max={168} value={wrap} set={wrap=>update({wrap})} unit="°"/>
    {stress && <Meter name="带速 v" min={5} max={30} value={speed} set={speed=>update({speed})} unit=" m/s"/>}
    <div className="drive-readings">
      <span>F₁ = <Num n={tight}/> N</span>
      <span>F₂ = <Num n={slack}/> N</span>
      <span>上限 <Num n={limit}/> N</span>
    </div>
    {stress?<><div className="drive-readings">
      <span>拉 <Num n={high} width={5}/></span><span>弯 <Num n={bending[0]} width={4}/></span>
      <span>离心 <Num n={centrifugal} width={4}/></span><span>合计 <Num n={maximum} width={5}/> MPa</span>
    </div>
    <p>平带截面 20 × 2 mm，密度 1200 kg/m³，弯曲模量 100 MPa。红虚线为离心项，黑虚线再计入拉伸，实线再加弯曲。
      轮上变化按直线示意，最大值在紧边进入小轮处。</p></>
    :<p>小轮逆时针主动，箭头表示带对小轮的拉力。调中心距改变包角。忽略离心项对摩擦限值的影响，F₁ + F₂ = 2F₀。
      点「调到临界」可跟随上限，拖动需求恢复整牛顿调节。</p>}
    {slip && <p>需求超过上限。张力和应力按打滑临界值显示，不能由此推算打滑后的实际值。</p>}
  </div>} result={<>{state}　{stress?<>{scope}σ 最大 <Num n={maximum} width={5}/> MPa</>
    :<>{scope}F₁ − F₂ = <Num n={tight-slack}/> N</>}</>}
    record={<>{state}　需求 <Num n={demand}/> N　上限 <Num n={limit}/> N　{speed} m/s</>}>
    {stress?<Stresses result={result}/>:<>
      <g transform="translate(71 106) scale(.94)">
        <Drive drive={drive}/>
        <Tensions drive={drive} tight={tight} slack={slack}/>
      </g>
      <text x="47" y="32">{scope}F₁　{demand?"紧边":"上边"}</text>
      <text x="47" y="198">{scope}F₂　{demand?"松边":"下边"}</text>
      <text x="71" y="98" textAnchor="middle">1</text>
      <text x={71+.94*drive.center} y="98" textAnchor="middle">2</text>
    </>}
  </Board>;
}
