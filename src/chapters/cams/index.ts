import type { ChapterDesign } from "..";
import solid from "../../plates/cam.webp";
import ink from "../../plates/cam-ink.webp";

export default {
  guides: () => import("./guides"),
  experiments: () => import("./experiments"),
  mistakes: () => import("./mistakes"),
  plan: {
    model:"cam", name:"偏置滚子凸轮", glyph:"φ", subtitle:"从凸轮轮廓到推杆位移", lesson:"follower-motion",
    solid, ink,
    regions:{
      overview:["盘形凸轮","M160 126Q166 100 197 92Q226 82 245 99Q278 132 256 176Q243 210 204 197Q183 190 168 161Q157 143 160 126Z",235,147],
      "follower-motion":["位移指针","M194 70L272 86L276 49L294 52L293 109L274 107L274 95L194 77Z",277,91],
      "graphical-profile":["推杆导路","M195 10L204 5L216 8L220 23L217 58L208 75L193 72L191 61L196 41Z",206,49],
      "analytical-profile":["滚子与轮廓","M189 87Q192 77 205 76L221 72L222 87L206 95L194 95Z",202,92],
      "cam-sizing":["轴心与偏距","M171 135Q172 115 194 114Q217 115 217 143Q217 167 196 164Q172 162 171 135Z",192,143],
    },
    frames:[
      ["观察接触","蓝色凸轮逆时针转，弹簧把滚子压向轮廓。上方导套只允许推杆上下移动，横向指针把位移传给右边的标尺。"],
      ["找轴心与滚子","正对凸轮轴看。滚子中心 P 沿竖直导路移动，导路在轴心 O 右侧 6 mm。这个偏距始终不变。"],
      ["读推程中点","略去支架和弹簧。黑实线是实际轮廓，蓝虚线是滚子中心相对凸轮的轨迹。简谐推程共 120°，此时转过 60°，升了 10 mm。"],
      ["推到最高处","再转 60°，推杆再升 10 mm。位移曲线在最高处变平，滚子中心的瞬时速度降到零。"],
      ["观察远休止","从 120° 转到 180°，接触处是一段以 O 为圆心的圆弧。凸轮继续转动，推杆保持在 20 mm。"],
      ["核对整周","180° 至 300° 回程，推杆下降 20 mm。余下 60° 近休止，回到起始工况。把四段转角相加，再核对一周净位移为零。"],
    ],
    projection: () => import("./Projection"),
  },
} satisfies ChapterDesign;
