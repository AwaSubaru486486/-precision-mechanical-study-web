import { Board, blue, hot, ink, paper, sequence, type Setting } from "../../experiments/Board";
import type { Experiment } from "../../experiments/Principle";
import { mounts } from "../../experiments/structures";
import { Meter, Num } from "../cams/Controls";
import { Choices } from "../mechanisms/Controls";
import { Detachable } from "./Detachable";
import { baseKey, examples, fit, fitValue, keyValue, lens, lensValue, trials } from "./trials";

function Overview({value,set}:Setting) {
  const optic=value>=2, bonded=value%2;
  return <Board control={<div className="mechanism-controls">
    <Choices names={["机械零件","光学零件"]} active={i=>i===+optic} choose={i=>set(2*i+bonded)}/>
    <Choices names={["可拆联接","不可拆联接"]} active={i=>i===bonded} choose={i=>set(+optic*2+i)}/>
    <p>{examples[value][1]}</p>
  </div>} result={<>{examples[value][0]}　{bonded?"需重做胶层":"可拆下复装"}</>}>
    <g strokeWidth="2.5">
      {optic?<>
        <path d="M53 28H367V62H236V84H217V50H53ZM53 184H367V150H236V128H217V162H53Z" fill="url(#section-hatch)"/>
        <path d="M181 50Q139 106 181 162H217Q259 106 217 50Z" stroke={blue} fill={blue} fillOpacity=".11"/>
        {bonded?<path d="M181 51H217M181 161H217" stroke={hot} strokeWidth="7"/>:<>
          <path d="M113 50H169V80H113ZM113 162H169V132H113Z" fill={paper}/>
          <path d="M51 66H110M51 147H110" markerEnd="url(#force-tip)" stroke={hot}/>
        </>}
        <path d="M34 106H389" strokeDasharray="9 5"/>
        <text x="279" y="98">光轴</text>
      </>:bonded?<>
        <rect x="86" y="61" width="193" height="40" stroke={blue} fill={blue} fillOpacity=".13"/>
        <rect x="166" y="110" width="193" height="40" fill="url(#section-hatch)"/>
        <path d="M166 106H279" stroke={hot} strokeWidth="7"/>
        <path d="M86 82H16M359 131H429" markerEnd="url(#axis-tip)"/>
        <text x="221" y="187" textAnchor="middle">胶层传剪</text>
      </>:<>
        <circle cx="198" cy="108" r="92"/><circle cx="198" cy="108" r="54" stroke={blue}/>
        <rect x="178" y="42" width="40" height="24" fill={paper}/>
        <path d="M218 42V54M178 54V66" stroke={hot} strokeWidth="5"/>
        <path d="M218 48H333" stroke={hot} markerEnd="url(#force-tip)"/>
        <text x="351" y="55">传矩</text>
        <path d="M147 155A72 72 0 0 1 151 55" markerEnd="url(#axis-tip)"/>
        <text x="198" y="118" textAnchor="middle">轴</text>
      </>}
    </g>
  </Board>;
}

function Permanent({value,set}:Setting) {
  const {mode,length,delta,pressure,torque,mean,peak,far}=fit(value);
  const x=220-length*2, w=4*length;
  const peel=mode===2;
  return <Board control={<div className="mechanism-controls">
    <Choices names={["过盈压合","胶接 · 剪切","胶接 · 剥离"]} active={i=>mode===i} choose={i=>set(fitValue(delta,length,i))}/>
    {!mode && <Meter name="直径过盈 δ" min={0} max={40} value={delta} unit=" μm" set={d=>set(fitValue(d,length,mode))}/>}
    <Meter name={mode?"搭接长度 l":"配合长度 l"} min={10} max={60} value={length} unit=" mm" set={l=>set(fitValue(delta,l,mode))}/>
    {mode ? <p>胶层宽 20 mm，载荷 600 N。{peel?"垂直偏拉，偏心 12 mm，弯矩 7200 N·mm。按线性正应力估算，红线为受拉边。负值表示受压。":"理想面内拉力只传递均匀剪应力。实际单搭接还会因偏心而弯曲。"}图中分布用于比较，未计胶层端部奇异性。</p>
      :<p>同材实心轴和厚壁套，直径 30、60 mm，E = 200 GPa，摩擦系数 0.12。忽略端部和塑性，界面均压。转矩取即将滑动时的上限，设计许用值还需考虑安全系数。</p>}
  </div>} result={!mode?<>p <Num n={pressure}/> MPa　T <Num n={torque} width={7}/> N·m</>:
    peel?<>两端 σ <Num n={far}/>、<Num n={peak}/> MPa</>:<>平均 τ <Num n={mean}/> MPa</>}
    record={!mode?<>δ {delta} μm　l {length} mm　T <Num n={torque} width={7}/> N·m</>:<>{peel?"剥离":"剪切"}　l {length} mm　峰值 <Num n={peak}/> MPa</>}>
    {!mode?<g strokeWidth="2">
      <path d="M38 83H402V129H38Z" fill={blue} fillOpacity=".07" stroke={blue}/>
      <path d="M19 106H421" strokeDasharray="9 5"/>
      <path d={`M${x} 83V37h${w}V83ZM${x} 129v46h${w}V129Z`} fill="url(#section-hatch)"/>
      {delta>0 && sequence(7).map(i=><path key={i} d={`M${x+w*(i+.5)/7} ${72-delta*.73}V83M${x+w*(i+.5)/7} ${140+delta*.73}V129`} stroke={hot} markerEnd="url(#force-tip)"/>)}
      <text x="220" y="23" textAnchor="middle">界面压强 p</text>
      <text x="220" y="203" textAnchor="middle">配合长度 l</text>
    </g>:<g strokeWidth="2">
      <rect x="64" y="83" width={x+w-64} height="22" stroke={blue} fill={blue} fillOpacity=".08"/>
      <rect x={x} y="111" width={376-x} height="22" fill="url(#section-hatch)"/>
      <path d={`M${x} 108h${w}`} stroke={hot} strokeWidth="5"/>
      {peel?<>
        <path d="M268 81V14M268 134V201" markerEnd="url(#force-tip)" stroke={hot} strokeWidth="3"/>
        <path d={`M${x} 56H${x+w}M${x} ${56-36*far/peak}L${x+w} 20`} stroke={blue}/>
        {sequence(9).map(i=>{
          const p=far+(peak-far)*i/8;
          return <path key={i} d={`M${x+w*i/8} 56v${-36*p/peak}`} stroke={p>0?hot:ink}/>;
        })}
        <text x="56" y="179">偏拉 · 端部集中</text>
      </>:<>
        <path d="M62 94H8M378 122H432" markerEnd="url(#force-tip)" stroke={hot} strokeWidth="3"/>
        <rect x={x} y={65-mean*15} width={w} height={mean*15} stroke={blue} fill={blue} fillOpacity=".13"/>
        <text x="220" y="179" textAnchor="middle">理想剪切 · 均匀分布</text>
      </>}
    </g>}
  </Board>;
}

function Optical({value,set}:Setting) {
  const {mode,temp,load,gap,reserve,pressure,area,redundant,risk}=lens(value);
  const prism=mode===3;
  const radius=65+Math.min(26,gap*.68);
  return <Board control={<div className="mechanism-controls">
    <Choices names={mounts} active={i=>mode===i} choose={i=>set(lensValue(load,temp,i))}/>
    <Meter name={mode===2?"固化等效力":"固紧预力 F"} min={0} max={150} step={5} value={load} unit=" N" set={f=>set(lensValue(f,temp,mode))}/>
    <Meter name="温差 ΔT" min={-50} max={50} value={temp} unit=" K" set={t=>set(lensValue(load,t,mode))}/>
    <div className="drive-readings">
      <span>自由间隙 <Num n={gap}/> μm</span>
      <span>含让位量 <Num n={reserve}/> μm</span>
      <span>边缘均压 <Num n={pressure}/> MPa</span>
    </div>
    <p>{["压圈沿轴向施力，刚性筒壁留径向间隙。","三片弹簧沿轴向施力，配柔性侧垫。","用三处柔性胶点固紧，取固化残余力的等效值。","底面三点确定基准平面，夹板压向支点，对侧挡块留隙。"][mode]}
      {mode===1||mode===2?"此例允许侧向让位 18 μm。":""}承压总面积 {area} mm²。</p>
    <p>铝与玻璃线胀系数分别取 23、7 × 10⁻⁶/K。{prism?"基准到挡块":"半径"}取 30 mm，初隙 12 μm，图中放大。让位用尽后再干涉会过定位。均压超过示例警戒值 2 MPa 或发生硬接触干涉时提示应力双折射风险，未计算光程差。</p>
  </div>} result={<>{redundant?"过定位":"无过定位"}　{risk?"双折射风险":load===0?"未施力":"未触发警戒"}</>}
    record={<>{mounts[mode]}　{temp} K　{load} N　余量 <Num n={reserve}/> μm</>}>
    <g transform="translate(115 106)" strokeWidth="2.5">
      {prism?<>
        <path d="M0 -79L84 68H-84Z" stroke={blue} fill={blue} fillOpacity=".12"/>
        <path d={`M-84 31V80H-44M${84+gap*.68} 45V85`} strokeWidth="5"/>
        {[[0,-44],[54,48],[-54,48]].map(([x,y])=><circle key={x} cx={x} cy={y} r="8" fill={hot} stroke="none"/>)}
      </>:<>
        <circle r="96" fill="none" strokeWidth="4"/>
        <circle r="65" stroke={blue} fill={blue} fillOpacity=".1"/>
        <circle r={radius} stroke={gap<0?hot:ink} strokeDasharray="6 3"/>
        {mode===0?<circle r="58" strokeWidth="8" stroke={hot} opacity={.35+load/240}/>:
          sequence(3).map(i=><g key={i} transform={`rotate(${i*120})`}>
            {mode===1?<path d="M-8 -89H8V-51H-8Z" fill={paper} stroke={hot}/>:<circle cy="-59" r="10" fill={hot} stroke="none"/>}
          </g>)}
      </>}
      <text x="0" y="13" textAnchor="middle">{prism?"三点支承":"玻璃"}</text>
    </g>
    <text x="323" y="30" textAnchor="middle">边缘承压</text>
    <path d="M235 112H411V132H235ZM261 132H385V146H261Z" stroke={blue} fill={blue} fillOpacity=".1" strokeWidth="2"/>
    {load>0 && [248,398].map(x=><path key={x} d={`M${x} ${92-load*.32}V111`} strokeWidth="3" stroke={hot} markerEnd="url(#force-tip)"/>)}
    <text x="323" y="81" textAnchor="middle">{load} N</text>
    <text x="323" y="181" textAnchor="middle">{redundant?"附加约束":reserve===0?"余量用尽":"尚可让位"}</text>
  </Board>;
}

export default {
  overview:{initial:0,Drawing:Overview,trial:trials.overview},
  "detachable-joints":{initial:keyValue(baseKey),Drawing:Detachable,trial:trials.key},
  "permanent-joints":{initial:fitValue(20,20,0),Drawing:Permanent,trial:trials.permanent},
  "optical-joints":{initial:lensValue(60,0,0),Drawing:Optical,trial:trials.optical},
} satisfies Record<string,Experiment>;
