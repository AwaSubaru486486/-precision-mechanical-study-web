import type { ComponentType } from "react";
import type { Experiment } from "../experiments/Principle";
import type { Guide } from "../figures/solutionPlates";
import type { Sketches } from "../review/MistakeDiagram";
import belts from "./belts";
import cams from "./cams";
import guideways from "./guideways";
import introduction from "./introduction";
import joints from "./joints";
import linkages from "./linkages";
import materials from "./materials";
import mechanisms from "./mechanisms";
import screws from "./screws";
import statics from "./statics";
import strength from "./strength";

// Only directory art, regions and narration belong in the entry chunk.
// Load the actual mechanical drawings with their route.
export type Plan = {
  model: string;
  name: string;
  subtitle: string;
  glyph: string;
  lesson: string;
  solid: string;
  ink: string;
  regions: Record<string, [label: string, outline: string, x: number, y: number]>;
  frames: [title: string, narration: string][];
  projection: () => Promise<{ default: ComponentType<{ t: number }> }>;
};

export type Scene = Plan & { Diagram: ComponentType<{ t: number }> };

export type ChapterDesign = {
  plan: Plan;
  guides?: () => Promise<{ default: Record<string, Guide> }>;
  experiments: () => Promise<{ default: Record<string, Experiment> }>;
  mistakes: () => Promise<{ default: Sketches }>;
};

// Ordering and availability always come from the generated course catalog.
export const designs: ReadonlyMap<string, ChapterDesign> = new Map<string, ChapterDesign>([
  ["introduction", introduction],
  ["statics", statics],
  ["materials", materials],
  ["strength", strength],
  ["mechanisms", mechanisms],
  ["linkages", linkages],
  ["cams", cams],
  ["belts", belts],
  ["screws", screws],
  ["guideways", guideways],
  ["joints", joints],
]);

// A course ID or answer text can also be a property name on Object.prototype.
export function lookup<T>(table: Record<string, T> | undefined, key: string): T | undefined {
  return table && Object.hasOwn(table, key) ? table[key] : undefined;
}

export async function experimentFor(chapter: string, section: string) {
  const drawings = await designs.get(chapter)?.experiments();
  return lookup(drawings?.default, section);
}

export async function guideFor(chapter: string, question: string) {
  const plates = await designs.get(chapter)?.guides?.();
  const guide = lookup(plates?.default, question);
  if (!guide) return;
  const prefix = "assets/" + chapter + "/";
  const { supplement } = guide;
  return {
    ...guide, asset: prefix + guide.asset,
    supplement: supplement && { ...supplement, asset: prefix + supplement.asset },
  };
}
