import type { ChapterDesign } from "..";
import solid from "../../plates/joint.webp";
import ink from "../../plates/joint-ink.webp";

export default {
  guides: () => import("./guides"),
  experiments: () => import("./experiments"),
  mistakes: () => import("./mistakes"),
  plan: {
    model:"joint", name:"轴毂与镜筒装配台", glyph:"T", subtitle:"从平键传矩到镜片固紧", lesson:"detachable-joints",
    solid,ink,
    regions:{
      overview:["销与压板","M189 68L206 53L276 64L291 73V84L269 101L189 83Z",240,69],
      "detachable-joints":["普通平键","M91 64L102 56L120 60V70L110 84L91 80Z",102,71],
      "permanent-joints":["过盈套与搭接","M198 168Q202 142 216 145L258 154Q277 160 258 193Q252 207 240 204L201 194Q194 188 198 168ZM189 121L210 109L276 123V140L219 129L219 137L189 131Z",224,175],
      "optical-joints":["镜片与压圈","M291 140C292 95 322 86 353 108C394 132 413 194 373 209C335 221 290 181 291 140Z",343,150],
    },
    frames:[
      ["辨认联接","左边轮毂靠平键从轴上取得转矩。中间上方是定位销与夹紧螺钉，下方是搭接试片和压合套。右边镜片要在受力后保持光学性能。"],
      ["沿轴看端面","找出轴肩上方的铜色键和右侧压圈。平键的两个侧面传力，键顶留隙。压圈沿光轴压住镜片边缘。"],
      ["换算圆周力","以轴径 40 mm、转矩 120 N·m 为例。作用半径为 20 mm，圆周力为 6000 N。正视图只给出键宽和键高，还缺沿轴向的工作长度。"],
      ["展开受压面","把工作侧面沿轴向展开。键高 8 mm，轮毂只压上半高。工作长度取 15 mm，受压面积为 60 mm²，挤压应力达到 100 MPa。"],
      ["另查剪切面","沿轴与轮毂的交界面切开。键宽 10 mm，剪切面积为 150 mm²，剪切应力为 40 MPa。两项都要与各自的许用值比较。"],
      ["给玻璃留余量","转到右侧镜片。线胀系数相差 16 × 10⁻⁶/K，半径 30 mm。降温 25 K 时镜筒多收缩 12 μm，恰好耗尽初始径向间隙。"],
    ],
    projection: () => import("./Projection"),
  },
} satisfies ChapterDesign;
