// Lengths in mm, forces in N. Angles at the controls are degrees.
// Derivatives ds/dφ and d²s/dφ² use radians. The demonstration runs at 1 rad/s.
import type { Point } from "./kinematics";

const rad = Math.PI / 180;
export const lift = 20;
export const phases = ["推程", "远休止", "回程", "近休止"];
export const laws = ["等速", "等加速等减速", "简谐", "摆线"];

// Choose the right-hand limit at each break. Plot the left-hand limit separately
// to distinguish a velocity jump (impulse) from a finite acceleration jump.
export function motion(angle: number, law = 2, left = false, rise = 120) {
  const t = left && angle === 0 ? 360 : !left && angle === 360 ? 0 : angle;
  const before = (end: number) => t < end || (left && t === end);
  const phase = before(rise) ? 0 : before(180) ? 1 : before(300) ? 2 : 3;
  if (phase % 2) return { phase, s: phase === 1 ? lift : 0, v: 0, a: 0 };
  const sweep = phase === 0 ? rise : 120;
  const u = (t - (phase === 0 ? 0 : 180)) / sweep;
  const b = sweep * rad, h = phase === 0 ? lift : -lift;
  const pi = Math.PI;
  let s = u, v = 1, a = 0;
  if (law === 1) {
    const first = u < .5 || (left && u === .5);
    s = first ? 2*u*u : 1-2*(1-u)**2;
    v = 4*Math.min(u, 1-u);
    a = first ? 4 : -4;
  } else if (law === 2) {
    s = (1-Math.cos(pi*u))/2;
    v = pi*Math.sin(pi*u)/2;
    a = pi*pi*Math.cos(pi*u)/2;
  } else if (law === 3) {
    s = u-Math.sin(2*pi*u)/(2*pi);
    v = 1-Math.cos(2*pi*u);
    a = 2*pi*Math.sin(2*pi*u);
  }
  return {phase, s: (phase === 0 ? 0 : lift) + h*s, v: h*v/b, a: h*a/(b*b)};
}

export type Cam = {base: number; offset: number; roller: number; sweep?: 60 | 120};
export const camRig: Cam = {base:36, offset:6, roller:8};

export function rotate({x,y}: Point, angle: number) {
  const c = Math.cos(angle*rad), s = Math.sin(angle*rad);
  return {x: x*c-y*s, y: x*s+y*c};
}

// CCW input, guide on the right for e > 0. In the cam frame the
// pitch point is R(-φ)(e,u), its tangent R(-φ)(u,v-e).
export function profile({base,offset:e,roller,sweep}: Cam, angle: number, left = false) {
  if (base <= Math.abs(e) || roller < 0) throw new RangeError("要求 r₀ > |e| 且 rT ≥ 0");
  const {s,v,a,phase} = motion(angle,2,left,sweep);
  const start = Math.sqrt(base*base-e*e), u = start+s;
  const length = Math.hypot(u,v-e);
  const pitch = rotate({x:e,y:u}, -angle);
  const normal = rotate({x:(e-v)/length,y:u/length}, -angle);
  const offsetPoint = (r:number) => ({x:pitch.x+r*normal.x, y:pitch.y+r*normal.y});
  // Positive curvature on convex arcs, using the clockwise orientation.
  const curvature = (u*(u-a)+(v-e)*(2*v-e))/length**3;
  const alpha = Math.atan2(Math.abs(v-e),u)/rad;
  return {pitch, normal, inner:offsetPoint(-roller), outer:offsetPoint(roller),
    start, u, s, phase, alpha, curvature, angle};
}

// Search each smooth interval including BOTH limits at the dwell joints.
// Refine each local maximum to avoid deciding a cusp from rounded samples.
export function camLimits(cam: Cam) {
  type Sample = ReturnType<typeof profile>;
  function peak(key: "alpha" | "curvature", start: number, end: number) {
    const at = (t: number) => profile(cam,t,t === end);
    let best = at(start), previous = best;
    const take = (p: Sample) => { if (p[key] > best[key]) best = p; };
    let current = at(start+1);
    for (let i=start+1; i<end; i++) {
      const next = at(i+1);
      if ((current[key] >= previous[key] && current[key] > next[key]) || i===start+1 || i===end-1) {
        let lo = i-1, hi = i+1;
        for (let j=0; j<40; j++) {
          const step = (hi-lo)/3;
          if (at(lo+step)[key] < at(hi-step)[key]) lo += step;
          else hi -= step;
        }
        take(at((lo+hi)/2));
      }
      take(current);
      previous = current;
      current = next;
    }
    take(current);
    return best;
  }
  const sweep = cam.sweep ?? 120;
  const rise = peak("alpha",0,sweep), fall = peak("alpha",180,300);
  const pressure = rise.alpha > fall.alpha ? rise : fall;
  const tight = [peak("curvature",0,sweep), peak("curvature",180,300), profile(cam,300), profile(cam,sweep)]
    .reduce((a,b)=>a.curvature > b.curvature ? a : b);
  const rho = 1/tight.curvature, margin = rho-cam.roller;
  return {rise,fall,pressure,tight,rho,margin,
    edge:Math.abs(margin)<1e-8 ? "变尖临界" : margin<0 ? "轮廓失真" : "轮廓光滑"};
}

// External tangents of an open drive. Top contact normal is (-sin β, cos β).
export const beltRig = {r1:48,r2:78,center:245};
export function openBelt(r1:number, r2:number, center:number) {
  if (Math.min(r1,r2)<=0 || center<=r1+r2) throw new RangeError("带轮必须分离");
  const beta = Math.asin((r2-r1)/center);
  const wrap = Math.PI-2*beta, span = center*Math.cos(beta);
  return {r1,r2,center,beta,alpha:wrap/rad,span,length:2*span+r1*wrap+r2*(2*Math.PI-wrap)};
}

export type Load = {demand:number; preload:number; friction:number; wrap:number; speed:number};
export function traction({demand,preload,friction,wrap,speed}: Load) {
  const ratio = Math.exp(friction*wrap*rad);
  const limit = 2*preload*(ratio-1)/(ratio+1);
  // Beyond incipient slip the static model only supplies an upper bound.
  const transmitted = Math.min(demand,limit);
  const tight = preload+transmitted/2, slack = preload-transmitted/2;
  const state = Math.abs(demand-limit)<1e-8 ? "打滑临界"
    : demand>limit ? "整体打滑" : demand===0 ? "空载" : "弹性滑动";
  const {r1,r2} = beltRig;
  const center = (r2-r1)/Math.cos(wrap*rad/2);
  // Flat belt 20 × 2 mm, density 1200 kg/m³, bending modulus 100 MPa.
  const centrifugal = 1200*speed*speed/1e6;
  const bending = [100/r1,100/r2];
  const high = tight/40, low = slack/40;
  return {ratio,limit,transmitted,tight,slack,state,drive:openBelt(r1,r2,center),
    centrifugal,bending,high,low,maximum:high+bending[0]+centrifugal};
}

export type Timing = {z1:number; z2:number; pitch:number; center:number};
export function timing({z1,z2,pitch,center}:Timing) {
  const d1 = pitch*z1/Math.PI, d2 = pitch*z2/Math.PI;
  const drive = openBelt(d1/2,d2/2,center);
  const engaged = Math.floor(z1*drive.alpha/360+1e-10);
  return {drive,d1,d2,ratio:z2/z1,engaged,teeth:drive.length/pitch};
}

export const wedge = (friction:number, angle:number) => friction/Math.sin(angle*rad/2);

// Fixed ends, no slip. Positive travel winds onto the input pulley.
export function beltTravel(input:number, radius:number) {
  const length=12*input*rad;
  const output=length/radius/rad;
  return {input,radius,length,output,leftWrap:70+input,rightWrap:110-output};
}
