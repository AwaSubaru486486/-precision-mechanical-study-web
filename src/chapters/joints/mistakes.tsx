import type { Sketches } from "../../review/MistakeDiagram";

const weld = "直接将盖板与基座连续焊接。";
const fullLength = "取 l=L，直接使用键的总长。";
const knurlOnly = "只增大滚花节距，省去所有其他支承。";
const rigidAll = "四周全部刚性贴紧，再用力拧紧夹板。";

export default {
  overview: ({ option }) => ({
    label: option === weld
      ? "焊接使盖板与基座熔为一体，检修拆装必须破坏结构"
      : "铆接属不可拆联接，每次检修都切铆头会破坏联接件并降低精度",
    hints: {
      [weld]: "需要定期打开校准的盖板属于可拆联接工况。连续焊接会形成永久结合，无法无损反复拆装。",
      "只在盖板外缘铆接，拆装时切除铆头。": "频繁拆装必须选螺钉、定位销等可拆联接；每次切除铆头不仅损坏紧固件，也难以保持重装定位精度。",
    },
    drawing: <>
      <rect x="26" y="46" width="128" height="34" fill="var(--tint)" />
      <rect x="38" y="24" width="104" height="22" fill="var(--paper)" className="diagram-blue" />
      {option === weld ? <>
        <path className="diagram-red" d="M38 46L30 46L38 38ZM142 46L150 46L142 38Z" />
        <text x="248" y="40">连续焊缝不可无损拆</text>
        <text x="248" y="68">应选螺钉 + 定位销</text>
      </> : <>
        <circle cx="56" cy="24" r="6" className="diagram-red" />
        <circle cx="124" cy="24" r="6" className="diagram-red" />
        <path className="diagram-red" d="M56 30V80M124 30V80" />
        <text x="248" y="40">切铆头破坏紧固件</text>
        <text x="248" y="68">须用可拆重复定位</text>
      </>}
    </>,
  }),
  "detachable-joints": ({ option }) => ({
    label: option === fullLength
      ? "A 型双圆头平键两端的半圆头不参与平直侧壁受压，有效长度须扣去 b"
      : "接触高度取半键高 k = h/2，有效长度则是扣除圆头后的 l = L − b",
    hints: {
      [fullLength]: "双圆头 A 型平键两端各有一个半径 b/2 的圆头，直线工作段长度是 l = L − b，不能把圆头算进平直承压长度。",
      "取 l=L/2，因为键与轮毂只接触一半高度。": "一半高度对应的是接触高度 k ≈ h/2，不是把键长折半。A 型键的工作长度按扣除两端圆头取 l = L − b。",
    },
    drawing: <>
      <rect x="24" y="34" width="136" height="32" rx="16" fill="var(--tint)" className="diagram-blue" />
      <path className="diagram-guide" d="M40 20V82M144 20V82" />
      <path className="diagram-red" d="M40 50H144" />
      <text x="92" y="29">l = L − b</text>
      <text x="32" y="92">b/2</text>
      <text x="152" y="92">b/2</text>
      <text x="248" y="40">{option === fullLength ? "两端圆头不计入直段" : "k = h/2 是高度"}</text>
      <text x="248" y="68">有效长 l = L − b</text>
    </>,
  }),
  "permanent-joints": ({ option, force }) => ({
    label: option === knurlOnly
      ? "滚花压合仍需光面引导段或轴肩定心，单靠大节距齿纹易偏斜"
      : "轴肩与孔端面留大间隙会失去轴向定位和垂直度支承",
    hints: {
      [knurlOnly]: "滚花压合靠齿纹切入传矩，但同轴与垂直定位仍依赖轴肩端面或光面导向段，不能省去辅助定位支承。",
      "把轴肩与孔端面之间留很大的间隙。": "轴肩紧贴被联接件端面可同时保证轴向定位与垂直度；留大间隙会使零件倾斜并丧失端面支承。",
    },
    drawing: <>
      <path d="M22 44H62V26H92V84H62V66H22Z" fill="var(--tint)" className="diagram-blue" />
      <rect x={option === knurlOnly ? 92 : 108} y="32" width="52" height="46" fill="var(--paper)" className="diagram-blue" />
      {option === knurlOnly ? <>
        <path className="diagram-red" d="M98 32L108 78M112 32L122 78" />
        <text x="248" y="40">仅靠花纹易偏斜</text>
        <text x="248" y="68">须配光面与轴肩定心</text>
      </> : <>
        <path className="diagram-red" d="M92 55H108" markerEnd={force} />
        <text x="248" y="40">端面悬空失去基准</text>
        <text x="248" y="68">轴肩应紧贴端面</text>
      </>}
    </>,
  }),
  "optical-joints": ({ option, force }) => ({
    label: option === rigidAll
      ? "四周全刚性挤紧会过定位，温度变化时直接压裂或引发应力双折射"
      : "光学玻璃脆且怕附加内应力，压紧力过大既伤面形又致双折射",
    hints: {
      [rigidAll]: "光学件固紧必须按定位基准面支承并留出热胀冷缩余量；四周刚性死顶会造成过定位与热应力损坏。",
      "增大压紧力直到玻璃不能发生任何微小变形。": "玻璃抗拉弱且应力会引起折射率畸变（双折射）。固紧应适度均匀，常借助弹性垫片或压片缓冲。",
    },
    drawing: <>
      <ellipse cx="92" cy="54" rx="22" ry="34" fill="var(--tint)" className="diagram-blue" />
      <path d="M42 18H142M42 90H142" />
      <path className="diagram-red" d="M48 54H68M136 54H116" markerEnd={force} />
      {option === rigidAll ? <>
        <path className="diagram-red" d="M92 18V20M92 90V88" />
        <text x="248" y="40">四周死顶 → 过定位</text>
        <text x="248" y="68">须留热胀径向余隙</text>
      </> : <>
        <path className="diagram-red" d="M84 36Q92 54 84 72M100 36Q92 54 100 72" />
        <text x="248" y="40">过压致面形畸变</text>
        <text x="248" y="68">诱发应力双折射</text>
      </>}
    </>,
  }),
} satisfies Sketches;
