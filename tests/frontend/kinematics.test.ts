import { expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ChapterDesign } from "../../src/chapters";
import mechanisms from "../../src/chapters/mechanisms";
import linkages from "../../src/chapters/linkages";
import { crank, crankValue, extended, folded, inversion } from "../../src/chapters/linkages/trials";
import { classify, design, disassemble, distance, extremes, mobility, pose, rig } from "../../src/experiments/kinematics";

it("复合铰少数一副多算 2，滚子多算 1，平行冗余杆少算 1，误差可能抵消", () => {
  expect(Array.from({length:8}, (_,i) => mobility(i).raw.freedom)).toEqual([1,3,2,4,0,2,1,3]);
  for (let i = 0; i < 8; ++i) expect(mobility(i).corrected.freedom).toBe(1);
  expect(mobility(7).corrected).toEqual({n:6,low:8,high:1,freedom:1});
  expect(mobility(3).raw).toEqual({n:7,low:8,high:1,freedom:4});
});

it("拆出零自由度杆组后原动件仍有一个自由度", () => {
  expect(disassemble(true,0).next).toMatchObject({grade:"III",n:4,low:6,freedom:0});
  expect(disassemble(true,1).next).toMatchObject({grade:"II",n:2,low:3,freedom:0});
  expect(disassemble(false,0).grade).toBe("II");
  for (const step of [0,1,2]) expect(disassemble(true,step).remaining.freedom).toBe(1);
  expect(disassemble(true,2).remaining).toEqual({n:1,low:1,high:0,freedom:1});
});

it("同一组杆长换机架，最短杆分别邻接、固定、相对", () => {
  expect(classify(rig)).toMatchObject({type:"曲柄摇杆",margin:20});
  expect(classify({a:90,b:60,c:100,d:30}).type).toBe("双曲柄");
  expect(classify({a:100,b:30,c:90,d:60}).type).toBe("双摇杆");
  expect(classify({a:60,b:100,c:30,d:90}).type).toBe("曲柄摇杆");
  expect(classify({...rig,a:250}).type).toBe("无法构成四杆");
});

it("整周闭环不漂移，实物图版的 C 与正视几何一致", () => {
  const snapshot = pose(rig,60)!;
  expect(snapshot.C.x).toBeCloseTo(98.33227577,7);
  expect(snapshot.C.y).toBeCloseTo(59.97681799,7);
  for (let angle=0; angle<=360; angle+=3) {
    const {A,B,C,D,alpha,gamma} = pose(rig,angle)!;
    expect(distance(A,B)).toBeCloseTo(30,9);
    expect(distance(B,C)).toBeCloseTo(90,9);
    expect(distance(C,D)).toBeCloseTo(60,9);
    expect(alpha+gamma).toBeCloseTo(90,9);
    expect(gamma).toBeGreaterThanOrEqual(50.97719);
  }
  expect(pose(rig,360)!.rocker).toBeCloseTo(pose(rig,0)!.rocker,10);
});

it("越过共线临界时拒绝无解姿态，不为双摇杆给出整周速比", () => {
  const change = {...rig,a:50}, beyond = {...rig,a:51};
  expect(classify({...rig,a:49}).margin).toBe(1);
  expect(classify(change).type).toBe("共线临界");
  expect(pose(change,180)!.gamma).toBeCloseTo(0);
  expect(extremes(change)).toBeNull();
  expect(classify(beyond).type).toBe("双摇杆");
  expect(pose(beyond,180)).toBeNull();
  expect(pose(beyond,0)).not.toBeNull();
  expect(extremes(beyond)).toBeNull();
});

it("反向驱动的两死点由 AC = b ± a 校验，速比由输入角转过的两段弧长复核", () => {
  const limits = extremes(rig)!;
  const close = pose(rig,limits.folded)!, far = pose(rig,limits.extended)!;
  expect(close.aligned && far.aligned).toBe(true);
  expect(distance(close.A,close.C)).toBeCloseTo(60,9);
  expect(distance(far.A,far.C)).toBeCloseTo(120,9);
  expect(close.rocker-far.rocker).toBeCloseTo(limits.swing,9);
  const slow = limits.folded-limits.extended;
  expect(limits.ratio).toBeCloseTo(slow/(360-slow),9);
  expect(limits.theta).toBeCloseTo(3.630875,5);
  expect(limits.gammaMin).toBeCloseTo(Math.acos(17/27)*180/Math.PI,8);
});

it("设计极位点、选定铰心均在辅助圆上，反解覆盖全部滑杆组合", () => {
  for (let k=125; k<=160; k++) for (let swing=40; swing<=75; swing++) {
    const part = design(k/100,swing);
    for (const p of [part.near,part.far,part.A]) expect(distance(p,part.center)).toBeCloseTo(part.radius,8);
    expect(distance(part.A,part.near)).toBeCloseTo(part.bars.b-part.bars.a,8);
    expect(part.check!.ratio).toBeCloseTo(k/100,8);
    expect(part.check!.swing).toBeCloseTo(swing,8);
  }
  const example = design(1.4,60);
  expect(example.theta).toBeCloseTo(30,9);
  expect(example.radius).toBeCloseTo(60,9);
  expect(example.short).toBeCloseTo(45,9);
});

it("换架时保留实物杆号，只给能整转的连架杆标色", () => {
  const frames=[0,1,2,3].map(inversion);
  expect(frames.map(f=>f.type)).toEqual(["双曲柄","曲柄摇杆","双摇杆","曲柄摇杆"]);
  expect(frames.map(f=>f.cranks)).toEqual([[1,3],[0],[],[0]]);
});

it("极位按钮保留精确姿态，改变杆长跨过临界点后没有虚构的交点", () => {
  for (let a=20; a<50; a++) {
    for (const [setting,ac] of [[extended,90+a],[folded,90-a]]) {
      const {state,span}=crank(crankValue(a,setting));
      expect(state?.aligned).toBe(true);
      expect(distance(state!.A,state!.C)).toBeCloseTo(ac,8);
      expect(span).toBeCloseTo(distance(state!.B,state!.D),8);
    }
  }
  expect(crank(crankValue(50,180)).state?.gamma).toBe(0);
  expect(crank(crankValue(51,180))).toMatchObject({state:null,span:151,limits:null});
});

it("两章独立加载的分镜与实验可以在初值和预测工况下绘制", async () => {
  const chapters: ChapterDesign[] = [mechanisms,linkages];
  for (const chapter of chapters) {
    const {plan}=chapter;
    const {default:drawings}=await chapter.experiments();
    const {default:Projection}=await plan.projection();
    expect(Object.keys(drawings).sort()).toEqual(Object.keys(plan.regions).sort());
    expect(drawings[plan.lesson]).toBeDefined();
    for (let t=0; t<=plan.frames.length-1; t+=.25) {
      const svg=renderToStaticMarkup(createElement(Projection,{t}));
      expect(svg).not.toMatch(/NaN|Infinity|undefined/);
    }
    for (const {Drawing,initial,trial} of Object.values(drawings)) {
      for (const value of trial?[initial,trial.target]:[initial]) {
        const board=renderToStaticMarkup(createElement(Drawing,{value,set:()=>{}}));
        expect(board).toContain("<output>");
        expect(board).not.toMatch(/NaN|Infinity|undefined/);
        if (trial) {
          const calculation=renderToStaticMarkup(createElement("div",null,...trial.calculate(value)));
          expect(calculation).not.toMatch(/NaN|Infinity|undefined/);
        }
      }
    }
  }
});
