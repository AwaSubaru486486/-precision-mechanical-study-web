import type { ChapterDesign } from "..";
import solid from "../../plates/mechanism.webp";
import ink from "../../plates/mechanism-ink.webp";

export default {
  guides: () => import("./guides"),
  experiments: () => import("./experiments"),
  mistakes: () => import("./mistakes"),
  plan: {
    model:"mechanism", name:"多副机构演示台", glyph:"F", subtitle:"从铰销到自由度", lesson:"degrees-of-freedom",
    solid, ink,
    regions: {
      overview:["输入臂与凸轮","M132 140L161 75Q171 63 185 81L151 152Q147 165 134 159Z",141,151],
      "kinematic-pairs":["凸轮与滚子","M65 124Q72 110 91 119L101 117 95 143 80 137Q64 139 65 124Z",94,127],
      "kinematic-diagram":["连杆两孔中心","M163 74Q165 57 184 61L349 92Q364 97 354 114L345 123 167 88Z",241,83],
      "degrees-of-freedom":["三件共用铰销","M153 78a18 17 0 1 0 36 0a18 17 0 1 0-36 0",170,79],
      "structural-analysis":["连杆与滑块","M160 78Q167 63 182 72L271 190 295 196 285 231 238 221 239 205Z",254,219],
    },
    frames: [
      ["看传动路线","输入臂和偏心凸轮固连在同一轴上。沿输入臂向上看，一根销同时把运动传给横杆和斜杆。"],
      ["对准铰心","正视左下的轴 A 和上方的销 B。略去螺钉与轴套，保留各转轴中心、导轨方向和滚子接触点。"],
      ["拆出主链","先看平行四边形 ABCD。AD 固定，三根活动杆以四个转动副相连。在图示一般位置，只需给定一个输入。"],
      ["接上滑块","增加斜杆 BE 和滑块。B 上三件共销，要算两个转动副。加上 E 处的转动副和导轨的移动副，共新增三个低副。"],
      ["分清自转","凸轮与滚子保持接触，滚子自身的转动不影响摆杆的位置。把滚子与摆杆视作一件，新增一个活动件、一个低副和一个高副。"],
      ["核对输入数","合计六个活动构件、八个低副和一个高副。自由度为一，给定输入臂的位置与装配分支，就能确定各从动件的位置。"],
    ],
    projection: () => import("./Projection"),
  },
} satisfies ChapterDesign;
