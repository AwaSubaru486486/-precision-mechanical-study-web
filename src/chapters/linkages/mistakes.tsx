import type { Sketches } from "../../review/MistakeDiagram";

export default {
  overview: ({ arrow }) => ({
    label: "连杆机构按预期运动功能分为函数生成、刚体导引与轨迹生成三类",
    hints: {
      "机架上的固定铰点能否整转。": "是否含曲柄只是构型属性，选型首要依据是工作要求（转角对应、刚体位姿或点轨迹）。",
      "机构有没有四个形状相同的杆件。": "四杆机构杆长通常互不相同，杆件形状相同既无必要也不决定功能分类。",
    },
    drawing: <>
      <path className="diagram-blue" d="M52 78L94 34L224 46L262 78" />
      <path className="diagram-guide" d="M52 78H262" />
      <path className="diagram-red" d="M126 40q34-22 68 2" markerEnd={arrow} />
      <circle cx="52" cy="78" r="4" fill="var(--paper)" />
      <circle cx="262" cy="78" r="4" fill="var(--paper)" />
      <text x="160" y="20">轨迹 / 导引 / 转角函数</text>
      <text x="160" y="96">按运动功能先选构型</text>
    </>,
  }),
  "four-bar-types": ({ arrow }) => ({
    label: "偏心轮等效曲柄长度等于几何中心与回转中心的偏心距 e，与外圆直径或盘厚无关",
    hints: {
      "偏心盘的直径。": "扩大转动副半径只增大销颈包容圆，不改变两转动副中心距（等效曲柄长仍是偏心距 e）。",
      "盘的厚度。": "盘厚影响承载与轴向尺寸，对平面四杆的等效杆长没有任何影响。",
    },
    drawing: <>
      <circle cx="122" cy="52" r="32" fill="var(--tint)" />
      <circle cx="106" cy="52" r="5" fill="var(--paper)" className="diagram-blue" />
      <circle cx="122" cy="52" r="3" fill="var(--vermilion)" stroke="none" />
      <path className="diagram-red" d="M106 52h16" strokeWidth="2.4" />
      <path className="diagram-blue" d="M154 52h44" markerEnd={arrow} />
      <text x="114" y="38">e</text>
      <text x="260" y="46">等效曲柄长 = e</text>
      <text x="260" y="70">与盘径、盘厚无关</text>
    </>,
  }),
  "crank-conditions": ({ arrow }) => ({
    label: "行程速比系数 K = (180° + θ)/(180° − θ) = 长弧扫角 / 短弧扫角 ≥ 1",
    hints: {
      "0.667，因为短弧转角更小。": "按定义 K 是工作行程与空回行程的时间（扫角）比，取大于等于 1 的值：216° / 144° = 1.5。",
      "1.25，因为 180°÷144°。": "工作与空回两段曲柄扫角之和为 360°（216° 与 144°），比值是 216° / 144° 而非 180° / 144°。",
    },
    drawing: <>
      <circle cx="104" cy="54" r="34" className="diagram-guide" />
      <path className="diagram-blue" d="M138 54A34 34 0 1 0 76 73" />
      <path className="diagram-red" d="M76 73A34 34 0 0 0 138 54" markerEnd={arrow} />
      <text x="104" y="42">216°</text>
      <text x="104" y="74">144°</text>
      <text x="242" y="46">K = 216° / 144°</text>
      <text x="242" y="70">= 1.50 (θ = 36°)</text>
    </>,
  }),
  "linkage-design": () => ({
    label: "刚体导引按三位置求固定铰 A，A 到 B₁、B₂、B₃ 等距，必为三点外接圆圆心（两垂直平分线交点）",
    hints: {
      "三个 B 点组成三角形的重心。": "重心到三顶点距离一般不等，无法用等长曲柄连接三个 B 位置。",
      "连接第一个和第三个 B 点的直线中点。": "仅用 B₁、B₃ 中点无法保证到 B₂ 的距离也等于曲柄长，必须求两弦垂直平分线交点。",
    },
    drawing: <>
      <circle cx="140" cy="64" r="46" className="diagram-guide" />
      <circle cx="96" cy="48" r="3.5" fill="var(--board)" />
      <circle cx="140" cy="18" r="3.5" fill="var(--board)" />
      <circle cx="184" cy="50" r="3.5" fill="var(--board)" />
      <path className="diagram-blue" d="M96 48L140 64L140 18M140 64L184 50" />
      <circle cx="140" cy="64" r="4" fill="var(--vermilion)" stroke="none" />
      <text x="80" y="46">B₁</text><text x="140" y="13">B₂</text><text x="198" y="48">B₃</text>
      <text x="266" y="48">A 为外接圆圆心</text>
      <text x="266" y="72">AB₁ = AB₂ = AB₃</text>
    </>,
  }),
} satisfies Sketches;
