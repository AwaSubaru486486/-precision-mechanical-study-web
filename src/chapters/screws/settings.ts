import { compareScrews, differential, doubleNut, helix, slidingScrew } from "../../experiments/screws";

// Board pins one number. Use three decimal places per integer tick field
// (at most five fields, hence always inside Number's exact integer range).
const pack = (...ticks: number[]) => ticks.reduce((value, tick) => value * 1000 + Math.round(tick), 0);
const tick = (value: number, index: number) => Math.floor(value / 1000 ** index) % 1000;

export const profiles = ["矩形", "梯形", "三角形"];
export type Thread = { pitch: number; starts: number; diameter: number; left: boolean; profile: number };
export const threadValue = ({ pitch, starts, diameter, left, profile }: Thread) =>
  pack(profile, +left, diameter, starts, pitch * 10);
export function thread(v: number) {
  const pitch = tick(v, 0) / 10, starts = tick(v, 1), diameter = tick(v, 2);
  const left = !!tick(v, 3), profile = tick(v, 4);
  return { pitch, starts, diameter, left, profile, beta: profile * 15, ...helix(pitch, starts, diameter, left) };
}

export type Drive = { lambda: number; f: number; beta: number; load: number; height: number };
export const driveValue = ({ lambda, f, beta, load, height }: Drive) =>
  pack(height, load * 10, beta, f * 100, lambda * 10);
export function drive(v: number) {
  const lambda = tick(v, 0) / 10, f = tick(v, 1) / 100, beta = tick(v, 2);
  const load = tick(v, 3) / 10, height = tick(v, 4);
  return { lambda, f, beta, load, height, ...slidingScrew(lambda, f, beta, load * 1000, height) };
}

export type Wheel = { first: number; second: number; opposite: boolean; turns: number };
export const wheelValue = ({ first, second, opposite, turns }: Wheel) =>
  pack(+opposite, first * 100, second * 100, turns * 100 + 100);
export function wheel(v: number) {
  const turns = (tick(v, 0) - 100) / 100, second = tick(v, 1) / 100;
  const first = tick(v, 2) / 100, opposite = !!tick(v, 3);
  return { first, second, turns, opposite, ...differential(first, second, opposite, turns) };
}

export type Pair = { lambda: number; adjust: number; reversal: number; reverse: boolean };
export const pairValue = ({ lambda, adjust, reversal, reverse }: Pair) =>
  pack(+reverse, reversal, adjust, lambda * 10);
export function pair(v: number) {
  const lambda = tick(v, 0) / 10, adjust = tick(v, 1), reversal = tick(v, 2), reverse = !!tick(v, 3);
  return { lambda, adjust, reversal, reverse, ...compareScrews(lambda), ...doubleNut(adjust, reversal) };
}
