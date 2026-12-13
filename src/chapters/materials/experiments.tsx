import type { ReactNode } from "react";
import { Board, blue, hot, ink, paper, sequence, type Setting } from "../../experiments/Board";
import type { Experiment } from "../../experiments/Principle";
import {
  coolingPaths, couponReading, coupons, elasticGauge, finishes, finishReading, gaugeReading, heatCycle, tensileTest,
} from "../../experiments/mechanics";
import { gauges, num, trials } from "./trials";
import "./gauges.css";

type Gauge=keyof typeof gauges;
const arrow="url(#force-tip)", axis="url(#axis-tip)";
const names=coupons.map(c=>c.name);
type Dial=[string,string|string[]];
const settings:Record<Gauge,Dial[]> = {
  load:[["拉力 F","kN"],["原面积","mm²"]],
  pull:[["拉伸进程","格"]],
  samples:[["换试样",names]],
  heat:[["加热温度","℃"],["冷却路径",coolingPaths]],
  film:[["精饰方法",finishes.map(f=>f.name)],["单面膜厚","μm"]],
  select:[["测杆材料",names],["温差 ΔT","K"],["拉力 F","N"]],
};

function Controls({id,value,set,children}:Setting & {id:Gauge;children:ReactNode}) {
  const {axes,encode,decode}=gauges[id], values=decode(value);
  return <div className="coupon-control">
    {axes.map(([min,max,step],i)=>{
      const [label,unit]=settings[id][i];
      const film=id==="film" && i===1;
      const v=film?finishReading(values[0],values[1]).thickness:values[i];
      const text=typeof unit==="string"?v.toFixed(film?1:0)+" "+unit:unit[v];
      return <label key={label} className="dial"><span>{label}</span>
        <input type="range" aria-label={label} min={min} max={max} step={step} value={values[i]} aria-valuetext={text}
          onChange={e=>{
            const next=[...values];
            next[i]=e.target.valueAsNumber;
            set(encode(...next));
          }}/>
        <b>{typeof unit==="string"?<>{num(v,4,film?1:0)} {unit}</>:text}</b>
      </label>;
    })}
    <p>{children}</p>
  </div>;
}

function GaugeLength(props:Setting) {
  const [f,a]=gauges.load.decode(props.value),r=elasticGauge(f*1000,a);
  const offset=r.extension*480, half=12*Math.sqrt(a/50);
  return <Board control={<Controls {...props} id="load">
    只读两标距环之间的变化。原长 50 mm，E = 200 GPa，保持在线弹性段。虚线标原位置，伸长已放大。
  </Controls>} result={<>σ {num(r.stress)} MPa　ΔL {num(r.extension*1000)} μm</>}
    record={<>F {num(f,2,0)} kN　A₀ {num(a,3,0)} mm²　ΔL {num(r.extension*1000)} μm</>}>
    <text x="220" y="25" textAnchor="middle">原标距 L₀ = 50 mm</text>
    <path d="M137 43H303M137 35V173M303 35V173" strokeDasharray="5 3"/>
    {[1,-1].map(s=><g key={s} transform={'translate(220 105) scale('+s+' 1)'}>
      <path d={'M0 -'+half+'H'+(97+offset)+'q15 0 29 '+(half-25)+'h26v50h-26q-14 '+(half-25)+' -29 '+(half-25)+'H0'}
        stroke={blue} fill={blue} fillOpacity=".17" strokeWidth="2"/>
      <rect x={78+offset} y="-27" width="10" height="54" rx="2" fill={ink}/>
      {f>0 && <path d={'M'+(152+offset)+' 0h'+(10+f*2.5)} stroke={hot} strokeWidth="3" markerEnd={arrow}/>}
    </g>)}
    <path d={'M'+(137-offset)+' 133v28h'+(166+offset*2)+'v-28'} stroke={hot} strokeWidth="2"/>
    <text x="152" y="196">现长 <tspan x="260" textAnchor="end">{(50+r.extension).toFixed(4)}</tspan><tspan x="260"> mm</tspan></text>
  </Board>;
}

// Use the actual engineering strains on both sides of the scale break.
const sx=(strain:number)=>strain<=.00125 ? 42+strain*54400 : 110+(strain-.00125)*1480;
const sy=(stress:number)=>176-stress*.226;
const points=sequence(101).map(i=>{const r=tensileTest(i);return sx(r.strain)+","+sy(r.stress)});
function Tension(props:Setting) {
  const r=tensileTest(props.value),x=sx(r.strain),y=sy(r.stress);
  const length=113+r.strain*206;
  return <Board control={<Controls {...props} id="pull">
    低碳钢示意曲线，弹性段横向放大。E = 200 GPa，屈服强度 250 MPa，抗拉强度 420 MPa。末点为断裂前一刻，扣除弹性恢复量后，断后伸长率 δ = 20%。
  </Controls>} result={<>{r.stage}　ε {num(r.strain*100,6,3)}%　σ {num(r.stress)} MPa</>}>
    {[1,-1].map(s=><g transform={'translate(220 31) scale('+s+' 1)'} key={s}>
      <path d={'M0 '+(-10+r.neck*6)+' Q18 -10 35 -10H'+length+'l14 -9h26v38h-26l-14 -9H35Q18 10 0 '+(10-r.neck*6)} stroke={blue} fill={blue} fillOpacity=".14" strokeWidth="2"/>
      <path d={'M'+(length+25)+' -17v34'} stroke={blue} strokeWidth="6"/>
    </g>)}
    <path d="M42 176H427M42 176V61" markerEnd={axis} strokeWidth="1.6"/>
    <text x="14" y="75">σ</text><text x="421" y="200">ε</text>
    <path d="M110 176V116M332 176V82" strokeDasharray="3 4" opacity=".65"/>
    <text x="110" y="202" textAnchor="middle">0.125%</text>
    <text x="332" y="202" textAnchor="middle">15%</text>
    <polyline points={points.join(" ")} stroke={ink} strokeDasharray="3 4" strokeWidth="1.8"/>
    <polyline points={points.slice(0,props.value+1).join(" ")} stroke={blue} strokeWidth="3"/>
    <path d={'M42 '+y+'H'+x+'V176'} stroke={hot} strokeDasharray="4 3"/>
    <text x="107" y="75">屈服</text><text x="332" y="70" textAnchor="middle">抗拉强度</text>
    <circle cx={x} cy={y} r="6" fill={hot} stroke={paper} strokeWidth="2"/>
  </Board>;
}

function Compare(props:Setting) {
  const r=couponReading(props.value);
  return <Board control={<Controls {...props} id="samples">
    五件教学试样。细线标出其他样本的位置，实心柱为所选值。比强度适合比较轻量化潜力，等尺寸变形还要看 E。减振性作定性对照。
  </Controls>} result={<>{r.name}　σᵦ {num(r.strength,3,0)} MPa　ρ {num(r.density,4,2)} g/cm³</>}
    record={<>{r.name}　比强度 {num(r.specific)} kJ/kg　E {num(r.modulus,3,0)} GPa</>}>
    {(["specific","modulus","alpha"] as const).map((key,i)=>{
      const scale=192/[120,200,80][i];
      return <g key={key} transform={'translate(10 '+(32+i*53)+')'}>
        <text>{["比强度","弹性模量","线膨胀系数"][i]}</text>
        <path d={'M97 -5h'+r[key]*scale} stroke={blue} strokeWidth="13"/>
        {coupons.map((_,j)=><path key={j} d={'M'+(97+couponReading(j)[key]*scale)+' -19v28'}
          stroke={j===props.value?hot:ink} opacity={j===props.value?1:.5} strokeWidth={j===props.value?3:1}/>)}
        <text x="347" textAnchor="end">{r[key].toFixed(i?0:1)}<tspan x="347" textAnchor="start">{[" kJ/kg"," GPa"," ×10⁻⁶/K"][i]}</tspan></text>
      </g>;
    })}
    <text x="11" y="197">减振性</text>
    {["低","高"].map((tag,j)=><g key={tag} transform={'translate('+(125+103*j)+' 191)'}>
      <circle r="8" fill={tag===r.damping?hot:paper}/><text x="16" y="6">{tag}</text>
    </g>)}
  </Board>;
}

function Heat(props:Setting) {
  const [temp,path]=gauges.heat.decode(props.value),r=heatCycle(temp,path);
  const y=157-(temp-20)*.14, end=[199,158,111,111][path];
  return <Board control={<Controls {...props} id="heat">
    珠光体共析钢的简化路径，假定充分保温，忽略晶粒长大。硬度是对比样值，时间轴不按比例。{r.transformed?"先形成奥氏体，再看冷却路径。":"未形成奥氏体，快冷也不能淬成马氏体。"}
  </Controls>} result={<>{r.structure}　{num(r.hardness,2,0)} HRC　韧性{r.toughness}</>}
    record={<>{temp} ℃　{coolingPaths[path]}　{r.structure}　{r.hardness} HRC</>}>
    <text x="19" y="22">温度</text>
    <path d="M27 158H220M27 158V32" markerEnd={axis} strokeWidth="1.5"/>
    <path d="M27 58H216" strokeDasharray="4 3"/>
    <text x="129" y="48">临界温度</text>
    <path d={'M28 157L72 '+y+'H102L'+end+' 157'+(path===3?'L145 100H173L204 157':'')} stroke={blue} strokeWidth="3"/>
    <circle cx="102" cy={y} r="5" fill={hot} stroke="none"/>
    <text x="187" y="188">时间</text>
    <circle cx="332" cy="90" r="77" fill={blue} fillOpacity=".05" strokeWidth="2"/>
    {sequence(4).map(i=><g key={i} transform={'translate('+(303+(i%2)*56)+' '+(62+Math.floor(i/2)*56)+') rotate('+[15,65,-40,25][i]+')'}>
      {r.state<2?sequence(r.state?12:6).map(j=><path key={j} d={'M-22 '+(-20+j*(r.state?3.6:7.6))+'l45 2'} stroke={blue} strokeWidth={r.state?1.5:3}/>):
        sequence(8).map(j=><g key={j} transform={'translate('+(j%3-1)*4+' '+(5*j-18)+') rotate('+(j%3===1?33:-12)+')'}>
          <path d="M-23 -2L24 0L-14 2Z" fill={blue} stroke="none"/>
          {r.state===3 && <circle cx={j%2?13:-9} cy="3" r="1.6" fill={ink}/>}
        </g>)}
    </g>)}
    <text x="332" y="195" textAnchor="middle">冷却后组织示意</text>
  </Board>;
}

function Coating(props:Setting) {
  const [i,s]=gauges.film.decode(props.value),r=finishReading(i,s);
  const scale=i===2?24:1.35, outer=r.outward*scale, inner=(r.thickness-r.outward)*scale;
  return <Board control={<Controls {...props} id="film">
    {r.substrate}基体 · {r.purpose}。虚线是原表面，假设膜厚的 {r.ratio*100}% 向外增长。各工艺的膜厚范围和放大倍率不同。孔径不变，负间隙表示过盈。
  </Controls>} result={<>直径增量 {num(r.increase)} μm　余隙 {num(r.clearance)} μm</>}
    record={<>{r.name}　膜厚 {num(r.thickness)} μm　余隙 {num(r.clearance)} μm</>}>
    <text x="118" y="21" textAnchor="middle">局部放大</text>
    <rect x="23" y={100+inner} width="189" height={68-inner} fill="url(#section-hatch)"/>
    <rect x="23" y={100-outer} width="189" height={outer+inner} fill={blue} fillOpacity=".28" stroke={blue}/>
    <path d="M12 100H230" strokeDasharray="6 4"/>
    <path d={'M113 100v-'+outer} stroke={hot} strokeWidth="4"/>
    <text x="118" y="197" textAnchor="middle">{r.substrate}基体</text>
    <g transform="translate(332 103)">
      <circle r="65" stroke={ink} strokeWidth="2"/>
      <circle r={50+r.outward} stroke={r.clearance<0?hot:blue} strokeWidth="2" fill={blue} fillOpacity=".11"/>
      <circle r="50" strokeDasharray="5 4"/>
      <path d="M-87 0H87M0 -82V82" strokeDasharray="11 4 2 4"/>
      <text y="-14" textAnchor="middle">轴</text>
      <text y="96" textAnchor="middle">孔与轴截面</text>
    </g>
  </Board>;
}

function Selection(props:Setting) {
  const [i,t,f]=gauges.select.decode(props.value),r=gaugeReading(i,t,f);
  const {alpha,modulus}=coupons[i];
  return <Board control={<Controls {...props} id="select">
    测杆长 100 mm，截面 25 mm²。α = {num(alpha,2,0)} μm/(m·K)，E = {num(modulus,3,0)} GPa。分别限制自由热伸长的绝对值与受拉伸长，两项不能相抵。超出图幅时箭头指向外侧。
  </Controls>} result={<>温漂 {num(r.thermal,6)} μm　受拉 {num(r.elastic,6,2)} μm</>}
    record={<>{coupons[i].name}　温漂 {num(r.thermal,6)} μm　受拉 {num(r.elastic,6,2)} μm</>}>
    {[r.thermal,r.elastic].map((n,j)=>{
      const limit=j?4:15, ratio=n/limit, out=Math.abs(ratio)>1;
      const displacement=Math.max(-147,Math.min(147,ratio*104));
      return <g key={j} transform={'translate(217 '+(55+103*j)+')'}>
        <text x="-194" y="-26">{j?"受力伸长":"自由热伸长"}</text>
        <text x="194" y="-26" textAnchor="end">{out?"超限":"合格"}</text>
        <path d="M-173 0H173" strokeDasharray="4 3"/>
        <path d={j?"M0 0H104":"M-104 0H104"} stroke={blue} strokeWidth="29" opacity=".1"/>
        <path d="M0 -18V18M104 -16V16" strokeWidth="1.5"/>
        {!j && <path d="M-104 -16V16" strokeWidth="1.5"/>}
        <path d={'M0 0h'+displacement} stroke={out?hot:blue} strokeWidth="8" markerEnd={Math.abs(ratio)>1.42?arrow:undefined}/>
        {!j && <text x="-104" y="40" textAnchor="middle">−15 μm</text>}
        <text y="40" textAnchor="middle">0</text><text x="104" y="40" textAnchor="middle">{limit} μm</text>
      </g>;
    })}
  </Board>;
}

export default {
  overview:{initial:gauges.load.encode(10,50),Drawing:GaugeLength,trial:trials.load},
  "metal-properties":{initial:12,Drawing:Tension,trial:trials.pull},
  "engineering-materials":{initial:1,Drawing:Compare,trial:trials.samples},
  "heat-treatment":{initial:gauges.heat.encode(780,2),Drawing:Heat,trial:trials.heat},
  "surface-finishing":{initial:gauges.film.encode(0,0),Drawing:Coating,trial:trials.film},
  "material-selection":{initial:gauges.select.encode(0,10,100),Drawing:Selection,trial:trials.select},
} satisfies Record<string,Experiment>;
