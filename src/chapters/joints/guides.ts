import type { Guide } from "../../figures/solutionPlates";

export default {
  "exercise-11": {
    asset: "exercise-11-diagram.svg",
    viewBox: [0, 0, 704, 418],
    note: "蓝线突出轴径 Φ35、轮毂宽 B 与 A 型双圆头平键的有效直线段，红箭头标出承压与剪切验算部位。",
    steps: [
      {
        start: 0,
        title: "由轴径 Φ35 选标准截面 b×h = 10×8，按轮毂宽 B 选 L = 45",
        axis: "M122 138V250M200 389H451",
        arms: "M245 177H424V211H245Z",
        labels: [[82, 194, "d = 35"], [325, 374, "B = 52.5 → L = 45"]],
      },
      {
        start: 2,
        title: "扣除两端半圆头得有效长 l = L − b = 35，接触高 k = h/2 = 4",
        axis: "M262 177H407M262 211H407",
        arms: "M262 162V226M407 162V226",
        labels: [[334, 152, "l = L − b = 35 mm"], [334, 240, "k = h / 2 = 4 mm"]],
      },
      {
        start: 4,
        title: "分别按侧壁挤压与轴毂交界面剪切求极限转矩",
        axis: "M262 177H407V211H262Z",
        arms: "M245 194H424",
        forces: [[334, 177, 334, 150], [286, 194, 384, 194]],
        labels: [[518, 154, "挤压 T_p = 269.5 N·m"], [518, 224, "剪切 T_τ = 551.25 N·m"]],
      },
      {
        start: 7,
        title: "取较小值 269.5 N·m，回代检验挤压与剪应力余量",
        axis: "M262 177H407M262 211H407",
        arms: "M122 138V250M200 389H451",
        labels: [[512, 162, "T_max = 269.5 N·m"], [512, 228, "σ_p = 110 · τ = 44 MPa"]],
      },
    ],
  },
} satisfies Record<string, Guide>;
