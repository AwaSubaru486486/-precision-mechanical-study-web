import { expect, it } from "vitest";
import {
  axialRod, beamReactions, cantilever, combinedShaft, couponReading, direction, doubleShear,
  elasticGauge, finishReading, gaugeReading, heatCycle, inclineForces, instrument, roundShaft, sectionCheck, tensileTest,
} from "../../src/experiments/mechanics";

it.each([
  [0, 120, 0], [2, 80, 40], [3, 60, 60], [5, 20, 100], [6, 0, 120],
])("6 m 简支梁，120 N 载荷距 A 点 %d m", (x, left, right) => {
  expect(beamReactions({spanMeters:6, loadNewtons:120}, x)).toMatchObject({ left, right });
});

it("非教材参数也满足力平衡与对 A 点的力矩平衡，计算中间值不取整", () => {
  const { left, right } = beamReactions({spanMeters: 4.5, loadNewtons: 15}, 1.3);
  expect(left + right).toBeCloseTo(15, 10);
  expect(right * 4.5).toBeCloseTo(19.5, 10);
});

it("静摩擦临界值两侧用未取整数据判断，方向余弦保留符号", () => {
  expect(inclineForces(16.6).safe).toBe(true);
  const above = inclineForces(16.6993);
  expect(above.safe).toBe(false);
  expect(above.demand.toFixed(2)).toEqual(above.limit.toFixed(2));
  expect(direction(90)).toEqual({x:0,y:1});
  expect(direction(120).x).toBeCloseTo(-0.5);
});

it("三只表的每个组合均能无损定格，负刻度与零值互不混淆", () => {
  const bench = instrument([-10, 10, 5], [8, 24, 2], [0, 2, 1]);
  const codes = new Set<number>();
  for (let i=-10; i<=10; i+=5) for (let j=8; j<=24; j+=2) for (let k=0; k<=2; k++) {
    const code = bench.encode(i,j,k);
    expect(bench.decode(code)).toEqual([i,j,k]);
    codes.add(code);
  }
  expect(codes.size).toBe(135);
});

it("两标距环相距 50 mm，换粗一倍面积的试样，伸长量减半", () => {
  expect(elasticGauge(10000,50)).toEqual({stress:200, strain:.001, extension:.05});
  expect(elasticGauge(10000,100).extension).toBe(.025);
});

it("标距段拉伸，弹性卸载无残余，屈服平台后强化，峰值后工程应力下降", () => {
  expect(tensileTest(0)).toMatchObject({ stress:0, strain:0 });
  expect(tensileTest(10)).toMatchObject({ stress:125, strain:.000625, residual:0 });
  expect(tensileTest(20)).toMatchObject({ stage:"屈服", stress:250, strain:.00125 });
  expect(tensileTest(35)).toMatchObject({ stress:250, strain:.02 });
  expect(tensileTest(80)).toMatchObject({ stress:420, stage:"强化" });
  expect(tensileTest(81).stress).toBeLessThan(420);
  expect(tensileTest(100)).toMatchObject({ stress:320, stage:"颈缩" });
  expect(tensileTest(100).residual).toBeCloseTo(.20,12);
});

it("同形拉杆比强度与刚度区分，探杆降温与受拉方向相反", () => {
  expect(couponReading(3).specific).toBeCloseTo(120);
  expect(couponReading(1).specific).toBeCloseTo(100);
  expect(gaugeReading(0,-10,100)).toMatchObject({ thermal:-12, elastic:2, thermalOK:true, stiffnessOK:true });
  expect(gaugeReading(3,10,100)).toMatchObject({ thermal:23, thermalOK:false, stiffnessOK:false });
  expect(gaugeReading(0,0,200)).toMatchObject({ thermal:0, elastic:4, stiffnessOK:true });
});

it("未奥氏体化不能直接淬成马氏体，淬后回火的示例硬度降低", () => {
  expect(heatCycle(680,2)).toMatchObject({transformed:false, structure:"珠光体"});
  expect(heatCycle(780,2)).toMatchObject({transformed:true, structure:"马氏体", hardness:62});
  expect(heatCycle(780,3)).toMatchObject({structure:"回火马氏体", hardness:46});
  expect(heatCycle(880,1).structure).toBe("细珠光体");
});

it("双面增量按外长部分算，直径间隙可过零", () => {
  expect(finishReading(0,5)).toMatchObject({thickness:15, increase:30, clearance:0});
  expect(finishReading(0,6).clearance).toBe(-4);
  expect(finishReading(1,0)).toMatchObject({thickness:20, increase:20, clearance:10});
  expect(finishReading(2,5).increase).toBe(1);
  expect(finishReading(3,10).increase).toBe(60);
});

it("提高安全系数只降低许用值，等号合格，超过一点即不满足", () => {
  expect(sectionCheck(15000,2)).toEqual({stress:150, allowable:150, safe:true});
  expect(sectionCheck(15000.1,2).safe).toBe(false);
  expect(sectionCheck(15000,3)).toEqual({stress:150, allowable:100, safe:false});
});

it("圆杆拉压等大反向，直径翻倍应力和变形均为四分之一", () => {
  const a = axialRod(10000,10), b = axialRod(-10000,20);
  expect(a.area).toBeCloseTo(78.539816);
  expect(a.stress).toBeCloseTo(127.323954);
  expect(a.extension).toBeCloseTo(.127324,6);
  expect(b.extension).toBeCloseTo(-.031831,6);
  expect(axialRod(0,10).extension).toBe(0);
  expect(axialRod(-13000,10).safe).toBe(false);
});

it("双剪销的剪面为两处，薄中板与厚中板的挤压控制位置不同", () => {
  const thin = doubleShear(8000,10,4), thick = doubleShear(8000,10,16);
  expect(thin.shear).toBeCloseTo(50.92958);
  expect(thin).toMatchObject({tongue:200,bearing:200,bearingLimit:6400,safe:false});
  expect(thick.tongue).toBe(50);
  expect(thick.bearing).toBeCloseTo(66.66667);
  expect(thick.shearLimit).toBeCloseTo(12566.3706);
  expect(thick.safe).toBe(true);
});

it("纯扭转的轴心无切应力，半径减半则切应力减半，直径倍增时转角降至 1/16", () => {
  const shaft = roundShaft(100,20);
  expect(shaft.stressAt(0)).toBe(0);
  expect(shaft.stressAt(5)).toBeCloseTo(31.83099);
  expect(shaft.tau).toBeCloseTo(63.66198);
  expect(shaft.degrees).toBeCloseTo(.911891,5);
  expect(roundShaft(-100,40).degrees).toBeCloseTo(-.056993,5);
});

it("悬臂梁端载与根部载荷的两个极限，负弯矩上缘受拉", () => {
  const tip = cantilever(120,300);
  expect(tip).toMatchObject({inertia:8000,modulus:800,rootNm:-36,maxStress:45,tip:.675});
  expect(tip.moment(300)).toBe(0);
  expect(tip.deflection(0)).toBe(0);
  expect(cantilever(120,0)).toMatchObject({tip:0,maxStress:0,rootNm:0});
  expect(cantilever(0,300).tip).toBe(0);
});

it("跨中加力后半段无弯矩，位移按加载点切线延伸", () => {
  const beam = cantilever(120,150);
  expect(beam.rootNm).toBe(-18);
  expect(beam.moment(75)).toBe(-9);
  expect(beam.moment(160)).toBe(0);
  expect(beam.deflection(150)).toBe(.084375);
  expect(beam.tip).toBe(.2109375);
  expect(beam.deflection(225)).toBeCloseTo(.14765625,10);
});

it("纯弯两理论相同，弯扭组合可能得出不同的强度判定，转角另验", () => {
  expect(combinedShaft(100,0,20).third).toBeCloseTo(127.32395);
  expect(combinedShaft(100,0,20).fourth).toBeCloseTo(127.32395);
  const both = combinedShaft(100,80,20);
  expect(both.margin3).toBeLessThan(0);
  expect(both.margin4).toBeGreaterThan(0);
  expect(combinedShaft(100,100,20).fourth).toBeCloseTo(168.43376);
  // 160.012 MPa would look acceptable if rounded before testing the limit.
  expect(combinedShaft(95,95,20).margin4).toBeCloseTo(-.01207175,7);
  expect(combinedShaft(0,120,20)).toMatchObject({twistOK:false});
  expect(combinedShaft(0,120,20).margin3).toBeGreaterThan(0);
});
