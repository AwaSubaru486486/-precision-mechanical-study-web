// All angles in degrees, lengths in mm. +x runs from A to D, +y points up.
export type Point = { x: number; y: number };
export type Bars = { a: number; b: number; c: number; d: number };
export const rig: Bars = { a: 30, b: 90, c: 60, d: 100 };
const rad = Math.PI / 180;
const acos = (x: number) => Math.acos(Math.max(-1, Math.min(x, 1))) / rad;
export const polar = (r: number, angle: number): Point =>
  ({ x: r * Math.cos(angle * rad), y: r * Math.sin(angle * rad) });
export const distance = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);

function count(n: number, low: number, high: number) {
  return { n, low, high, freedom: 3 * n - 2 * low - high };
}

// Base parallelogram, optional slider dyad at B, cam follower and redundant tie.
// The raw count deliberately treats B as just one joint and includes passive motion.
export function mobility(mask: number) {
  const slider = mask & 1, roller = (mask >> 1) & 1, tie = (mask >> 2) & 1;
  const raw = count(3 + 2*slider + 2*roller + tie, 4 + 2*slider + 2*roller + 2*tie, roller);
  const corrected = count(raw.n - roller - tie, raw.low + slider - roller - 2*tie, roller);
  return { raw, corrected };
}

// Remove terminal groups first. The two models differ by the entire outer triad.
export function disassemble(withTriad: boolean, removed: number) {
  const groups = [
    ...(withTriad ? [{ grade: "III", ...count(4, 6, 0) }] : []),
    { grade: "II", ...count(2, 3, 0) },
  ];
  const rest = groups.slice(removed);
  return {
    grade: groups[0].grade, groups, next: rest[0],
    remaining: count(rest.reduce((n, g) => n + g.n, 1), rest.reduce((l, g) => l + g.low, 1), 0),
  };
}

export function classify({a,b,c,d}: Bars) {
  const [s,p,q,l] = [a,b,c,d].sort((x,y) => x-y);
  const margin = (p+q) - (s+l);
  const type = s <= 0 || s+p+q <= l ? "无法构成四杆"
    : margin < 0 ? "双摇杆"
    : margin === 0 ? "共线临界"
    : s === d ? "双曲柄" : s === b ? "双摇杆" : "曲柄摇杆";
  return { type, shortest:s, longest:l, sum:s+l, other:p+q, margin };
}

function transmission({b,c}: Bars, diagonal: number) {
  // Use the acute angle between the two lines, including the right-angle case.
  return acos(Math.abs((b*b + c*c - diagonal*diagonal) / (2*b*c)));
}

// Intersection of the B- and D-centred circles. Pick C to the left of B→D.
// Do not extrapolate through an unassemblable position by clamping the cosine.
export function pose(bars: Bars, input: number) {
  const {a,b,c,d} = bars;
  const A = {x:0,y:0}, B = polar(a,input), D = {x:d,y:0};
  const span = distance(B,D);
  if (span < 1e-10 || span > b+c+1e-9 || span < Math.abs(b-c)-1e-9 ||
      Math.min(a,b,c,d) <= 0) return null;
  const x = (d-B.x)/span, y = -B.y/span;
  const along = (b*b - c*c + span*span)/(2*span);
  const height = Math.sqrt(Math.max(0,b*b-along*along));
  const C = {x:B.x + along*x - height*y, y:B.y + along*y + height*x};
  const gamma = transmission(bars,span);
  const aligned = Math.abs(B.x*C.y - B.y*C.x) < 1e-8*a*b;
  return { A, B, C, D, gamma, alpha:90-gamma, aligned,
    rocker:Math.atan2(C.y,C.x-d)/rad };
}

// Two limits on the open crank-rocker branch, with AB as the shortest link.
// Equality permits a change of assembly at collinearity, so K is not assigned there.
export function extremes(bars: Bars) {
  const {a,b,c,d} = bars;
  const {type,shortest} = classify(bars);
  if (type !== "曲柄摇杆" || shortest !== a) return null;
  function limit(ac: number) {
    const direction = acos((d*d + ac*ac - c*c)/(2*d*ac));
    const C = polar(ac,direction);
    return { C, direction, rocker:Math.atan2(C.y,C.x-d)/rad };
  }
  const long = limit(b+a), short = limit(b-a);
  const theta = Math.abs(short.direction-long.direction);
  return {
    extended: long.direction, folded: 180+short.direction,
    near: short.C, far: long.C, theta, ratio:(180+theta)/(180-theta),
    swing:short.rocker-long.rocker,
    gammaMin: Math.min(transmission(bars,d-a), transmission(bars,d+a)),
  };
}

// The endpoints C1 and C2 are symmetric about the vertical through D.
// Select one solution on the major arc by fixing AC1 = 3/4 of the chord.
// Local construction coordinates have D at the origin, AD need not be horizontal.
export function design(ratio: number, swing: number) {
  const theta = 180*(ratio-1)/(ratio+1);
  const c = 60;
  const {x:mid,y:half} = polar(c,swing/2);
  const near = {x:-half,y:mid}, far = {x:half,y:mid};
  const offset = half/Math.tan(theta*rad);
  const center = {x:0,y:mid-offset};
  const radius = Math.hypot(half,offset);
  const short = 1.5*half;
  const beta = theta + Math.asin(short/(2*radius))/rad;
  const v = polar(short,beta);
  const A = {x:near.x-v.x,y:near.y-v.y};
  const long = distance(A,far);
  const bars = {a:(long-short)/2, b:(long+short)/2, c, d:Math.hypot(A.x,A.y)};
  return {theta, near, far, center, radius, A, long, short, bars, check:extremes(bars)};
}
