import type { ChapterDesign } from "..";
import solid from "../../plates/specimen.webp";
import ink from "../../plates/specimen-ink.webp";

export default {
  experiments:()=>import("./experiments"),
  // The integration branch binds corrections to the exact published choices.
  mistakes:async()=>({default:{}}),
  plan:{
    model:"specimen",name:"材料试样台",glyph:"ε",subtitle:"从标距到弹性模量",lesson:"metal-properties",
    frames:[
      ["认出试样","前排的样柱、硬度试块和阶梯片适合做对比。要测拉伸性能，先看上方夹头之间的圆棒。"],
      ["找标距环","两个环卡在试样的等径段。引伸计读两环的相对位移，避开夹头和机架自身的变形。"],
      ["量初始尺寸","取原标距 50 mm、原截面积 50 mm² 的试样。截面积用来算工程应力，标距用来算工程应变。"],
      ["沿轴拉伸","在弹性段把拉力加到 10 kN。切开任一截面，传递的内力都是 10 kN。除以原面积得 200 MPa。"],
      ["读取伸长量","两环间距离变为 50.050 mm，图中伸长已放大。增加的 0.050 mm 除以原标距，得到应变 0.001。"],
      ["反算弹性模量","在线性段用应力除以应变，得到 200 000 MPa，即 200 GPa。继续拉到屈服后，不能再把这个比值当作弹性模量。"],
    ],
    solid,ink,
    regions:{
      overview:["试样夹头","M122 68L133 56 162 62 172 71 164 103 152 111 123 102Z",144,66],
      "metal-properties":["拉伸标距段","M187 100L193 79 209 81 297 103 307 105 302 134 291 131 291 122 199 102 197 110 187 107Z",247,108],
      "engineering-materials":["材料样柱","M65 137L74 133 145 146 147 185 65 166Z",107,149],
      "heat-treatment":["硬度试块","M146 171L167 155 288 182 288 203 268 218 146 191Z",216,177],
      "surface-finishing":["精饰阶梯片","M284 213L304 196 322 198 328 192 344 196 352 190 380 198 380 221 360 239 284 221Z",342,209],
      "material-selection":["引伸计标尺","M191 50L198 46 321 76 315 89 191 60Z",254,66],
    },
    projection:()=>import("./Projection"),
  },
} satisfies ChapterDesign;
