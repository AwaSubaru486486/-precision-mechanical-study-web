// This visual layer references the same worked examples as the lessons.
// Chapters without a storyboard retain their normal directory and reader.
export const plans = {
  introduction: {
    model: "stage" as const, name:"丝杠滑台", glyph:"Δ", subtitle:"从转动到位移", lesson:"requirements",
    frames: [
      ["观察整机","手轮转了一圈，工作台会往哪里走？先认出手轮、导向杆和上方的滑台。"],
      ["找出输入","转到正面，右侧的手轮与丝杠相连。手轮转动，丝杠跟着转。"],
      ["分清动静","只看移动的部分。螺母与工作台相连，导向结构限制它随丝杠旋转。"],
      ["沿轴线进给","理想情况下，丝杠每转一圈，工作台移动一个导程。图中箭头表示进给方向。"],
      ["对照指令","要求移动 10.000 mm，实测 9.992 mm。用实测值减去指令值，留意误差的正负号。"],
      ["核对误差","少走 0.008 mm，也就是 8 μm。再改变进给方向和载荷，才能继续判断偏差来自哪里。"],
    ],
  },
  statics: {
    model:"beam" as const, name:"简支梁", glyph:"Σ", subtitle:"从装配到平衡", lesson:"equilibrium",
    frames: [
      ["观察整机","一根梁，两种支座。先找出铰销和滚子。把载荷放在靠左的位置，哪端分担得更多？"],
      ["认出支座","左侧 A 是固定铰支座，限制两个方向的平动。右侧 B 可以水平滚动，只限制竖向平动。"],
      ["单独取梁","略去梁的自重。120 N 的力竖直向下，离 A 点 2 m。两支座中心相距 6 m。"],
      ["用反力替换","A 点可有水平和竖直反力，B 点只有竖直反力。本例没有水平外载，所以 Aₓ 为零。"],
      ["对 A 取矩","A 点的两个反力都经过矩心。取逆时针为正，只需让 B 点的力矩与载荷的力矩抵消。"],
      ["检查平衡","先求出 B 点反力，再用竖直方向平衡求 A 点反力。两端的反力相加，正好托住 120 N。"],
    ],
  },
};
export type Plan = typeof plans[keyof typeof plans];
export function planFor(id: string): Plan | undefined {
  return Object.hasOwn(plans,id) ? plans[id as keyof typeof plans] : undefined;
}
