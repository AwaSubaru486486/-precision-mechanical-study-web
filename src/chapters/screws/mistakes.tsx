import type { Sketches } from "../../review/MistakeDiagram";

const onePitch = "单圈移动 3 mm。";
const alwaysLock = "只要是滑动螺旋，就总能自锁。";
const preloadLock = "预紧到无轴向间隙后即可依靠丝杠自锁。";

export default {
  overview: ({ option, force }) => ({
    label: option === onePitch
      ? "双线螺纹相邻两牙距是螺距 3 mm，沿同一条螺旋线绕一圈前进导程 6 mm"
      : "导程等于线数乘螺距，双线螺距 3 mm 时每转前进 2 × 3 = 6 mm",
    hints: {
      [onePitch]: "3 mm 是相邻两牙的螺距 P。双线螺纹有两条交错螺旋线，沿同一条螺线转一圈会跨过 2 个螺距，移动 6 mm。",
      "单圈移动 9 mm。": "导程 Ph = nP。题目是双线（n = 2）、螺距 P = 3 mm，单圈轴向位移应为 2 × 3 = 6 mm，而非 3 倍。",
    },
    drawing: <>
      <path d="M26 76H158M26 30H158" />
      <path className="diagram-blue" d="M36 76L62 30M88 76L114 30" />
      <path className="diagram-guide" d="M62 76L88 30M114 76L140 30" />
      <path className="diagram-red" d="M36 86H88" markerEnd={force} />
      <path className="diagram-blue" d="M36 20H62" />
      <text x="49" y="14">P = 3</text>
      <text x="62" y="99">Ph = 2P = 6</text>
      <text x="248" y="40">{option === onePitch ? "相邻牙距是 P" : "双线 n = 2"}</text>
      <text x="248" y="68">一圈导程 Ph = 6 mm</text>
    </>,
  }),
  "sliding-screws": ({ option, force }) => ({
    label: option === alwaysLock
      ? "滑动螺旋仅在螺旋升角不大于当量摩擦角时自锁，大导程仍可反驱"
      : "只要螺纹升角仍在摩擦角之内，摩擦力足以平衡下滑分力而保持自锁",
    hints: {
      [alwaysLock]: "自锁需要满足 λ ≤ ρᵥ。若采用多头大导程螺纹使升角 λ 超过当量摩擦角 ρᵥ，滑动螺旋同样会被轴向载荷反驱。",
      "只要螺纹升角不为零，载荷就能反驱。": "把螺纹展开成斜面：只要斜面倾角 λ ≤ ρᵥ，静摩擦角就能把滑块稳稳锁住，不会因升角非零就立刻下滑。",
    },
    drawing: <>
      <path d="M24 84H162" />
      <path className="diagram-guide" d="M24 84L154 44" />
      <path className={option === alwaysLock ? "diagram-red" : "diagram-blue"} d={option === alwaysLock ? "M24 84L142 22" : "M24 84L158 60"} />
      <path className="diagram-red" d={option === alwaysLock ? "M112 38L84 53" : "M114 68L138 64"} markerEnd={force} />
      <text x="150" y="39">ρᵥ</text>
      <text x="248" y="40">{option === alwaysLock ? "λ > ρᵥ → 失去自锁" : "0 < λ ≤ ρᵥ → 仍自锁"}</text>
      <text x="248" y="68">须逐例比较 λ 与 ρᵥ</text>
    </>,
  }),
  "ball-screws": ({ option, force }) => ({
    label: option === preloadLock
      ? "双螺母预紧用来消除反向空回并提高刚度，滚珠滚动摩擦极小仍不可靠自锁"
      : "增大导程会进一步增大螺旋升角 λ，反而更容易被轴向载荷反驱",
    hints: {
      [preloadLock]: "预紧消除的是轴向间隙（空回），并不能把极低的滚动摩擦角放大到足以锁住负载；竖直或失电保位必须另配制动器。",
      "增大导程就能阻止载荷带动丝杠回转。": "导程越大，螺纹升角 λ = arctan(Ph / πd₂) 越大，斜面越陡，载荷反驱丝杠回转只会更容易。",
    },
    drawing: <>
      <path d="M22 82H164" />
      <path className="diagram-blue" d={option === preloadLock ? "M26 78L156 46" : "M26 78L142 18"} />
      <circle cx="88" cy={option === preloadLock ? 55 : 38} r="8" fill="var(--tint)" className="diagram-blue" />
      <path className="diagram-red" d={option === preloadLock ? "M76 58L48 65" : "M76 44L48 59"} markerEnd={force} />
      <text x="248" y="40">{option === preloadLock ? "预紧只消空回不自锁" : "导程加大 → λ 更陡"}</text>
      <text x="248" y="68">保位须配独立制动器</text>
    </>,
  }),
} satisfies Sketches;
