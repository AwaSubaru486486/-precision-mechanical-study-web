import type { ChapterDesign } from "..";
import solid from "../../plates/guideway.webp";
import ink from "../../plates/guideway-ink.webp";

export default {
  guides: () => import("./guides"),
  experiments: () => import("./experiments"),
  mistakes: () => import("./mistakes"),
  plan: {
    model:"guideway", name:"复合导轨试验台", glyph:"S", subtitle:"从偏心推力到半速滚动", lesson:"sliding-guideways",
    solid,ink,
    regions:{
      overview:["导向滑台","M137 65L162 50L278 63V77L247 102L137 79Z",224,78],
      "sliding-guideways":["斜镶条与螺钉","M137 87L245 110L247 95L257 97V112L276 116V125L243 118L137 96Z",246,112],
      "rolling-guideways":["滚珠与保持架","M81 162L268 203V217L81 174Z",171,186],
      "other-guideways":["平行簧片","M332 166L352 171V216L335 232L332 229ZM386 178L406 181V227L388 243L386 242Z",394,210],
    },
    frames:[
      ["找三条路径","上层推杆驱动滑台，下层滚珠夹在两条滚道之间。右端两片平行簧片托住微动台，表针指示移动。"],
      ["对齐接触点","正视上层推杆和下层滚珠。铜色保持架穿过八个球心，球的上下接触点分别贴住动、静滚道。"],
      ["只留一个方向","在各导向面保持接触时，滑台只沿 x 平移。上层略去床身，下层保留滚道与球心，右侧保留两片等长簧片。"],
      ["移开推力线","把上层改画成对角接触的平面模型。推力偏心距增至 120 mm，接触长度 60 mm、摩擦系数 0.25 时，两侧摩擦上限之和恰等于推力。"],
      ["追踪一个球心","下滚道静止，上滚道走 12 mm。纯滚动时球心速度是上下接触点速度的平均值，保持架只走 6 mm。看球上短线顺时针转动。"],
      ["检查寄生位移","右侧微动台向右移 2 mm。两端固接、长 60 mm 的簧片弯成 S 形，台面约下降 40 μm。图中放大了弯曲和下降量。"],
    ],
    projection: () => import("./Projection"),
  },
} satisfies ChapterDesign;
