import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import screws from "../../src/chapters/screws";
import { drive, pair, thread, wheel, wheelValue } from "../../src/chapters/screws/settings";

it("螺旋试验台正放和倒放在同一位置给出相同的临界、微动与消隙读数", async () => {
  const { default: Diagram } = await screws.plan.projection();
  const frame = (t: number) => renderToStaticMarkup(<svg><Diagram t={t}/></svg>);
  const stops = [0, 1, 1.5, 2, 2.2, 2.7, 3, 3.625, 4, 4.5, 4.7, 5];
  const forward = new Map(stops.map(t => [t, frame(t)]));
  for (const t of [...stops].reverse()) expect(frame(t)).toBe(forward.get(t));
  expect(forward.get(2)).toContain("62.83 mm");
  expect(forward.get(2.2)).toContain("可反驱");
  expect(forward.get(2.7)).toContain("临界");
  expect(forward.get(3)).toContain("自锁");
  expect(forward.get(3.625)).toContain("+0.20 mm");
  expect(forward.get(4)).toContain("+0.40 mm");
  expect(forward.get(4.5)).toContain("剩余间隙 6.0 μm");
  expect(forward.get(4.7)).toContain("刚好消隙");
  expect(forward.get(5)).toContain("每个螺母压陷 4.0 μm");
});

it("三节实验的四组预测分别恢复题设工况，保留单位、方向和临界状态", async () => {
  const { default: experiments } = await screws.experiments();
  const sliding = experiments["sliding-screws"];
  expect(thread(experiments.overview.trial.target)).toMatchObject({ starts: 2, lead: 8, travel: 8 });
  expect(drive(sliding.initial).locked).toBe(false);
  expect(drive(sliding.trial.target)).toMatchObject({ beta: 15, locked: true, load: 3, height: 16 });
  const fine = wheel(sliding.alternative.trial.target);
  expect(fine.travel).toBeCloseTo(.05);
  expect(fine.ratio).toBeCloseTo(20);
  expect(pair(experiments["ball-screws"].trial.target)).toMatchObject({
    reverse: true, play: 0, preload: 0, travel: 8, ball: { locked: false },
  });
});

it("差动标尺在正负 0.30 mm 边界仍放大十倍，再多一格恢复原比例", async () => {
  const { default: experiments } = await screws.experiments();
  const { Drawing } = experiments["sliding-screws"].alternative;
  const scale = (second: number) => {
    const value = wheelValue({ first: 1, second, opposite: false, turns: -1 });
    return renderToStaticMarkup(<Drawing value={value} set={() => {}}/>);
  };
  for (const pitch of [.70, 1.30]) expect(scale(pitch)).toContain("×10");
  for (const pitch of [.69, 1.31]) expect(scale(pitch)).not.toContain("×10");
});
