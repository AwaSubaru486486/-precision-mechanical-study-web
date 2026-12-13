import type { Sketches } from "../../review/MistakeDiagram";

export default {
  overview: ({ arrow }) => ({
    label: "灰铸铁箱体兼具刚度与减振性，选材需同时权衡刚度、减振、工艺与经济性",
    hints: {
      "只按基体硬度排列候选材料。": "硬度高不代表减振好或易于铸造成复杂箱体，齿轮箱啸叫更看重阻尼与结构刚度。",
      "箱体体积相同，只比较采购价格。": "忽略刚度与阻尼会造成轴承孔对中失准和振动放大，不能单看单价。",
    },
    drawing: <>
      <rect x="40" y="24" width="110" height="58" rx="4" fill="var(--tint)" />
      <circle cx="72" cy="53" r="14" /><circle cx="122" cy="53" r="14" />
      <path className="diagram-guide" d="M52 53h90" />
      <path className="diagram-blue" d="M180 53q14-24 28 0t28 0 28 0" />
      <path className="diagram-red" d="M180 53q14-14 28 0t28-4 28 0" />
      <path className="diagram-blue" d="M276 53h38" markerEnd={arrow} />
      <text x="95" y="96">轴承孔对中</text>
      <text x="242" y="24">减振衰减</text>
    </>,
  }),
  "metal-properties": ({ arrow, force }) => ({
    label: "弹性段斜率由弹性模量 E 决定，同 E 不同屈服强度的两钢在弹性载荷下伸长量相同",
    hints: {
      "B 的屈服强度更高，所以在相同载荷下伸长更小。": "弹性段变形取决于弹性模量 E 而非屈服强度 σs，两条线在弹性区完全重合。",
      "只要载荷小于 A 的屈服载荷，B 就会先产生永久变形。": "B 的屈服点更高，载荷低于 A 的屈服点时两杆均处于弹性区，卸载后都能复原。",
    },
    drawing: <>
      <path d="M44 90V14M44 90H306" />
      <path className="diagram-guide" d="M44 62H128V90" />
      <path className="diagram-blue" d="M44 90L138 30H218" />
      <path className="diagram-red" d="M44 90L106 50H188" />
      <circle cx="88" cy="62" r="4" fill="var(--board)" />
      <path className="diagram-blue" d="M138 30V18" markerEnd={arrow} />
      <path className="diagram-red" d="M106 50V36" markerEnd={force} />
      <text x="28" y="22">σ</text><text x="312" y="94">ε</text>
      <text x="150" y="26">B(高 σs)</text><text x="196" y="54">A</text>
      <text x="128" y="102">弹性段重合</text>
    </>,
  }),
  "engineering-materials": () => ({
    label: "45 钢中的 45 表示平均含碳量为万分之四十五即 0.45%",
    hints: {
      "屈服强度为 45 MPa。": "优质碳素结构钢牌号里的两位数字是含碳量（万分比），屈服强度标记见 Q235 等牌号。",
      "经表面淬火后的硬度固定为 45 HRC。": "硬度取决于具体热处理工艺，牌号数字只标明名义平均含碳量约 0.45%。",
    },
    drawing: <>
      <rect x="46" y="34" width="74" height="38" rx="4" fill="var(--tint)" />
      <text x="83" y="59">45 钢</text>
      <path className="diagram-blue" d="M128 53h54" />
      <rect x="190" y="24" width="112" height="58" rx="4" fill="var(--tint)" />
      <text x="246" y="48">w(C) ≈ 0.45%</text>
      <text x="246" y="70">万分之四十五</text>
    </>,
  }),
  "heat-treatment": ({ arrow }) => ({
    label: "调质处理是淬火后再进行高温回火，以获得索氏体组织的综合强韧性",
    hints: {
      "正火后低温回火。": "正火冷却速度较慢未得到马氏体，且低温回火用于保持高硬度而非综合强韧性。",
      "先高温回火，再淬火后直接使用。": "工序颠倒了：淬火态脆性大且内应力高，必须在淬火后立即高温回火才能调质。",
    },
    drawing: <>
      <path d="M36 90V14M36 90H312" />
      <path className="diagram-guide" d="M36 30H292M36 52H292" />
      <path className="diagram-blue" d="M48 90L98 28H132L152 86" />
      <path className="diagram-red" d="M168 86L208 46H252L292 88" markerEnd={arrow} />
      <text x="115" y="22">① 淬火</text>
      <text x="232" y="40">② 高温回火</text>
      <text x="22" y="22">T</text><text x="316" y="94">t</text>
    </>,
  }),
  "surface-finishing": ({ force }) => ({
    label: "轴外圆左右两侧各增加 8 μm 镀层，外径总增大 2 × 8 = 16 μm",
    hints: {
      "8 μm。": "8 μm 只是单侧半径增量，外径跨越轴心两侧，必须乘 2 计入双侧镀层厚度。",
      "4 μm。": "外径随双侧镀层增大而非减半，单侧 8 μm 对应直径增大 16 μm。",
    },
    drawing: <>
      <circle cx="170" cy="53" r="36" fill="var(--tint)" className="diagram-blue" />
      <circle cx="170" cy="53" r="24" fill="var(--paper)" />
      <path className="diagram-guide" d="M112 53H228" />
      <path className="diagram-red" d="M134 53h12" markerEnd={force} />
      <path className="diagram-red" d="M206 53h-12" markerEnd={force} />
      <text x="86" y="57">8 μm</text><text x="254" y="57">8 μm</text>
      <text x="170" y="102">Δd = 2 × 8 = 16 μm</text>
    </>,
  }),
  "material-selection": ({ arrow }) => ({
    label: "精密标尺在温升 ΔT 下的热伸长 ΔL = α L ΔT，须优先核对线膨胀系数 α",
    hints: {
      "只核对材料的抗拉强度。": "标尺几乎不受大外载，决定热变形是否超过 5 μm 的关键物性是线膨胀系数 α。",
      "只核对采购成本和供货质量。": "若 α 过大导致热伸长超差，再低成本的标尺也无法满足测量精度要求。",
    },
    drawing: <>
      <rect x="44" y="42" width="180" height="22" rx="3" fill="var(--tint)" />
      <rect x="224" y="42" width="44" height="22" rx="2" fill="none" className="diagram-red" />
      <path className="diagram-blue" d="M224 30h44" markerEnd={arrow} />
      <path className="diagram-guide" d="M44 76H224M44 70v12M224 70v12" />
      <text x="134" y="92">L = 250 mm</text>
      <text x="254" y="23">ΔL = αLΔT</text>
    </>,
  }),
} satisfies Sketches;
