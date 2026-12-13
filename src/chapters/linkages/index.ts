import type { ChapterDesign } from "..";
import solid from "../../plates/fourbar.webp";
import ink from "../../plates/fourbar-ink.webp";

export default {
  guides: () => import("./guides"),
  experiments: () => import("./experiments"),
  mistakes: () => import("./mistakes"),
  plan: {
    model:"fourbar", name:"曲柄摇杆实验台", glyph:"K", subtitle:"从整转到往复摆动", lesson:"crank-conditions",
    solid, ink,
    regions: {
      overview:["连杆 BC","M141 61Q144 49 157 48L322 13Q338 10 342 28Q344 42 332 45L159 80Q142 83 141 61Z",234,38],
      "four-bar-types":["摇杆 CD","M318 34Q319 11 336 10Q355 9 354 30L356 155Q354 177 334 174Q319 171 322 154Z",346,101],
      "crank-conditions":["曲柄 AB","M110 106L138 60Q147 47 161 59Q174 69 162 82L140 119Q134 131 119 125Q107 121 110 106Z",135,90],
      "linkage-design":["摇杆极位刻线","M270 144Q276 74 337 74L340 96Q299 99 292 147Z",293,106],
    },
    frames: [
      ["看输入与输出","左边的短臂 AB 随刻度盘整周转动。连杆 BC 把运动传到右侧，蓝色摇杆 CD 在两条铜色刻线之间往复摆动。"],
      ["找固定铰","锁紧右支架后，A、D 的距离保持不变。正视两轴，略去底座和刻度盘，用连线 AD 表示机架。"],
      ["判断整转","四杆长度依次为 30、90、60、100 mm。最短杆与最长杆之和小于另两杆之和，最短杆 AB 与机架相邻，能整周转动。"],
      ["折叠到近端","逆时针转动 AB，直到 B、A、C 共线。此时 AC 取两杆长度之差，摇杆到达一个极位。若改由 CD 驱动，连杆的力通过 A，无法带动 AB 起转。"],
      ["伸直到远端","沿原方向继续转，直到 A、B、C 共线。此时 AC 取两杆长度之和。两极位之间，摇杆摆过约 60.27°。"],
      ["核对急回","曲柄匀速转动，走过大角度的行程用时更长。摇杆两程摆角相等，快、慢程平均角速度之比等于两段曲柄转角之比。"],
    ],
    projection: () => import("./Projection"),
  },
} satisfies ChapterDesign;
