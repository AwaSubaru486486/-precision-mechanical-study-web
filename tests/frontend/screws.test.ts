import { describe, expect, it } from "vitest";
import {
  compareScrews, differential, doubleNut, efficiency, frictionAngle, helix, slidingScrew,
} from "../../src/experiments/screws";

describe("螺纹展开与滑动螺旋", () => {
  it("同一圈的展开长度取中径周长，换旋向只改变有向行程", () => {
    expect(helix(2, 3, 20)).toMatchObject({ lead: 6, travel: 6 });
    expect(helix(2, 3, 20, true)).toMatchObject({ lead: 6, travel: -6 });
    expect(helix(2, 3, 6 / Math.PI).lambda).toBeCloseTo(45, 10);
    expect(helix(2, 2, 20).lambda).toBe(helix(2, 1, 10).lambda);
    expect(() => helix(2, 1.5, 20)).toThrow();
    expect(() => helix(2, 1, 0)).toThrow();
  });
  it("摩擦角对牙型半角敏感，临界及以下没有反向输出", () => {
    const rho = frictionAngle(.1, 0);
    expect(rho).toBeCloseTo(5.71059314, 7);
    expect(frictionAngle(.5, 30)).toBeCloseTo(30, 10);
    expect(efficiency(rho - .001, rho)).toMatchObject({ locked: true, reverse: 0 });
    expect(efficiency(rho, rho)).toMatchObject({ locked: true, reverse: 0 });
    expect(efficiency(rho + .001, rho).reverse).toBeGreaterThan(0);
    expect(efficiency(30, 0)).toMatchObject({ forward: 1, reverse: 1, locked: false });
  });
  it("升角与摩擦角均为 30° 时，正效率为 1/3，力矩为 10√3 N·m", () => {
    const result = slidingScrew(30, Math.tan(Math.PI / 6), 0, 1000, 10);
    expect(result.locked).toBe(true);
    expect(result.forward).toBeCloseTo(1 / 3, 10);
    expect(result.torque).toBeCloseTo(10 * Math.sqrt(3), 10);
    // Check energy over one revolution, independently of the torque formula.
    const lead = 20 * Math.PI / Math.sqrt(3);
    expect(2 * Math.PI * result.torque * result.forward).toBeCloseTo(lead, 9);
  });
  it("效率峰值两侧均下降，螺母高度加倍只使面压减半", () => {
    const { peak, best, pressure } = slidingScrew(5, .12, 15, 3000, 10);
    for (const a of [peak - 1, peak + 1]) expect(slidingScrew(a, .12, 15, 3000, 10).forward).toBeLessThan(best);
    expect(pressure).toBeCloseTo(30 / Math.PI);
    const tall = slidingScrew(5, .12, 15, 3000, 20);
    expect(tall.pressure).toBe(pressure / 2);
    expect(tall.overload).toBe(false);
    expect(slidingScrew(5, .12, 15, 3000, 10).overload).toBe(true);
  });
  it("拒绝越过适用域的力学参数", () => {
    expect(() => slidingScrew(50, 1, 0, 1000, 20)).toThrow();
    expect(() => slidingScrew(5, -.1, 15, 1000, 20)).toThrow();
    expect(() => slidingScrew(5, .1, 90, 1000, 20)).toThrow();
    expect(() => slidingScrew(5, .1, 15, 1000, 0)).toThrow();
    expect(() => efficiency(0, 5)).toThrow();
  });
});

describe("差动与复式", () => {
  it("一转差 0.05 mm，异旋则和为 1.95 mm", () => {
    const fine = differential(1, .95, false, 1);
    expect(fine.travel).toBeCloseTo(.05);
    expect(fine.ratio).toBeCloseTo(20);
    expect(differential(1, .95, true, 1).travel).toBeCloseTo(1.95);
    expect(differential(1, .95, true, -.5).travel).toBeCloseTo(-.975);
  });
  it("等导程抵消时无有限细分比，调换两段或反转手轮都会反向", () => {
    expect(differential(1, 1, false, -1)).toMatchObject({ travel: 0, ratio: null });
    expect(differential(.95, 1, false, .5).travel).toBeCloseTo(-.025);
    expect(differential(.95, 1, false, -.5).travel).toBeCloseTo(.025);
    expect(() => differential(0, 1, true, 1)).toThrow();
  });
});

describe("滚珠副、反驱与预紧", () => {
  it("5° 时滑动副自锁，滚珠副正反向效率均大于 95%", () => {
    const { sliding, ball } = compareScrews(5);
    expect(sliding.locked).toBe(true);
    expect(ball.forward).toBeGreaterThan(.95);
    expect(ball.reverse).toBeGreaterThan(.95);
    expect(compareScrews(10).sliding.reverse).toBeGreaterThan(0);
    expect(compareScrews(.1).ball.locked).toBe(true);
  });
  it("换向时先走空程，消隙点两侧的行程连续", () => {
    expect(doubleNut(4, 6)).toMatchObject({ play: 8, lost: 6, travel: 0 });
    expect(doubleNut(4, 10)).toMatchObject({ play: 8, lost: 8, travel: 2 });
    expect(doubleNut(12, 10)).toMatchObject({ play: 0, preload: 0, stiffness: 0, travel: 10 });
    expect(() => doubleNut(-1, 0)).toThrow();
  });
  it("超出初隙 8 μm 时两母各压入 4 μm，校核相向接触的切线刚度", () => {
    const { u, preload, stiffness } = doubleNut(20, 0);
    expect([u, preload, stiffness]).toEqual([4, 192, 144]);
    const dx = .0001;
    expect(24 * ((4 + dx) ** 1.5 - (4 - dx) ** 1.5) / dx).toBeCloseTo(stiffness, 6);
  });
});
