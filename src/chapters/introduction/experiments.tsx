import { Digits } from "../../experiments/Digits";
import type { Experiment } from "../../experiments/Principle";
import { Board, Dial, Switch, ink, blue, hot, paper, sequence, type Setting } from "../../experiments/Board";
import { trials } from "./trials";

function Screw({value, set}: Setting) {
  // Schematic single-start lead screw. One revolution advances the nut by one pitch.
  const dx = 20*value;
  return <Board control={<Dial {...{value,set}} name="转动手轮" min={0} max={6} step={.05} unit=" 圈"/>}
    result={<>{value.toFixed(2)} 圈 · {value.toFixed(2)} 个导程</>}>
    <path d="M6 123H434" strokeDasharray="20 4 2 4" opacity=".6"/>
    <path fill={ink} d="M26 173H375V186H26Z"/>
    <path d="M27 187H375V197H27Z" fill="url(#section-hatch)" stroke="none"/>
    <path d="M46 152H358V160H46Z" fill={paper}/>
    <path d="M45 112H361V134H45Z" fill={paper}/>
    <g clipPath="url(#thread)" stroke={blue} strokeWidth="8">
      {sequence(16).map(i=><path key={i} d={'M'+(40+20*i+dx%20)+' 108l-10 30'}/>)}
    </g>
    {[46,322].map(x=><g key={x} transform={'translate('+x+' 0)'}>
      <path d="M0 173V92L8 84H23L31 92V173Z" fill={blue} stroke={blue}/>
      <circle cx="15" cy="123" r="5" fill={paper}/>
    </g>)}
    <g transform={'translate('+dx+' 0)'}>
      <path fill={ink} d="M122 73H162V150H122Z"/>
      <rect x="106" y="141" width="72" height="27" fill={paper}/>
      <rect x="87" y="51" width="110" height="25" fill={blue} stroke={blue}/>
      <path d="M96 59h92M96 66h92" stroke={paper} strokeWidth="1.5"/>
      <path stroke={hot} strokeWidth="2" d="M142 47V21H190" markerEnd="url(#force-tip)"/>
      <circle cx="142" cy="50" r="6" stroke="none" fill={hot}/>
    </g>
    <rect x="358" y="81" width="40" height="84" rx="5" fill={blue} stroke="none"/>
    {sequence(24).map(i=>{
      const a = Math.PI*2*(i/24-value);
      return Math.cos(a)>0 && <path key={i} d={'M362 '+(123+39*Math.sin(a))+'h32'} stroke={paper} strokeWidth={i===0?5:1.3} strokeOpacity={i===0?1:.85}/>;
    })}
    <path d="M375 57C421 57 428 171 401 183" stroke={hot} strokeWidth="2.5" markerEnd="url(#force-tip)"/>
    <text x="393" y="36" textAnchor="middle">输入</text>
    <text x={198+dx} y="27">输出</text>
  </Board>;
}

function ErrorScale({value,set}: Setting) {
  const x = 220+value*14;
  return <Board control={<Dial {...{value,set}} name="调整偏差" min={-12} max={12} unit=" 微米" />}
    result={<>误差 <Digits columns={3}>{(value>0?"+":"")+value}</Digits> μm</>}>
    <text x="220" y="26" textAnchor="middle">指令 10.000 mm</text>
    <path d="M220 34V42M220 67V151" strokeDasharray="5 4"/>
    <path d="M24 104H416" strokeWidth="2"/>
    {sequence(27).map(i=><g transform={'translate('+(38+14*i)+' 104)'} key={i}>
      <path d={'M0 0v-'+((i-13)%5 ? 16 : 36)} strokeWidth={(i-13)%5?1:2}/>
      {(i-13)%5===0 && <text textAnchor="middle" y="-45">{i-13}</text>}
    </g>)}
    <path d={'M220 115H'+x} stroke={hot} strokeWidth="5"/>
    <g transform={'translate('+x+' 105)'}>
      <path d="M0 0L-10 24H10Z" fill={hot} stroke="none"/>
      <path d="M0 24V43" stroke={hot} strokeWidth="2"/>
    </g>
    <text x="243" y="195" className="display-value" textAnchor="end">{(10+value/1000).toFixed(3)}<tspan x="243" textAnchor="start"> mm</tspan></text>
  </Board>;
}

const steps = [["调查与决策","确定验收指标"],["研究与设计","完成计算与图纸"],["试制与试验","检验样机偏差"],["投产与反馈","修正设计"]];
function Iteration({ value, set }: Setting) {
  return <Board control={<Switch action={value===3?"回到任务书":"下一阶段"} run={()=>set((value+1)%4)}/>}
    result={steps[value][1]}>
    <g transform="translate(118 106)">
      {sequence(60).map(i=><path key={i} transform={'rotate('+i*6+')'} d={'M0 -98v'+(i%15?7:17)} stroke={blue}/>)}
      <circle r="71" strokeWidth="13" stroke={blue}/>
      <g style={{transform:'rotate('+90*value+'deg)'}} className="rotate-step">
        <circle cy="-71" r="13" stroke={paper} strokeWidth="3" fill={hot}/>
      </g>
      <text y="26" textAnchor="middle" className="display-value step-number">0{value+1}</text>
    </g>
    {steps.map(([stage],i)=><g transform={'translate(270 '+(44+i*42)+')'} key={stage}>
      <text className={i===value?'active-label':''}>{stage}</text>
      {i===value && <circle cx="-20" cy="-6" r="6" stroke="none" fill={hot}/>}
    </g>)}
  </Board>;
}

export default {
  "purpose": { initial: 2, Drawing: Screw },
  "requirements": { initial: -8, Drawing: ErrorScale, trial: trials.position },
  "process": { initial: 0, Drawing: Iteration },
} satisfies Record<string, Experiment>;
