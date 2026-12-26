import type { ChapterDesign } from "..";
import solid from "../../plates/screw.webp";
import ink from "../../plates/screw-ink.webp";

export default {
  guides: () => import("./guides"),
  experiments: () => import("./experiments"),
  mistakes: () => import("./mistakes"),
  plan: {
    model:"screw", name:"复合螺旋消隙试验台", glyph:"λ", subtitle:"从一圈导程到微量进给", lesson:"sliding-screws",
    solid, ink,
    regions:{
      overview:["梯形螺纹","M98 136L167 151L159 179L94 164Q86 152 98 136Z",134,158],
      "sliding-screws":["差动套与滑台","M151 195L160 187Q154 176 166 150L178 139L214 145L232 157L231 185L244 196V202L219 221L148 205ZM325 195L354 172L375 176Q392 172 403 186Q414 198 404 229Q395 260 367 252L325 250Z",191,176],
      "ball-screws":["返珠管与双螺母","M229 87Q228 56 242 48Q249 44 277 54L286 51L322 58L339 67Q353 70 346 90L333 119L239 99Z",280,81],
    },
    frames:[
      ["辨认两根丝杠","下层手轮带动两段同轴的梯形螺纹。上层用滚珠传力，滚珠沿铜色返珠管循环。两套滑台各有导轨，螺母不能跟着转。"],
      ["对齐螺母","在正视图中认出下层的滑台和右侧固定套。上层两个开窗螺母之间，铜色薄环是调节轴向间隙的垫片。"],
      ["展开一圈","只取下层右段。单头螺纹的螺距为 8 mm，中径 20 mm。沿中径圆柱展开一圈，底边是中径周长，高为导程，升角约 7.26°。"],
      ["跨过自锁线","牙型半角 15°。摩擦系数从 0.10 增至 0.14，当量摩擦角由 5.91° 增至 8.25°。虚线追上斜面时达到自锁临界。"],
      ["相减得微动","从右端看，手轮逆时针转一圈。右段使丝杠右移 8 mm，滑台相对丝杠左移 7.6 mm。两段同旋，滑台只右移 0.4 mm。"],
      ["换向看空回","上层反向指令为 8 μm。垫片调入 12 μm 刚好消隙，滑台走足 8 μm。再调入 8 μm，两螺母各压陷 4 μm，产生预紧。图中位移已放大。"],
    ],
    projection: () => import("./Projection"),
  },
} satisfies ChapterDesign;
