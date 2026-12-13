import type { Guide } from "../../figures/solutionPlates";

const note = "蓝色标出关键杆件与极位几何，橙虚线表示极位弦、辅助线或极限边界。";

export default {
  "exercise-8": {
    asset: "exercise-8-diagram.svg",
    viewBox: [0, 0, 407, 239],
    note,
    steps: [
      {
        title: "AB 为最短杆且作连架杆 → 曲柄摇杆上限",
        start: 0,
        axis: "M79 176L63 101",
        arms: "M79 176H261",
        labels: [[148, 128, "0 < AB ≤ 15 mm"]],
      },
      {
        title: "AD 为最短杆且作机架 → 双曲柄区间",
        start: 2,
        axis: "M79 176H261",
        arms: "M79 176L63 101L314 52L261 176",
        labels: [[170, 206, "45 ≤ AB ≤ 55 mm"]],
      },
      {
        title: "其余可闭合区间构成双摇杆与共线边界",
        start: 4,
        axis: "M63 101L314 52",
        labels: [[200, 36, "(15,45) 或 (55,115) mm"]],
      },
    ],
  },
  "exercise-10": {
    asset: "exercise-10-diagram.svg",
    viewBox: [0, 0, 460, 295],
    note,
    steps: [
      {
        title: "由上下 ±10° 摆角用余弦定理求两极位距 AC₁、AC₂",
        start: 0,
        axis: "M87 56L306 211M87 211H306",
        arms: "M87 211L306 174M87 211L306 248",
        labels: [[224, 118, "AC₁=518.74, AC₂=596.58"]],
      },
      {
        title: "半差求曲柄 AB、半和求连杆 BC 并核对临界",
        start: 3,
        axis: "M87 56L142 40L306 211",
        labels: [[246, 56, "AB=38.92, BC=557.66 mm"]],
      },
    ],
  },
  "exercise-11": {
    asset: "exercise-11-diagram.svg",
    viewBox: [0, 0, 432, 274],
    note,
    steps: [
      {
        title: "标出摇杆 45° 摆角与极位夹角 θ = 36°",
        start: 0,
        axis: "M63 213L220 56M63 213H361",
        arms: "M220 56L361 213",
        labels: [[180, 148, "θ = 36°"]],
      },
      {
        title: "旋转射线与摇杆圆求得第一组可行杆长",
        start: 1,
        axis: "M361 213L315 99L220 56",
        labels: [[286, 46, "AB=22.51, BC=48.33 mm"]],
      },
      {
        title: "反向射线求得第二组可行杆长",
        start: 3,
        arms: "M63 213L220 56L361 213",
        labels: [[230, 246, "或 AB=49.31, BC=120.15 mm"]],
      },
    ],
  },
  "exercise-15": {
    asset: "exercise-15-diagram.svg",
    viewBox: [0, 0, 712, 357],
    note,
    steps: [
      {
        title: "建立坐标系，标出偏距 e 与初位角 φ₀、ψ₀",
        start: 0,
        axis: "M533 296L443 80L155 154",
        arms: "M155 154H533V296",
        labels: [[578, 224, "e"], [388, 128, "a, b"]],
      },
      {
        title: "沿水平与竖直投影建立显式闭环方程",
        start: 3,
        axis: "M533 296L483 66L224 154",
        arms: "M155 154H224",
        labels: [[190, 134, "位移 s"]],
      },
      {
        title: "对闭环求导得零位传动比 ds/dφ = a",
        start: 5,
        forces: [[224, 154, 155, 154]],
        labels: [[360, 260, "零位比 ds/dφ = a"]],
      },
    ],
  },
} satisfies Record<string, Guide>;
