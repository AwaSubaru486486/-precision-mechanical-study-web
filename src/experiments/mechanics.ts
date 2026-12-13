// Simply supported beam, vertical point load only, neglect self-weight.
// Callers validate 0 ≤ x ≤ L and L > 0. Round only for display.
export const exampleBeam = { spanMeters: 6, loadNewtons: 120, loadPositionMeters: 2 };

export function beamReactions(
  { spanMeters, loadNewtons }: { spanMeters: number; loadNewtons: number },
  positionMeters: number,
) {
  const fraction = positionMeters / spanMeters;
  const right = loadNewtons * fraction;
  return { fraction, right, left: loadNewtons - right };
}

// Angle measured counterclockwise from the positive x axis.
export function direction(degrees: number) {
  const radians = degrees * Math.PI / 180;
  const clean = (n: number) => Math.abs(n) < 1e-12 ? 0 : n;
  return { x: clean(Math.cos(radians)), y: clean(Math.sin(radians)) };
}

// The incline experiment uses a 100 N block and a static coefficient of 0.30.
export function inclineForces(degrees: number) {
  const { x, y } = direction(degrees);
  const demand = 100 * y;
  const limit = 30 * x;
  return { demand, limit, safe: demand <= limit };
}

// Principle pins a single number. Pack the detent indices in mixed radix so
// replay, swap and prediction restore every dial (including a negative range).
export function instrument(...axes: [min: number, max: number, step: number][]) {
  const sizes = axes.map(([lo, hi, step]) => (hi-lo)/step+1);
  function encode(...values: number[]) {
    return axes.reduce((code, [lo,,step], i) => code*sizes[i]+(values[i]-lo)/step, 0);
  }
  function decode(code: number) {
    const values = [];
    for (let i=axes.length-1; i>=0; i--) {
      values[i] = axes[i][0] + (code%sizes[i])*axes[i][2];
      code = Math.floor(code/sizes[i]);
    }
    return values;
  }
  return { axes, encode, decode };
}

// On the benches, lengths are mm, forces N and stresses MPa = N/mm².
// E and G are demonstration values. Moment inputs marked Nm are converted once.
const E = 200_000, G = 80_000;
export const bendingRig = { length:300, width:12, height:20 };

export function cantilever(force: number, arm: number) {
  const {length, width, height} = bendingRig;
  const inertia = width*height**3/12, modulus = 2*inertia/height;
  // Positive deflection is down. Beyond the point load curvature vanishes,
  // so continue along the tangent, not horizontally.
  const moment = (x: number) => -force*Math.max(0, arm-x)/1000 || 0;
  const deflection = (x: number) => {
    const near = Math.min(x, arm), far = Math.max(x, arm);
    return force*near**2*(3*far-near)/(6*E*inertia);
  };
  return { inertia, modulus, moment, deflection, tip:deflection(length),
    maxStress:force*arm/modulus, rootNm:moment(0) };
}

export function sectionCheck(force: number, safety: number) {
  // One 100 mm² section cut in a uniformly loaded tie, yield limit 300 MPa.
  const stress = force/100, allowable = 300/safety;
  return { stress, allowable, safe:Math.abs(stress)<=allowable };
}

export function axialRod(force: number, diameter: number) {
  const area = Math.PI*diameter**2/4;
  const stress = force/area;
  return { area, stress, extension:stress*200/E, safe:Math.abs(stress)<=160 };
}

export function doubleShear(force: number, diameter: number, thickness: number) {
  // The middle tongue carries F. The two 6 mm cheeks each carry F/2.
  const shearArea = Math.PI*diameter**2/2;
  const shear = force/shearArea, tongue = force/(diameter*thickness);
  const cheek = force/(2*diameter*6), bearing = Math.max(tongue, cheek);
  const shearLimit = 80*shearArea, bearingLimit = 160*diameter*Math.min(thickness,12);
  return { shearArea, shear, tongue, cheek, bearing, shearLimit, bearingLimit,
    safe:force<=Math.min(shearLimit,bearingLimit) };
}

export function roundShaft(torqueNm: number, diameter: number) {
  const polar = Math.PI*diameter**4/32, modulus = 2*polar/diameter;
  const tau = torqueNm*1000/modulus;
  const radians = torqueNm*1000*200/(G*polar);
  return { polar, modulus, tau, radians, degrees:radians*180/Math.PI,
    stressAt:(radius:number) => torqueNm*1000*radius/polar };
}

export function combinedShaft(momentNm: number, torqueNm: number, diameter: number) {
  // Uniform bending moment and torque on a solid circular bar, outer fibre.
  const { modulus, tau, degrees } = roundShaft(torqueNm,diameter);
  const normal = momentNm*2000/modulus;
  const third = Math.hypot(normal,2*tau), fourth = Math.hypot(normal,Math.sqrt(3)*tau);
  return { normal, tau, degrees, third, fourth, margin3:160-third, margin4:160-fourth,
    twistOK:Math.abs(degrees)<=1 };
}

// 50 mm gauge length, same E as the elastic part of tensileTest.
export function elasticGauge(force: number, area: number) {
  const stress = force/area, strain = stress/E;
  return {stress, strain, extension:50*strain};
}

// Synthetic tensile test. The dial expands the very short elastic segment.
// Engineering strain is a fraction, not a percentage. Last point: just before rupture.
export function tensileTest(step: number) {
  const yieldStress = 250, ultimate = 420, elongation = .20;
  const yieldStrain = yieldStress/E;
  const neck = Math.max(0,(step-80)/20);
  const hardening = Math.max(0,Math.min(1,(step-35)/45));
  const strain = step<=20 ? step/20*yieldStrain
    : step<=35 ? yieldStrain+(step-20)/15*(.02-yieldStrain)
    : .02+hardening*.13+neck*(elongation+320/E-.15);
  const stress = step<=20 ? E*strain
    : yieldStress+(ultimate-yieldStress)*(2*hardening-hardening**2)-100*neck**2;
  const stage = step<20 ? "弹性" : step<=35 ? "屈服" : step<=80 ? "强化" : "颈缩";
  return { stage, stress, strain, neck, yieldStress, ultimate, elongation, E,
    residual:step<=20 ? 0 : strain-stress/E };
}

// Five hypothetical specimens, not grade specifications. Density in g/cm³,
// E in GPa, tensile strength in MPa, expansion in µm/(m·K).
export const coupons = [
  { name:"碳钢", density:7.8, modulus:200, strength:420, alpha:12, damping:"低" },
  { name:"合金钢", density:7.8, modulus:200, strength:780, alpha:12, damping:"低" },
  { name:"灰铸铁", density:7.2, modulus:110, strength:180, alpha:11, damping:"高" },
  { name:"铝合金", density:2.7, modulus:70, strength:324, alpha:23, damping:"低" },
  { name:"尼龙", density:1.15, modulus:3, strength:69, alpha:80, damping:"高" },
];

export function couponReading(index: number) {
  const sample = coupons[index];
  return {...sample, specific:sample.strength/sample.density}; // kJ/kg
}

export function gaugeReading(index: number, deltaT: number, force: number) {
  const {modulus, alpha} = coupons[index];
  // Uniform unconstrained heating of a 100 mm long, 25 mm² gauge stem.
  const thermal = alpha*deltaT/10, elastic = force*100/(modulus*25); // µm
  return { thermal, elastic, thermalOK:Math.abs(thermal)<=15, stiffnessOK:elastic<=4 };
}

// End states on a teaching chart for initially pearlitic eutectoid steel.
// Discrete paths only: no continuous CCT prediction or steel-specific heat recipe.
export const coolingPaths = ["炉冷","空冷","急冷","急冷后回火"];
export function heatCycle(temperature: number, path: number) {
  const transformed = temperature>=780; // the only settings are 680, 780 and 880 °C
  const state = transformed ? path : 0;
  return { transformed, state, structure:["珠光体","细珠光体","马氏体","回火马氏体"][state],
    hardness:[22,32,62,46][state], toughness:["中","中","低","较高"][state] };
}

// The outward build is a specified part of the film in these examples.
// Each row has its own thickness interval in µm, indexed by a 0–10 dial.
export const finishes = [
  { name:"电镀镍", substrate:"钢", base:5, increment:2, ratio:1, purpose:"防护与装饰" },
  { name:"硬质阳极氧化", substrate:"铝", base:20, increment:3, ratio:.5, purpose:"耐磨，封孔可改善耐蚀性" },
  { name:"发蓝", substrate:"钢", base:.5, increment:.1, ratio:.5, purpose:"减弱反光，配合涂油防锈" },
  { name:"化学镀镍", substrate:"钢", base:10, increment:2, ratio:1, purpose:"复杂外形均匀覆盖" },
];
export function finishReading(index: number, step: number) {
  const finish = finishes[index];
  const thickness = finish.base+step*finish.increment;
  const outward = thickness*finish.ratio;
  return { ...finish, thickness, outward, increase:2*outward, clearance:30-2*outward };
}
