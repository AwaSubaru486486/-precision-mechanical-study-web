import type { Guide } from "../../figures/solutionPlates";

const note = "箭头表示受力、截面或转向方向，长度不表示大小。";

export default {
  "exercise-1": {
    asset: "exercise-1-diagram.svg",
    viewBox: [0, 0, 480, 240],
    note,
    steps: [
      {
        title: "从右向左切开三段求轴力",
        start: 0,
        axis: "M362 78V138M232 82V134M101 78V138",
        forces: [[362, 108, 398, 108], [232, 108, 198, 108], [101, 108, 138, 108]],
        labels: [[362, 64, "N₁=+30 kN"], [232, 64, "N₂=−20 kN"], [101, 64, "N₃=+60 kN"]],
      },
      {
        title: "按面积比对三段正应力",
        start: 2,
        axis: "M58 84H145V132H58Z",
        reactions: [[58, 108, 18, 108]],
        labels: [[101, 48, "σ₃=200 MPa > 160 MPa"]],
      },
      {
        title: "带符号相加三段伸缩量",
        start: 4,
        arms: "M58 176H406M58 168v16M145 168v16M319 168v16M406 168v16",
        labels: [[101, 170, "+1.00"], [232, 170, "−1.00"], [362, 170, "+0.50 mm"]],
      },
    ],
  },
  "exercise-2": {
    asset: "exercise-2-diagram.svg",
    viewBox: [0, 0, 480, 286],
    note,
    steps: [
      {
        title: "隔离 C 点，沿两杆轴线画拉力",
        start: 0,
        axis: "M132 47L240 234L348 47",
        forces: [[240, 234, 240, 276]],
        reactions: [[240, 234, 196, 158], [240, 234, 284, 158]],
        labels: [[172, 148, "N_AC"], [308, 148, "N_BC"], [268, 266, "130 kN"]],
      },
      {
        title: "按各自圆截面校核强度",
        start: 2,
        arms: "M240 47V234",
        reactions: [[240, 234, 196, 158], [240, 234, 284, 158]],
        labels: [[154, 112, "106.2 MPa"], [326, 112, "59.7 MPa"]],
      },
    ],
  },
  "exercise-3": {
    asset: "exercise-3-diagram.svg",
    viewBox: [0, 0, 480, 246],
    note,
    steps: [
      {
        title: "隔离节点 B 作投影平衡",
        start: 0,
        axis: "M96 40L350 187H96",
        forces: [[350, 187, 350, 234]],
        reactions: [[350, 187, 274, 143], [350, 187, 424, 187]],
        labels: [[282, 126, "N_BC=2F"], [410, 172, "N_AB=√3F"]],
      },
      {
        title: "比较钢拉杆与木压杆上限",
        start: 2,
        arms: "M96 187H350",
        reactions: [[350, 187, 274, 143], [350, 187, 424, 187]],
        labels: [[212, 92, "钢限 48 kN"], [224, 212, "木限 40.41 kN (控制)"]],
      },
    ],
  },
  "exercise-4": {
    asset: "exercise-4-diagram.svg",
    viewBox: [0, 0, 480, 272],
    note,
    steps: [
      {
        title: "沿中间件两侧切开双剪面",
        start: 0,
        axis: "M101 86V170M167 86V170",
        forces: [[133, 217, 133, 254]],
        reactions: [[303, 129, 303, 76], [416, 129, 416, 76]],
        labels: [[134, 78, "双剪面"]],
      },
      {
        title: "单剪面按 F/2 求最小直径",
        start: 1,
        arms: "M34 119H233V146H34Z",
        reactions: [[303, 129, 303, 76], [416, 129, 416, 76]],
        labels: [[360, 48, "d_min = 39.89 mm"]],
      },
      {
        title: "取 d = 40 mm 代入回算",
        start: 2,
        axis: "M303 94H416V198H303Z",
        labels: [[360, 148, "τ = 79.58 MPa"]],
      },
    ],
  },
  "exercise-5": {
    asset: "exercise-5-diagram.svg",
    viewBox: [0, 0, 480, 228],
    note,
    steps: [
      {
        title: "定位两板搭接的单剪界面",
        start: 0,
        axis: "M190 130H293",
        forces: [[73, 116, 20, 116], [414, 145, 462, 145]],
        labels: [[240, 120, "单剪面"]],
      },
      {
        title: "按单圆截面计算切应力",
        start: 1,
        arms: "M230 104H250V156H230Z",
        labels: [[240, 62, "τ = 105.74 MPa < 140 MPa"]],
      },
      {
        title: "反算单剪面许用剪力",
        start: 2,
        axis: "M220 130H260",
        reactions: [[220, 130, 165, 130], [260, 130, 315, 130]],
        labels: [[240, 62, "许用 31.78 kN"]],
      },
    ],
  },
  "exercise-6": {
    asset: "exercise-6-diagram.svg",
    viewBox: [0, 0, 480, 280],
    note,
    steps: [
      {
        title: "对 B 取矩，标出 40 与 80 mm 力臂",
        start: 0,
        axis: "M99 124H323",
        arms: "M99 124V171M162 124H323",
        forces: [[99, 171, 44, 171], [94, 56, 158, 120]],
        labels: [[126, 154, "40"], [242, 114, "80 mm"]],
      },
      {
        title: "求 B 处铰销合力与双剪分配",
        start: 2,
        reactions: [[323, 124, 323, 66], [323, 124, 265, 124]],
        labels: [[284, 72, "R_B = 35.36 kN"]],
      },
      {
        title: "定位剖面双剪面并校核直径",
        start: 3,
        axis: "M367 101H451M367 138H451",
        arms: "M401 66H417V173H401Z",
        labels: [[409, 214, "d_min = 15.003 mm"]],
      },
    ],
  },
  "exercise-7": {
    asset: "exercise-7-diagram.svg",
    viewBox: [0, 0, 480, 212],
    note,
    steps: [
      {
        title: "截面扭矩恒为 1000 N·m，求外缘切应力",
        start: 0,
        axis: "M238 65V143",
        labels: [[238, 48, "T = 1000 N·m，τ_max = 40.74 MPa"]],
      },
      {
        title: "按 1 m 轴长计算扭转角",
        start: 2,
        arms: "M112 104H365",
        labels: [[238, 96, "|φ| = 1.139°/m"]],
      },
      {
        title: "用外缘剪应变回算切应力",
        start: 4,
        axis: "M365 65a14 39 0 1 1 0 78a14 39 0 1 1 0-78",
        labels: [[312, 48, "γ_max = 4.97×10⁻⁴"]],
      },
    ],
  },
  "exercise-8": {
    asset: "exercise-8-diagram.svg",
    viewBox: [0, 0, 480, 258],
    note,
    steps: [
      {
        title: "划分 AB 与 BC 两段并求扭矩",
        start: 0,
        axis: "M157 82V148M313 82V148",
        labels: [[157, 46, "T_AB=+2 kN·m"], [313, 46, "T_BC=−5 kN·m"]],
      },
      {
        title: "锁定 BC 危险段外圆周最大切应力",
        start: 2,
        axis: "M235 89H392V141H235Z",
        labels: [[313, 74, "τ_max = 25.46 MPa"]],
      },
      {
        title: "两段转角带符号相加",
        start: 4,
        arms: "M79 115H392",
        labels: [[157, 166, "+0.071°"], [313, 166, "−0.178° → 合 −0.107°"]],
      },
    ],
  },
  "exercise-11": {
    asset: "exercise-11-diagram.svg",
    viewBox: [0, 0, 480, 238],
    note,
    steps: [
      {
        title: "整梁平衡求 A、B 两支座反力",
        start: 0,
        forces: [[195, 56, 195, 103], [425, 56, 425, 103]],
        reactions: [[63, 148, 63, 109], [326, 152, 326, 109]],
        labels: [[96, 146, "R_A=100 N"], [290, 148, "R_B=450 N"]],
      },
      {
        title: "分三段写剪力与弯矩方程",
        start: 2,
        axis: "M129 88V122M260 88V122M375 88V122",
        labels: [[129, 78, "+100"], [260, 78, "−250"], [375, 78, "+200 N"]],
      },
      {
        title: "核对两个折点弯矩极值",
        start: 3,
        arms: "M63 105L195 142L326 64L425 105",
        labels: [[195, 158, "+40 N·m"], [326, 54, "−60 N·m"]],
      },
    ],
  },
  "exercise-12": {
    asset: "exercise-12-diagram.svg",
    viewBox: [0, 0, 480, 231],
    note,
    steps: [
      {
        title: "用力偶平衡求等大反向支座反力",
        start: 0,
        reactions: [[67, 152, 67, 115], [416, 115, 416, 160]],
        labels: [[94, 152, "+M₀/L"], [388, 158, "−M₀/L"]],
      },
      {
        title: "标出 C 点左右极限与弯矩跳量 −M₀",
        start: 2,
        axis: "M176 74V146",
        arms: "M67 111L176 78V148L416 111",
        labels: [[236, 76, "aM₀/L"], [236, 152, "−bM₀/L"]],
      },
    ],
  },
  "exercise-13": {
    asset: "exercise-13-diagram.svg",
    viewBox: [0, 0, 480, 218],
    note,
    steps: [
      {
        title: "对称均布载荷给两支座各 ql/2",
        start: 0,
        reactions: [[66, 154, 66, 115], [414, 154, 414, 115]],
        labels: [[96, 152, "ql/2"], [384, 152, "ql/2"]],
      },
      {
        title: "跨中剪力为零、弯矩达抛物线极值",
        start: 2,
        axis: "M240 54V156",
        arms: "M66 111Q240 166 414 111",
        labels: [[240, 156, "M_max = ql²/8"]],
      },
    ],
  },
  "exercise-14": {
    asset: "exercise-14-diagram.svg",
    viewBox: [0, 0, 480, 232],
    note,
    steps: [
      {
        title: "卡盘出口面取作固定端",
        start: 0,
        axis: "M155 78V156",
        arms: "M155 118H360",
        labels: [[155, 42, "固定端 x=0"]],
      },
      {
        title: "自由端受横力 F，按悬臂梁求端挠度",
        start: 2,
        forces: [[360, 183, 360, 137]],
        arms: "M155 118Q264 116 360 94",
        labels: [[310, 88, "|v(L)| = 0.102 mm"]],
      },
    ],
  },
  "exercise-15": {
    asset: "exercise-15-diagram.svg",
    viewBox: [0, 0, 480, 238],
    note,
    steps: [
      {
        title: "整梁取矩求反力（B 端向下需抗拔）",
        start: 0,
        forces: [[179, 53, 179, 103], [299, 106, 299, 53]],
        reactions: [[59, 148, 59, 111], [419, 111, 419, 154]],
        labels: [[88, 148, "+F/3"], [388, 152, "−F/3"]],
      },
      {
        title: "定位两处绝对值相等的最大弯矩截面",
        start: 2,
        axis: "M179 84V136M299 84V136",
        arms: "M59 107L179 144L299 70L419 107",
        labels: [[179, 160, "+2F/3"], [299, 44, "−2F/3"]],
      },
      {
        title: "按许用应力反求允许载荷",
        start: 3,
        arms: "M179 107H299",
        labels: [[239, 98, "F_allow = 44.16 kN"]],
      },
    ],
  },
} satisfies Record<string, Guide>;
