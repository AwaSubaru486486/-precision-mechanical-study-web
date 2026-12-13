import { expect, it } from "vitest";
import { beamReactions, direction, inclineForces } from "../../src/experiments/mechanics";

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
