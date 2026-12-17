import { describe, expect, it } from "vitest";
import {
  film, flexure, guideSupport, keyStrength, lapJoint, optical, pressFit, rolling, slide,
} from "../../src/experiments/structures";

describe("直线运动导轨", () => {
  it("600 N、80 mm 跨距只能靠重力抵抗 24 N·m", () => {
    expect(guideSupport(20,24,false)).toMatchObject({low:0,high:600,clearance:0});
    expect(guideSupport(21,0,true).state).toBe("热干涉");
    expect(guideSupport(0,32,false).state).toBe("支承脱离");
    expect(guideSupport(0,-32,true)).toMatchObject({low:-100,high:700,state:"压板承载"});
  });
  it("推力 100 N、偏心 120 mm 时每个对角接触点需 200 N，摩擦上限之和恰为推力", () => {
    expect(slide(119,.25,60,60).state).toBe("可平顺移动");
    expect(slide(120,.25,60,60)).toMatchObject({ratio:1,limit:120,state:"卡死临界"});
    expect(slide(-121,.25,60,60).state).toBe("楔紧自锁");
    expect(slide(120,0,60,60)).toMatchObject({ratio:0,limit:null});
  });
  it("加宽支承降低重载侧面压，偏推判据不变", () => {
    expect(slide(0,.3,40,60)).toMatchObject({normal:400,pressure:1,overload:false});
    expect(slide(0,.3,40,40)).toMatchObject({ratio:0,overload:true});
    expect(slide(0,.3,40,100).pressure).toBeCloseTo(.9);
    expect(()=>slide(0,.3,0,80)).toThrow();
  });
  it("保持架行程恰够，超过后不能继续纯滚动", () => {
    expect(rolling(0,8,0)).toMatchObject({travel:0,margin:40,play:4,stiffness:0});
    expect(rolling(80,8,4)).toMatchObject({travel:40,margin:0,play:0,preload:0});
    expect(rolling(82,8,8)).toMatchObject({travel:40,actual:80,margin:-1,stiffness:48,preload:128});
    expect(rolling(82,7,8)).toMatchObject({actual:82,travel:41,margin:7});
    expect(()=>rolling(0,14,0)).toThrow();
  });
  it("簧片左右行程的二阶缩短量相同，位移加倍误差为四倍", () => {
    expect(flexure(0).drop).toBe(0);
    expect(flexure(1).drop).toBe(10);
    expect(flexure(-2).drop).toBe(40);
  });
  it("跨整周期的六个等刚度油腔抵消一阶正弦误差", () => {
    expect(film(6,1).shift).toBeCloseTo(6);
    for (const x of [0,3,6,11,18,24]) expect(film(x,6).shift).toBeCloseTo(0,10);
    expect(film(18,1).shift).toBeCloseTo(-6);
  });
});

describe("零件的联接", () => {
  it("120 N·m 在 20 mm 半径上产生 6 kN，工作面 60 mm²、剪切面 150 mm²", () => {
    expect(keyStrength(120,40,10,8,15)).toEqual({force:6000,pressure:100,shear:40,state:"两项合格"});
    expect(keyStrength(-121,40,10,8,15).state).toBe("挤压超限");
    expect(keyStrength(120,40,6,10,15).state).toBe("剪切超限");
    expect(keyStrength(240,40,10,8,15).state).toBe("两项超限");
    expect(keyStrength(0,40,10,8,15).force).toBe(0);
    expect(()=>keyStrength(60,40,10,8,0)).toThrow();
  });
  it("同材实心轴配合，直径过盈 20 μm，界面剪应力上限 6 MPa", () => {
    expect(pressFit(0,20)).toEqual({pressure:0,torque:0});
    expect(pressFit(20,20).pressure).toBe(50);
    expect(pressFit(20,20).torque).toBeCloseTo(169.646,3);
    expect(pressFit(20,40).torque).toBeCloseTo(2*pressFit(20,20).torque);
    expect(pressFit(20,40).pressure).toBe(50);
  });
  it("胶接面偏拉的合力、力矩与外载平衡", () => {
    expect(lapJoint(30,false).peak).toBe(1);
    const {peak,far}=lapJoint(30,true);
    expect((peak+far)*300).toBeCloseTo(600);
    expect((peak-far)*20*30**2/12).toBeCloseTo(7200);
    expect(far).toBeLessThan(0);
  });
  it("光学件冷缩 25 K 恰好消隙，补偿余量与轴向压强分别判定", () => {
    expect(optical(80,-25,0)).toMatchObject({gap:0,pressure:2,risk:false,redundant:false});
    expect(optical(80,-26,0).redundant).toBe(true);
    expect(optical(40,-50,1)).toMatchObject({gap:-12,reserve:6,risk:false});
    expect(optical(130,25,2)).toMatchObject({gap:24,risk:true,redundant:false});
    expect(optical(48,0,3).pressure).toBe(2);
  });
});
