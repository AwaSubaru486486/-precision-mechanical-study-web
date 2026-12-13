import type { Sketches } from "../../review/MistakeDiagram";

export default {
  overview: ({ arrow }) => ({
    label: "螺栓刚性连接的连杆杆身与端盖没有相对运动，合并算作同一个运动构件",
    hints: {
      "杆身与端盖各算一个构件。": "构件按运动单元划分，刚性联接在一起的零件共同运动，只算一个构件。",
      "端盖算作机架。": "端盖随连杆一起平动与摆动，机架是固定不动的参考基准件。",
    },
    drawing: <>
      <rect x="44" y="34" width="106" height="36" rx="6" fill="var(--tint)" />
      <rect x="150" y="34" width="44" height="36" rx="4" fill="var(--tint)" className="diagram-blue" />
      <path className="diagram-red" d="M150 28v48" />
      <path className="diagram-blue" d="M214 52h52" markerEnd={arrow} />
      <text x="97" y="57">杆身</text>
      <text x="172" y="57">端盖</text>
      <text x="278" y="44">无相对运动</text>
      <text x="278" y="68">= 1 个构件</text>
    </>,
  }),
  "kinematic-pairs": ({ force }) => ({
    label: "凸轮轮廓与滚子点/线接触组成高副，仅限制沿公法线方向的 1 个自由度",
    hints: {
      "机架与推杆。": "推杆沿机架导路作面接触直线移动，属于低副（移动副），不是高副。",
      "机架与凸轮。": "凸轮绕机架轴线转动，轴颈与轴承面接触属于低副（转动副）。",
    },
    drawing: <>
      <ellipse cx="110" cy="60" rx="44" ry="30" fill="var(--tint)" />
      <circle cx="152" cy="40" r="14" fill="var(--paper)" className="diagram-blue" />
      <circle cx="141" cy="46" r="4" fill="var(--vermilion)" stroke="none" />
      <path className="diagram-guide" d="M108 66L176 26" />
      <path className="diagram-red" d="M152 40V14" markerEnd={force} />
      <text x="108" y="65">凸轮</text>
      <text x="242" y="42">点/线接触 = 高副</text>
      <text x="242" y="66">仅限法向 1 自由度</text>
    </>,
  }),
  "kinematic-diagram": () => ({
    label: "机构运动简图只保留影响运动规律的副位置与尺寸（如杆长、偏距），略去外形倒角与紧固螺钉距",
    hints: {
      "活塞外缘的倒角。": "倒角是工艺外形细节，不改变活塞沿导路移动的运动规律，简图中应省去。",
      "连杆端盖两螺钉之间的距离。": "端盖螺钉间距只关乎零件装配联接，不改变两转动副中心距（杆长）。",
    },
    drawing: <>
      <path className="diagram-blue" d="M52 72L130 28L254 72" />
      <circle cx="52" cy="72" r="5" fill="var(--paper)" />
      <circle cx="130" cy="28" r="5" fill="var(--paper)" />
      <circle cx="254" cy="72" r="5" fill="var(--paper)" />
      <rect x="240" y="60" width="28" height="24" rx="2" fill="var(--tint)" />
      <path className="diagram-guide" d="M36 86H294" />
      <text x="184" y="42">保留副心距与导路偏距</text>
      <text x="184" y="100">略去倒角、螺钉等非运动外形</text>
    </>,
  }),
  "degrees-of-freedom": () => ({
    label: "m 个构件在同一轴线铰接形成复合铰链，包含 (m − 1) 个独立转动副",
    hints: {
      "1 个，共用一根销就只算一个。": "一根销轴串接 m 个构件时，有 (m − 1) 对独立相对转动关系，不能只计 1 个。",
      "6 个，每一对构件都独立算一个。": "无需两两组合计数：4 个构件共铰只需 (4 − 1) = 3 个转动副即可全部联接。",
    },
    drawing: <>
      <path className="diagram-blue" d="M120 52L46 28M120 52L52 76M120 52L192 26M120 52L196 76" />
      <circle cx="120" cy="52" r="9" fill="var(--paper)" className="diagram-red" />
      <circle cx="120" cy="52" r="3" fill="var(--vermilion)" stroke="none" />
      <text x="120" y="96">m = 4 构件共铰</text>
      <text x="266" y="44">P_L = m − 1</text>
      <text x="266" y="68">= 4 − 1 = 3 个</text>
    </>,
  }),
  "structural-analysis": ({ arrow }) => ({
    label: "曲线与直线接触高副低代时，直线侧用沿公切方向的移动副，曲线侧用曲率中心处转动副",
    hints: {
      "转动副，铰点取在当下的接触点。": "高副低代须保持瞬时运动等效：曲线轮廓取曲率中心，直线轮廓曲率半径无穷大，应代为移动副。",
      "移动副，轴线沿公法线方向。": "沿公法线移动会破坏法向接触约束；移动副导路必须沿公切线方向，以保留法向约束。",
    },
    drawing: <>
      <path className="diagram-guide" d="M54 78H206" />
      <path className="diagram-blue" d="M130 22V78" />
      <circle cx="130" cy="22" r="5" fill="var(--paper)" />
      <rect x="112" y="68" width="36" height="16" fill="var(--tint)" className="diagram-red" />
      <path className="diagram-red" d="M148 76h46" markerEnd={arrow} />
      <text x="166" y="26">曲率中心 R</text>
      <text x="256" y="54">直线侧移动副</text>
      <text x="256" y="76">沿公切线方向</text>
    </>,
  }),
} satisfies Sketches;
