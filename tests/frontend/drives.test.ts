import { describe, expect, it } from "vitest";
import { beltRig, beltTravel, camLimits, camRig, motion, openBelt, profile, rotate, timing, traction, wedge } from "../../src/experiments/drives";
import { distance } from "../../src/experiments/kinematics";

describe("凸轮 · 20 mm 升程，角速度 1 rad/s", () => {
  it.each([0,1,2,3])("规律 %i 两程等高反向，循环闭合", law=>{
    const states = [0,60,120,180,240,300,360].map(t=>motion(t,law));
    expect(states.map(p=>Math.round(p.s))).toEqual([0,10,20,20,10,0,0]);
    expect(states[1].v).toBeCloseTo([30/Math.PI,60/Math.PI,15,60/Math.PI][law],9);
    expect(states[4].v).toBeCloseTo(-states[1].v,9);
    for(const t of [25,85,203,276]){
      const before=motion(t-.001,law), after=motion(t+.001,law);
      const dt=.002*Math.PI/180;
      expect((after.s-before.s)/dt).toBeCloseTo(motion(t,law).v,6);
      expect((after.v-before.v)/dt).toBeCloseTo(motion(t,law).a,6);
    }
  });

  it("用各连接点的左右极限区分刚性、柔性冲击及光滑衔接",()=>{
    for (const t of [0,120,180,300]) {
      expect(Math.abs(motion(t,0).v-motion(t,0,true).v)).toBeCloseTo(30/Math.PI,10);
      expect(Math.abs(motion(t,2).a-motion(t,2,true).a)).toBeCloseTo(22.5,10);
      expect(motion(t,3).v).toBeCloseTo(motion(t,3,true).v,10);
      expect(motion(t,3).a).toBeCloseTo(motion(t,3,true).a,10);
    }
    expect(motion(60,1,true).a).toBeCloseTo(180/Math.PI**2,10);
    expect(motion(60,1).a).toBeCloseTo(-180/Math.PI**2,10);
  });

  it("反转导路与偏距圆相切，内外包络与切向速度正交",()=>{
    for (const offset of [-12,0,6,12]) for(const t of [0,37,90,144,209,318]){
      const cam={...camRig,offset}, {pitch,inner,outer,normal,u}=profile(cam,t);
      const roller=rotate(pitch,t);
      expect(roller.x).toBeCloseTo(offset,9);
      expect(roller.y).toBeCloseTo(u,9);
      expect(distance(pitch,inner)).toBeCloseTo(8,9);
      expect(distance(outer,inner)).toBeCloseTo(16,9);
      const p=profile(cam,(t+359.999)%360).pitch, q=profile(cam,t+.001).pitch;
      expect(((q.x-p.x)*normal.x+(q.y-p.y)*normal.y)/distance(p,q)).toBeCloseTo(0,4);
    }
    expect(()=>profile({...camRig,offset:36},0)).toThrow(RangeError);
    expect(profile(camRig,0).inner.x).toBeCloseTo(6*28/36,10);
    const roller=rotate(profile(camRig,60).pitch,60);
    expect(roller.y).toBeCloseTo(Math.sqrt(1260)+10,9);
  });

  it("对心简谐推杆的压力角极值与解析值一致，反向偏置交换两程",()=>{
    const {pressure,rho}=camLimits({...camRig,offset:0});
    // max(15 sin θ / (46 − 10 cos θ)) at cos θ = 10/46.
    expect(pressure.alpha).toBeCloseTo(Math.atan(15/Math.sqrt(46**2-100))*180/Math.PI,8);
    expect(rho).toBeCloseTo(36,9);
    const right=camLimits(camRig), left=camLimits({...camRig,offset:-6});
    expect(right.rise.alpha).toBeCloseTo(left.fall.alpha,8);
    expect(right.fall.alpha).toBeGreaterThan(right.rise.alpha);
  });

  it("短推程末端用左极限求曲率，滚子跨临界后出现反折",()=>{
    // u = 60, s' = 0, s'' = −90. ρ = 60²/(60 + 90) = 24 mm.
    const samples=[23,24,25].map(roller=>camLimits({base:40,offset:0,roller,sweep:60}));
    expect(samples.map(p=>p.edge)).toEqual(["轮廓光滑","变尖临界","轮廓失真"]);
    expect(samples[1].rho).toBeCloseTo(24,9);
    expect(samples[1].tight.angle).toBeCloseTo(60,4);
    expect(samples[0].pressure.alpha).toBe(samples[2].pressure.alpha);
  });
});

describe("带传动",()=>{
  it("拖动式带正反行程中两端收放等长，固定端始终在轮上",()=>{
    const example=beltTravel(60,30);
    expect(example.length).toBeCloseTo(4*Math.PI,10);
    expect(example.output).toBeCloseTo(24,10);
    expect(beltTravel(60,20).output).toBeCloseTo(36,10);
    for (const r of [20,30,32]) for (const angle of [-60,0,60,90]) {
      const {leftWrap,rightWrap,output}=beltTravel(angle,r);
      expect(leftWrap*12+rightWrap*r).toBeCloseTo(70*12+110*r,10);
      expect(Math.min(leftWrap,rightWrap)).toBeGreaterThan(0);
      expect(Math.max(leftWrap,rightWrap)).toBeLessThan(180);
      expect(output*r).toBeCloseTo(angle*12,10);
    }
  });
  const load={demand:120,preload:200,wrap:166,friction:.3,speed:10};
  it("两条公切线与包角、带长独立复核",()=>{
    const {r1,r2,center}=beltRig, {span,beta,alpha}=openBelt(r1,r2,center);
    expect(span**2+(r2-r1)**2).toBeCloseTo(center**2,8);
    expect(center*Math.sin(beta)).toBeCloseTo(r2-r1,9);
    expect(alpha).toBeLessThan(180);
    expect(openBelt(50,50,200).length).toBeCloseTo(400+100*Math.PI,10);
    expect(()=>openBelt(48,78,126)).toThrow(RangeError);
  });
  it("以已知张力比 3 反求 f，越界后只报临界上界",()=>{
    const trial={...load,friction:Math.log(3)*180/(166*Math.PI)};
    const states=[0,199,200,201].map(demand=>traction({...trial,demand}));
    expect(states.map(p=>p.state)).toEqual(["空载","弹性滑动","打滑临界","整体打滑"]);
    for (const p of states){
      expect(p.tight+p.slack).toBeCloseTo(400);
      expect(p.limit).toBeCloseTo(200);
      expect(p.tight-p.slack).toBeCloseTo(p.transmitted);
      expect(p.tight/p.slack).toBeLessThanOrEqual(3+1e-9);
    }
    expect(traction({...load,wrap:154}).limit).toBeLessThan(traction(load).limit);
  });
  it("最大应力在紧边进入小轮处，带速加倍使离心项增至四倍",()=>{
    const p=traction(load);
    expect(p.maximum).toBeCloseTo(260/40+100*2/96+.12,10);
    expect(p.bending[0]).toBeGreaterThan(p.bending[1]);
    expect(p.centrifugal*4).toBeCloseTo(traction({...load,speed:20}).centrifugal,10);
  });
  it("同步带节距改变直径，齿数比不变，啮合数向下取整",()=>{
    const config={z1:12,z2:48,pitch:5,center:180};
    const a=timing(config), b=timing({...config,pitch:8});
    expect(a.ratio).toBe(4);
    expect(b.ratio).toBe(4);
    expect(a.d1*Math.PI).toBeCloseTo(60,9);
    expect(b.d2*Math.PI).toBeCloseTo(384,9);
    expect(a.engaged).toBe(5);
    expect(timing({...config,z2:12}).engaged).toBe(6);
    expect(wedge(.3,60)).toBeCloseTo(.6,10);
  });
});
