import type { Guide } from "../../figures/solutionPlates";

const note = "蓝色标出关键构件与副位置，橙虚线表示导路或等效替代路径。";

export default {
  "exercise-6": {
    asset: "exercise-6-diagram.svg",
    viewBox: [0, 0, 690, 340],
    note,
    steps: [
      {
        title: "辨认唧筒的 3 个转动副与 1 个移动副",
        start: 0,
        axis: "M122 238L187 112L122 78",
        arms: "M122 78V238",
        labels: [[196, 98, "3R"], [152, 198, "1P"]],
      },
      {
        title: "定位柱塞泵地铰、偏心销与缸筒移动副",
        start: 1,
        axis: "M507 156L507 181L620 148",
        arms: "M507 181L620 148",
        labels: [[470, 146, "地铰"], [570, 126, "缸筒移动副"]],
      },
      {
        title: "汇总两机构自由度均为 F = 1",
        start: 3,
        axis: "M122 78V238M507 156V181",
        labels: [[173, 44, "n=3, P_L=4 → F=1"], [517, 44, "n=3, P_L=4 → F=1"]],
      },
    ],
  },
  "exercise-7": {
    asset: "exercise-7-diagram.svg",
    viewBox: [0, 0, 504, 313],
    note,
    steps: [
      {
        title: "清点原方案 4 个活动件与 6 个低副",
        start: 0,
        axis: "M416 198L218 127L330 263M218 127L174 58",
        labels: [[290, 94, "n=4, P_L=6 → F=0"]],
      },
      {
        title: "定位 D 点被圆弧与直线导路双重锁定",
        start: 2,
        arms: "M120 58H380",
        forces: [[174, 58, 224, 58]],
        labels: [[246, 86, "D 同时受圆与直线约束"]],
      },
      {
        title: "在 D 与滑块 J 间加连杆恢复 F = 1",
        start: 3,
        axis: "M174 58L280 58",
        arms: "M120 58H380",
        reactions: [[280, 58, 336, 58]],
        labels: [[280, 92, "增 1 杆 + 1R → F=1"]],
      },
    ],
  },
  "exercise-8": {
    asset: "exercise-8-diagram.svg",
    viewBox: [0, 0, 737, 449],
    note,
    steps: [
      {
        title: "定位 a 图滑块与两处复合铰链",
        start: 0,
        axis: "M233 116L417 206L630 123M325 164L518 59",
        labels: [[233, 94, "复合铰链"], [417, 228, "复合铰链"]],
      },
      {
        title: "用销槽高副独立复算 a 图得 F = 1",
        start: 2,
        arms: "M233 116L325 164L417 206",
        labels: [[500, 186, "n=7, P_L=10 → F=1"]],
      },
      {
        title: "计数 b 图两独立曲柄驱动，F = 2",
        start: 3,
        axis: "M105 351L170 288L322 317L562 356M291 387L517 404",
        labels: [[430, 326, "n=7, P_L=10 (或双输入校验)"]],
      },
    ],
  },
  "exercise-9": {
    asset: "exercise-9-diagram.svg",
    viewBox: [0, 0, 780, 310],
    note,
    steps: [
      {
        title: "扣除 a 图滚子局部自由度并数出两高副",
        start: 0,
        axis: "M61 81L112 190L259 149",
        arms: "M241 149a18 18 0 1 0 36 0a18 18 0 1 0-36 0",
        labels: [[259, 114, "滚子局部自转"], [168, 44, "n=3, P_L=3, P_H=2 → F=1"]],
      },
      {
        title: "核对 b 图齿轮高副与低副链得 F = 1",
        start: 2,
        axis: "M405 177L507 177L548 177L660 177",
        arms: "M627 177a33 33 0 1 0 66 0a33 33 0 1 0-66 0",
        labels: [[570, 82, "n=6, P_L=8, P_H=1 → F=1"]],
      },
    ],
  },
  "exercise-10": {
    asset: "exercise-10-diagram.svg",
    viewBox: [0, 0, 739, 334],
    note,
    steps: [
      {
        title: "核算 a 图高副低代前自由度",
        start: 0,
        axis: "M84 221L133 251",
        labels: [[182, 42, "a 图: n=8, P_L=11, P_H=1 → F=1"]],
      },
      {
        title: "a 图高副低代并拆出四个 Ⅱ 级杆组",
        start: 2,
        arms: "M84 221L133 251L210 170",
        labels: [[182, 72, "低代后 9 杆 13 低副 → Ⅱ 级机构"]],
      },
      {
        title: "b 图扣除滚子自转与重复导向虚约束",
        start: 3,
        axis: "M445 200L489 145L553 64L646 131",
        arms: "M445 200L449 251",
        labels: [[555, 40, "去局部自转 + 同轴虚约束"]],
      },
      {
        title: "b 图高副低代拆出 Ⅱ 级组与 Ⅲ 级组",
        start: 5,
        axis: "M449 251L528 189L591 103L646 131",
        labels: [[555, 276, "最高杆组 Ⅲ 级 → Ⅲ 级机构"]],
      },
    ],
  },
} satisfies Record<string, Guide>;
