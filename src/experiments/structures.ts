// Bench examples. Lengths in mm except clearances and interference (μm).
// Forces in N, moments in N·m, stresses in N/mm². Limits are example inputs.
function positive(...dimensions:number[]) {
  if (!dimensions.every(n => Number.isFinite(n) && n > 0)) throw new RangeError("尺寸必须为正");
}

// W=600 N on rails 80 mm apart. The male part expands 10 μm/(m·K)
// faster than its 60 mm seat. A negative reaction needs a retaining face.
export function guideSupport(temp:number, moment:number, captured:boolean) {
  const clearance = (120-6*temp)/10;
  const low = 300-Math.abs(moment)*1000/80;
  const state = clearance<0 ? "热干涉" : low<0 ? (captured?"压板承载":"支承脱离")
    : low===0 ? "一侧卸载" : "双轨承载";
  return {clearance,low,high:600-low,state};
}

// Top view, a centred resisting load, symmetric diagonal side contacts.
// N L = P |e|. Friction moments about the centre cancel; their forces add.
// The vertical load and roll moment are a separate bearing-pressure check.
export function slide(e:number, mu:number, length:number, span:number) {
  positive(length,span);
  if (mu<0 || span<20) throw new RangeError("需非负摩擦系数且两支承均未脱离");
  const ratio = 2*mu*Math.abs(e)/length;
  const limit = mu===0 ? null : length/(2*mu);
  const normal = 300+6000/span;
  const pressure = normal/(10*length);
  const state = Math.abs(ratio-1)<1e-10 ? "卡死临界" : ratio>1 ? "楔紧自锁" : "可平顺移动";
  return {ratio,limit,normal,pressure,overload:pressure>1,state};
}

// One-way stroke from the left stop. A cage pocket occupies one 8 mm pitch.
// δ is the adjustment from the free setting (4 μm backlash). Illustrative
// parallel contacts F_i = 2 u^(3/2) N for elastic approach u in μm.
export function rolling(stroke:number, count:number, adjustment:number) {
  positive(count);
  if (!Number.isInteger(count) || count>13 || stroke<0 || adjustment<0) throw new RangeError("行程或装配参数越界");
  const length = count*8, available = 104-length, margin = available-stroke/2;
  const travel = Math.min(stroke/2,available);
  const u = Math.max(0,adjustment-4);
  return {length,margin,travel,actual:2*travel,play:Math.max(0,4-adjustment),
    stiffness:3*count*Math.sqrt(u),preload:2*count*u**1.5,
    state:margin<0?"行程受限":margin===0?"恰到槽端":"槽内滚动"};
}

// Clamped-guided blades. With ξ=z/L, w=x(3ξ²−2ξ³). To second order,
// shortening = 1/2 ∫ (dw/dz)² dz = 3 x²/(5L), with L=60 mm.
export function flexure(x:number) {
  return {drop:1000*3*x*x/(5*60)};
}

// Equal small-signal pocket stiffness, constrained pitch and fixed mean load.
// The film follows the arithmetic mean of sampled rail errors.
export function film(x:number, ports:number) {
  positive(ports);
  const errors = Array.from({length:ports},(_,i)=>6*Math.sin((x+i*4)*Math.PI/12));
  return {errors,shift:errors.reduce((a,b)=>a+b,0)/ports};
}

export function keyStrength(torque:number, d:number, b:number, h:number, length:number) {
  positive(d,b,h,length);
  const force = 2000*Math.abs(torque)/d;
  const pressure = force/(length*h/2), shear = force/(length*b);
  const state = pressure>100 ? (shear>60?"两项超限":"挤压超限") : shear>60?"剪切超限":"两项合格";
  return {force,pressure,shear,state};
}

// Solid shaft and open-ended hub of the same material, d=30, D=60,
// E=200 GPa, μ=.12. Diametral interference; uniform elastic contact.
export function pressFit(delta:number, length:number) {
  positive(length);
  const pressure = Math.max(0,delta)*200*(1-(30/60)**2)/(2*30);
  const torque = .12*pressure*Math.PI*30*length*15/1000;
  return {pressure,torque};
}

// An eccentric normal pull causes a moment about the overlap centre.
// Linear normal traction, rectangular area B l, section modulus B l²/6.
export function lapJoint(length:number, peel:boolean) {
  positive(length);
  const mean = 600/(20*length);
  const bending = peel ? 6*600*12/(20*length**2) : 0;
  return {mean,peak:mean+bending,far:mean-bending};
}

export const mounts = ["压圈","弹性压片","胶接","棱镜夹板"];
// Free radial allowance at R=30 mm (for a prism: distance from the datum
// to the opposite stop). Rigid contact at negative gap, compliant pads can
// take 18 μm. Mean axial seating pressure is NOT stress birefringence.
export function optical(load:number, temp:number, mode:number) {
  const gap = (1200+48*temp)/100;
  const compliant = mode===1 || mode===2;
  const reserve = gap+(compliant?18:0);
  const area = [40,30,60,24][mode];
  const pressure = load/area;
  const redundant = reserve<0;
  const risk = redundant || pressure>2;
  return {gap,reserve,area,pressure,redundant,risk};
}
