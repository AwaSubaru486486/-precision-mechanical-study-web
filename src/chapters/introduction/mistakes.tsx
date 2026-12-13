import type { Sketches } from "../../review/MistakeDiagram";

export default {
  "purpose": ({ arrow }) => ({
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
  }),
  "requirements": () => ({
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
  }),
  "process": () => ({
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
  }),
} satisfies Sketches;
