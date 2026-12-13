import type { ChapterDesign } from "..";
import solid from "../../plates/stage.webp";
import ink from "../../plates/stage-ink.webp";

export default {
  experiments: () => import("./experiments"),
  mistakes: () => import("./mistakes"),
  plan: {
    model: "stage", name:"丝杠滑台", glyph:"Δ", subtitle:"从转动到位移", lesson:"requirements",
    frames: [
      ["观察整机","手轮转了一圈，工作台会往哪里走？先认出手轮、导向杆和上方的滑台。"],
      ["找出输入","转到正面，右侧的手轮与丝杠相连。手轮转动，丝杠跟着转。"],
      ["分清动静","只看移动的部分。螺母与工作台相连，导向结构限制它随丝杠旋转。"],
      ["沿轴线进给","理想情况下，丝杠每转一圈，工作台移动一个导程。图中箭头表示进给方向。"],
      ["对照指令","要求移动 10.000 mm，实测 9.992 mm。用实测值减去指令值，留意误差的正负号。"],
      ["核对误差","少走 0.008 mm，也就是 8 μm。再改变进给方向和载荷，才能继续判断偏差来自哪里。"],
    ],
    solid, ink,
    // Anchors refer to the 480 × 295 viewBox of the directory illustration.
    regions: {
      "purpose": ["手轮输入","M395 160a32 35 0 1 0 64 0a32 35 0 1 0-64 0",421,123],
      "requirements": ["导向轴","M72 110L145 125V145L72 130ZM280 153L349 167V187L280 173Z",326,163],
      "process": ["移动平台","M115 97L187 38 367 78 293 135 293 155 115 118Z",217,48],
    },
    projection: () => import("./Projection"),
  },
} satisfies ChapterDesign;
