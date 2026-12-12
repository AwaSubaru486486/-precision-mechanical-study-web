import { useId, type ReactNode } from "react";
import type { Card } from "./RoundSession";

type Sketch = { label:string; hints:Record<string,string>; drawing:ReactNode };

// Match the chosen option as well as the lesson. Reordering choices must not
// attach the reasoning for a different mistake to the student's answer.
function sketch(path:string,arrow:string,force:string): Sketch|undefined {
  switch(path) {
    case "read/introduction/purpose": return {
      label:"两块零件用螺栓固定，一起移动相同距离",
      hints:{
        "两个":"你数到了两个零件。试着推动左边这一块，右边能单独停下吗？",
        "由螺栓数量决定":"再增加一颗螺栓，两个零件之间依然没有相对运动。",
      },
      drawing:<>
        <path d="M40 41H141V84H40Z M141 41H242V84H141Z" fill="var(--tint)"/>
        <path d="M109 58H173V67H109Z" fill="var(--paper)"/>
        <path d="M100 52H109V73H100Z M173 52H183V73H173Z"/>
        <g className="diagram-blue">
          <path d="M54 24h61" markerEnd={arrow}/>
          <path d="M157 24h61" markerEnd={arrow}/>
          <path d="M253 41h8v43h-8"/>
          <text x="297" y="68">一组</text>
        </g>
      </>,
    };
    case "read/introduction/requirements": return {
      label:"滑架受力偏转，测头偏离原来的位置",
      hints:{
        "只检查强度":"即使应力在允许范围内，测头的偏移也可能超过测量公差。",
        "只检查外观":"两个位置的差值可能小到肉眼看不出，却足以影响读数。",
      },
      drawing:<>
        <path d="M28 18v76m-10-64 10-9m-10 24 10-9M18 60l10-9M18 75l10-9M18 90l10-9"/>
        <path className="diagram-guide" d="M29 27H211V49H29M200 49V63H301"/>
        <g className="diagram-blue" transform="rotate(7 28 38)">
          <path d="M29 27H211V49H29M192 49l8 14 8-14" fill="var(--tint)"/>
        </g>
        <path className="diagram-guide" d="M196 84h105"/>
        <path className="diagram-red" d="M240 63v21m-5-21h10m-10 21h10"/>
        <text x="278" y="79">偏移</text>
      </>,
    };
    case "read/introduction/process": return {
      label:"同一转动杆件保留两端铰孔，中心距从 L₁ 调到 L₂",
      hints:{
        "开发设计":"把两孔的中心距调长，原先的连接方式和运动原理仍然适用。",
        "完全重新发明机构":"对照两图，铰孔和杆件都还在，变化的只有长度。",
      },
      drawing:<>
        {[90,147].map((length,i)=><g key={i} transform={i?"translate(167 0)":"translate(26 0)"}>
          <rect x="-16" y="24" height="32" width={length+32} rx="16" fill="var(--tint)"/>
          <circle cx="0" cy="40" r="7"/><circle cx={length} cy="40" r="7"/>
          <path className="diagram-guide" d={`M0 40V81M${length} 40V81`}/>
          <g className="diagram-blue">
            <path d={`M0 76h${length}M-4 80l8-8m${length-8} 8 8-8`}/>
            <text x={length/2} y="97">{i?"L₂":"L₁"}</text>
          </g>
        </g>)}
      </>,
    };
    case "read/statics/rigid-body": return {
      label:"简支梁变形前的虚线与变形后的蓝线相距一个挠度",
      hints:{
        "直接把所有变形设为零":"把蓝色曲线压回虚线，恰好抹掉了要计算的位置差。",
        "只求两端反力就足够":"换一根更柔的梁，反力可以相同，挠度却会增大。",
      },
      drawing:<>
        <path d="M28 47l-13 22h26Z M312 47l-13 22h26Z M12 74h32M296 77h32"/>
        <path className="diagram-guide" d="M28 47H312M170 86h61"/>
        <path className="diagram-blue" d="M28 47C75 66.5 123 86 170 86S265 66.5 312 47"/>
        <path className="diagram-red" markerEnd={force} d="M170 7v35"/>
        <path d="M170 47v39m-5-39h10m-10 39h10"/>
        <text x="199" y="71">挠度</text>
      </>,
    };
    case "read/statics/force-properties": return {
      label:"左图三力作用线汇交，右图把三力首尾相接成闭合三角形",
      hints:{
        "只要汇交就会平衡":"把任意一支箭头加长，左图仍然汇交，右图的首尾却会错开。",
        "只须检查三个力的大小相等":"右图三条边的长度各不相同，也能首尾闭合。",
      },
      drawing:<>
        <path className="diagram-guide" d="M13 52h129M78 1v95M18 100l103-82M168 12v84"/>
        <g className="diagram-blue">
          <path d="M78 52h60" markerEnd={arrow}/>
          <path d="M78 52V4" markerEnd={arrow}/>
          <path d="M78 52L18 100" markerEnd={arrow}/>
          <path d="M214 70h60" markerEnd={arrow}/>
          <path d="M274 70V22" markerEnd={arrow}/>
        </g>
        <path className="diagram-red" d="M274 22L214 70" markerEnd={force}/>
        <text x="112" y="95">汇交</text><text x="244" y="95">闭合</text>
      </>,
    };
    case "read/statics/force-system": return {
      label:"等大反向的一对力相距 d，合力为零，仍产生大小为 Fd 的力矩",
      hints:{
        "平衡力系":"左右两力绕中点的转向相同，力矩相加。",
        "一个非零合力":"把两支箭头平移到一起就能看出，力的矢量和恰好为零。",
      },
      drawing:<>
        <rect x="44" y="43" width="252" height="18" rx="4" fill="var(--tint)"/>
        <path className="diagram-blue" d="M72 52V10" markerEnd={arrow}/>
        <path className="diagram-blue" d="M268 52V94" markerEnd={arrow}/>
        <text x="54" y="24">F</text><text x="286" y="91">F</text>
        <path className="diagram-guide" d="M72 53V90M268 52V22"/>
        <path className="diagram-red" d="M146 39a27 27 0 0 1 49 4" markerEnd={force}/>
        <path d="M72 83h84m28 0h84M68 87l8-8m188 8 8-8"/>
        <text x="170" y="88">d</text>
      </>,
    };
    case "read/statics/free-body": return {
      label:"滚支接触水平面，反力垂直于水平面，箭头从 B 点朝上",
      hints:{
        "水平反力":"滚支可以沿水平方向自由移动。忽略摩擦后，接触处没有切向力。",
        "一个反力偶":"梁端能绕 B 转动，滚支不约束这个转动。",
      },
      drawing:<>
        <rect x="57" y="46" width="150" height="11" fill="var(--tint)"/>
        <circle cx="170" cy="71" r="14"/>
        <path d="M110 85h120m-90 0-10 10m30-10-10 10m30-10-10 10m30-10-10 10"/>
        <path className="diagram-guide" d="M170 51v34h88"/>
        <path d="M170 73h12v12"/>
        <path className="diagram-blue" d="M170 51V7" markerEnd={arrow}/>
        <text x="152" y="39">B</text><text x="225" y="24">法向反力</text>
      </>,
    };
    case "read/statics/equilibrium": return {
      label:"A 处两反力通过 A 点，B 处竖向反力到 A 点的力臂为 L",
      hints:{
        "所有外力":"对 A 取矩只能消去作用线通过 A 的力。试着从 A 向右侧蓝线作垂线。",
        "B 点反力":"从 A 到 B 点反力作用线的垂距是整个跨度 L，仍然有力矩。",
      },
      drawing:<>
        <rect x="48" y="47" width="244" height="10" fill="var(--tint)"/>
        <path className="diagram-guide" d="M48 52v36M292 52v36"/>
        <path className="diagram-blue" d="M48 52V9" markerEnd={arrow}/>
        <path className="diagram-blue" d="M48 52h55" markerEnd={arrow}/>
        <path className="diagram-blue" d="M292 52V9" markerEnd={arrow}/>
        <circle cx="48" cy="52" r="4" fill="var(--vermilion)" stroke="none"/>
        <text x="29" y="57">A</text><text x="310" y="57">B</text>
        <path d="M48 83h109m26 0h109M44 87l8-8m236 8 8-8"/>
        <text x="170" y="88">L</text>
      </>,
    };
    case "read/statics/friction": return {
      label:"静摩擦力从零到上限 29 N，实际平衡点在 26 N，尚余 3 N",
      hints:{
        "29 N，静摩擦总会取最大值":"若取上限，沿斜面会多出 3 N，原来的平衡就被破坏了。",
        "0 N，因为滑块没动":"撤去这 26 N，沿斜面就有了未被抵消的力，滑块无法保持静止。",
      },
      drawing:<>
        <path className="diagram-guide" d="M22 49h290"/>
        <path className="diagram-blue" strokeWidth="5" d="M22 49h260"/>
        <path d="M22 42v15M282 32v26"/>
        <circle cx="282" cy="49" r="5" fill="var(--board)"/>
        <path className="diagram-red" d="M312 39v26"/>
        <text x="22" y="78">0</text><text x="251" y="23">实际 26 N</text>
        <text x="284" y="86">上限 29 N</text>
      </>,
    };
  }
}

export function MistakeDiagram({card,choice}:{card:Card;choice:number}) {
  const id=useId();
  const guide=sketch(card.path,"url(#"+id+"line)","url(#"+id+"force)");
  const hint=guide?.hints[card.check.options[choice]];
  if (!guide || !hint) return null;
  return <figure className="mistake-diagram">
    <figcaption>{hint}</figcaption>
    <svg viewBox="0 0 340 106" role="img" aria-label={guide.label} fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        {["line","force"].map(kind=><marker id={id+kind} key={kind} markerWidth="5" markerHeight="5" refX="5" refY="2.5" orient="auto">
          <path d="M0 0 5 2.5 0 5Z" stroke="none" fill={kind==="line"?"var(--board)":"var(--vermilion)"}/>
        </marker>)}
      </defs>
      {guide.drawing}
    </svg>
  </figure>;
}
