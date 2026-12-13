import type { ComponentType } from "react";
import introduction from "./introduction";
import statics from "./statics";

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
};

// Ordering and availability always come from the generated course catalog.
export const designs: ReadonlyMap<string, ChapterDesign> = new Map<string, ChapterDesign>([
  ["introduction", introduction],
  ["statics", statics],
]);
