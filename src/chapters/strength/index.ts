import type { ChapterDesign } from "..";
import solid from "../../plates/shaft.webp";
import ink from "../../plates/shaft-ink.webp";

export default {
  experiments: () => import("./experiments"),
  // The integration branch binds corrections to the exact published choices.
  mistakes: async () => ({default:{}}),
  plan:{
    model:"shaft", name:"阶梯轴加载台", glyph:"σ", subtitle:"从外载到挠度", lesson:"bending",
    frames:[
      ["沿轴看过去","从左到右找测力环、双剪销和扭转鼓。这次只研究右端伸出支承的梁。"],
      ["找到固定端","梁的左端夹紧，右端自由。表头接触梁的上表面，能记录加载前后同一点的位移。"],
      ["取出悬臂","忽略孔和自重，把伸出段简化为等截面梁。长 300 mm，截面宽 12 mm、高 20 mm，弹性模量 200 GPa。"],
      ["在跨中加载","在距固定端 150 mm 处向下加 120 N。弯曲段的曲率随弯矩变化，载荷以右的梁沿切线延伸。挠度已放大。"],
      ["找危险截面","规定使下缘受拉的弯矩为正。这里根部弯矩为 −18 N·m，绝对值最大。上缘受拉，下缘受压，中性轴正应力为零。"],
      ["分别验算","根部抗弯截面系数 800 mm³，最大正应力为 22.5 MPa。自由端挠度约 0.211 mm，须再与允许的位移比较。"],
    ],
    solid,ink,
    regions:{
      overview:["测力环","M100 90a28 32 0 1 0 56 0a28 32 0 1 0-56 0M110 90a17 20 0 1 1 34 0a17 20 0 1 1-34 0",125,66],
      "axial-loading":["加载螺母","M39 79L44 56 56 45 72 49 56 59 56 98 45 95Z",50,68],
      "shear-bearing":["双剪销","M158 112a16 17 0 1 0 32 0a16 17 0 1 0-32 0",173,113],
      torsion:["扭转刻度鼓","M245 128Q248 83 270 84L296 90Q279 102 282 157L257 152Q245 149 245 128Z",266,95],
      bending:["悬臂梁","M318 132L331 119 441 144 441 160 425 172 318 146Z",373,146],
      "combined-loading":["位移表","M380 96a26 30 0 1 0 52 0a26 30 0 1 0-52 0M406 122H413V149H406Z",406,99],
    },
    projection:()=>import("./Projection"),
  },
} satisfies ChapterDesign;
