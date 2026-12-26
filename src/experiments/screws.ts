// Angles in degrees, axial dimensions in mm, forces in N. The reversal
// experiment alone uses μm. All calculations precede display rounding.
const rad = Math.PI / 180;

function positive(...values: number[]) {
  if (!values.every(x => Number.isFinite(x) && x > 0)) throw new RangeError("尺寸与角度应为正数");
}

export function helix(pitch: number, starts: number, diameter: number, left = false) {
  positive(pitch, starts, diameter);
  if (!Number.isInteger(starts)) throw new RangeError("线数必须为整数");
  const lead = pitch * starts, circumference = Math.PI * diameter;
  // Positive rotation viewed from the +X end, nut fixed, screw free to translate.
  return { lead, circumference, lambda: Math.atan(lead / circumference) / rad, travel: left ? -lead : lead };
}

export function frictionAngle(f: number, beta: number) {
  if (!(Number.isFinite(f) && f >= 0 && beta >= 0 && beta < 90)) throw new RangeError("摩擦系数或牙型半角越界");
  return Math.atan(f / Math.cos(beta * rad)) / rad;
}

// Only thread friction. No collar, seal or support losses. For a locked
// thread there is no reverse power output, not a negative efficiency.
export function efficiency(lambda: number, rho: number) {
  if (!(lambda > 0 && rho >= 0 && lambda + rho < 90)) throw new RangeError("升角或摩擦角超出正行程模型");
  const tangent = Math.tan(lambda * rad);
  const factor = Math.tan((lambda + rho) * rad);
  // A degree → radian → degree round trip can put equality a few ulps below λ.
  const locked = lambda - rho <= 1e-12;
  return {
    factor, locked, forward: tangent / factor,
    reverse: locked ? 0 : Math.tan((lambda - rho) * rad) / tangent,
  };
}

export function slidingScrew(lambda: number, f: number, beta: number, force: number, height: number) {
  positive(height);
  if (!Number.isFinite(force) || force < 0) throw new RangeError("轴向载荷应非负");
  const rho = frictionAngle(f, beta), peak = 45 - rho / 2;
  const drive = efficiency(lambda, rho);
  const diameter = 20;
  const torque = force * diameter * drive.factor / 2000;
  // Uniform pressure on the projected working flanks. h = P/2, z = H/P.
  const area = Math.PI * diameter * height / 2;
  const pressure = force / area;
  return { ...drive, rho, peak, best: efficiency(peak, rho).forward, torque, area, pressure, overload: pressure > 8 };
}

// Both segments are single-start. The first runs in the fixed nut, the
// second carries the anti-rotation slide. The ratio compares to lead 1.
export function differential(first: number, second: number, opposite: boolean, turns: number) {
  positive(first, second);
  if (!Number.isFinite(turns)) throw new RangeError("转数必须有限");
  const step = opposite ? first + second : first - second;
  const travel = step * turns;
  return {
    step, travel: travel || 0, spindle: first * turns, relative: (opposite ? second : -second) * turns,
    ratio: step === 0 ? null : first / Math.abs(step),
  };
}

// Equal illustrative nuts, 12 μm initial total clearance. After closure
// each nut takes half the interference. A small displacement x loads one
// and unloads the other: F(x) = 24 [(u+x)^1.5 − (u−x)^1.5].
export function doubleNut(adjust: number, reversal: number) {
  if (![adjust, reversal].every(v => Number.isFinite(v) && v >= 0)) throw new RangeError("调入量与换向行程应非负");
  const play = Math.max(0, 12 - adjust), u = Math.max(0, adjust - 12) / 2;
  return {
    play, u, preload: 24 * u ** 1.5, stiffness: 72 * Math.sqrt(u),
    lost: Math.min(reversal, play), travel: Math.max(0, reversal - play),
    state: play ? "尚有空回" : u ? "双向预紧" : "刚好消隙",
  };
}

export function compareScrews(lambda: number) {
  return {
    sliding: efficiency(lambda, frictionAngle(.12, 15)),
    ball: efficiency(lambda, frictionAngle(.004, 0)),
  };
}
