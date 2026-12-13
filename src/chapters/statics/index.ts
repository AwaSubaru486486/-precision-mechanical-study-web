import type { ChapterDesign } from "..";
import solid from "../../plates/beam.webp";
import ink from "../../plates/beam-ink.webp";

export default {
  guides: () => import("./guides"),
  experiments: () => import("./experiments"),
  mistakes: () => import("./mistakes"),
  plan: {
    model:"beam", name:"简支梁", glyph:"Σ", subtitle:"从装配到平衡", lesson:"equilibrium",
    frames: [
      ["观察整机","一根梁，两种支座。先找出铰销和滚子。把载荷放在靠左的位置，哪端分担得更多？"],
      ["认出支座","左侧 A 是固定铰支座，限制两个方向的平动。右侧 B 可以水平滚动，只限制竖向平动。"],
      ["单独取梁","略去梁的自重。120 N 的力竖直向下，离 A 点 2 m。两支座中心相距 6 m。"],
      ["用反力替换","A 点可有水平和竖直反力，B 点只有竖直反力。本例没有水平外载，所以 Aₓ 为零。"],
      ["对 A 取矩","A 点的两个反力都经过矩心。取逆时针为正，只需让 B 点的力矩与载荷的力矩抵消。"],
      ["检查平衡","先求出 B 点反力，再用竖直方向平衡求 A 点反力。两端的反力相加，正好托住 120 N。"],
    ],
    solid, ink,
    // Anchors refer to the 480 × 295 viewBox of the directory illustration.
    regions: {
      "rigid-body": ["梁身","M44 55L65 34 438 118 419 141 417 196 46 112Z",213,67],
      "force-properties": ["载荷作用点","M149 74a12 12 0 1 0 24 0a12 12 0 1 0-24 0",161,74],
      "force-system": ["取矩参考点","M43 90a23 23 0 1 0 46 0a23 23 0 1 0-46 0",66,90],
      "free-body": ["右侧滚支","M350 197L401 209 413 143 443 151 438 205 404 239 350 226Z",392,162],
      "equilibrium": ["两端支座","M31 125V86L53 61 91 68 94 135 63 158 31 150ZM352 197L367 142 408 142 443 155 438 205 405 240 350 226Z",387,151],
      "friction": ["滚子接触处","M344 217L389 234 444 199 457 218 403 251 336 233Z",399,228],
    },
    projection: () => import("./Projection"),
  },
} satisfies ChapterDesign;
