import type { Sketches } from "../../review/MistakeDiagram";

const tighten = "只要再减小轴套的径向间隙。";
const pushHarder = "能够正常移动，只要把驱动力加大。";
const cageFull = "60 mm。";
const doubleStiff = "增为原来的 2 倍。";

export default {
  overview: ({ option, force }) => ({
    label: option === tighten
      ? "圆柱面只限制四个自由度，减小间隙仍不能阻止绕轴转动"
      : "轴向止挡把唯一需要保留的直线移动自由度锁死",
    hints: {
      [tighten]: "圆柱导向面关于轴线完全对称。间隙再小，滑套仍能绕轴心自由旋转，必须增设防转键槽或辅轨。",
      "增加一个限制滑套轴向移动的止挡。": "直线运动导轨的目标是限制五个自由度、保留一个沿轴移动。加轴向止挡会把需要的工作运动也挡住。",
    },
    drawing: <>
      <path d="M22 44H156M22 68H156" />
      <rect x="64" y="34" width="52" height="44" fill="var(--tint)" className="diagram-blue" />
      <path className="diagram-guide" d="M12 56H166" />
      {option === tighten ? <>
        <path className="diagram-red" d="M132 34A26 26 0 0 1 132 78" markerEnd={force} />
        <text x="248" y="42">圆柱副仍可绕轴转</text>
        <text x="248" y="69">须另加防转面</text>
      </> : <>
        <path className="diagram-red" d="M126 24V88" />
        <path className="diagram-blue" d="M84 56H118" markerEnd={force} />
        <text x="248" y="42">轴向止挡锁死平移</text>
        <text x="248" y="69">应保留 1 个移动</text>
      </>}
    </>,
  }),
  "sliding-guideways": ({ option, force }) => ({
    label: option === pushHarder
      ? "加大偏心驱动力会按同比例放大端面法向反力和摩擦力"
      : "平行导轨但偏离中心线仍产生倾覆矩，偏距超限同样自锁",
    hints: {
      [pushHarder]: "力偶平衡使 N = F·|X|/L，总摩擦 2fN 也随 F 成正比增大。一旦 2f|X|/L ≥ 1，推力越大锁得越死。",
      "一定不会卡住，因为驱动力与运动方向平行。": "即使驱动力与导轨平行，只要作用线偏离中心线 X，就会形成倾覆力矩 F·X，把两端死死顶在导向面上。",
    },
    drawing: <>
      <path d="M28 24H152M28 74H152" />
      <rect x="52" y="28" width="76" height="42" fill="var(--tint)" className="diagram-blue" />
      <path className="diagram-guide" d="M20 49H162" />
      <path className="diagram-red" d="M52 28V12M128 70V86" markerEnd={force} />
      <path className="diagram-red" d="M128 84H162" markerEnd={force} />
      <path className="diagram-guide" d="M128 49V84" />
      {option === pushHarder ? <>
        <text x="248" y="40">N ∝ F → fN ∝ F</text>
        <text x="248" y="68">推力越大越卡紧</text>
      </> : <>
        <text x="142" y="72">X</text>
        <text x="248" y="40">平行但偏心 → M = FX</text>
        <text x="248" y="68">|X| ≥ L/(2f) 即自锁</text>
      </>}
    </>,
  }),
  "rolling-guideways": ({ option, force }) => ({
    label: option === cageFull
      ? "滚珠下点静止、上点随动轨走 60 mm，球心与保持架只走一半"
      : "滚珠纯滚动时球心速度是动静两轨速度的平均值，不会超过动轨行程",
    hints: {
      [cageFull]: "下滚道速度为 0，上滚道移动 60 mm。无滑动纯滚动时，球心速度等于两端平均值，保持架只前进 30 mm。",
      "120 mm。": "滚动体夹在静导轨与动导轨之间，球心位移始终是上轨行程的一半（60 / 2 = 30 mm），绝不会加倍。",
    },
    drawing: <>
      <path d="M18 76H168" />
      <path className="diagram-blue" d="M24 30H108" />
      <path className="diagram-guide" d="M84 30H168" />
      <circle cx="64" cy="53" r="21" className="diagram-guide" />
      <circle cx="94" cy="53" r="21" fill="var(--tint)" className="diagram-blue" />
      <path className="diagram-red" d="M64 53H94" markerEnd={force} />
      <path className="diagram-blue" d="M24 18H84" markerEnd={force} />
      <text x="54" y="13">动轨 60</text>
      <text x="248" y="40">{option === cageFull ? "上 60 · 下 0" : "速度取平均"}</text>
      <text x="248" y="68">保持架行程 = 30 mm</text>
    </>,
  }),
  "other-guideways": ({ option }) => ({
    label: option === doubleStiff
      ? "片簧刚度与厚度 h 的三次方成正比，厚度加倍刚度增为八倍"
      : "加厚片簧会急剧增大截面惯性矩，刚度增大而非减小",
    hints: {
      [doubleStiff]: "矩形截面惯性矩 I = bh³/12，平行片簧刚度 K = 2Ebh³/L³。厚度 h 变为 2 倍时，2³ = 8 倍，而非线性翻倍。",
      "减为原来的 1/2。": "厚度 h 位于刚度公式分子上的三次方位置，加厚会令片簧抗弯能力剧增至 8 倍；只有拉长 L 才会降低刚度。",
    },
    drawing: <>
      <path d="M20 84H162" />
      <rect x="44" y="20" width="94" height="14" fill="var(--tint)" className="diagram-blue" />
      <path className="diagram-guide" d="M56 34V84M126 34V84" />
      <path className="diagram-blue" d="M56 34C56 54 66 64 66 84M126 34C126 54 136 64 136 84" strokeWidth={option === doubleStiff ? 3.2 : 2.8} />
      <text x="248" y="38">K = 2Ebh³ / L³</text>
      <text x="248" y="68">{option === doubleStiff ? "h × 2 → K × 2³ = 8 倍" : "加厚变硬 → K × 8"}</text>
    </>,
  }),
} satisfies Sketches;
