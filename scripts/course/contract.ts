import { z } from "zod";

export const dataVersion = 1;
const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const nonEmpty = z.string().trim().min(1);
const assetName = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:svg|png|jpg|jpeg|webp|avif)$/);

const textBlock = z.strictObject({ type: z.literal("text"), text: nonEmpty });
const equationBlock = z.strictObject({
  type: z.literal("equation"),
  tex: nonEmpty,
});
const figureBlock = z.strictObject({
  type: z.literal("figure"),
  asset: assetName,
  alt: nonEmpty,
  caption: nonEmpty.optional(),
});
const interactionBlock = z.strictObject({
  type: z.literal("interaction"),
  component: id,
  title: nonEmpty,
  parameters: z.record(z.string(), z.json()),
  fallback: figureBlock,
});

const explanationBlock = z.discriminatedUnion("type", [textBlock, equationBlock]);
const headingBlock = z.strictObject({ type: z.literal("heading"), text: nonEmpty });
const comparisonBlock = z.strictObject({
  type: z.literal("comparison"),
  title: nonEmpty,
  columns: z.tuple([nonEmpty, nonEmpty]),
  rows: z.array(z.tuple([nonEmpty, nonEmpty])).min(1),
});
const contentBlock = z.discriminatedUnion("type", [
  headingBlock,
  comparisonBlock,
  textBlock,
  equationBlock,
  figureBlock,
  interactionBlock,
]);
const exerciseBlock = z.discriminatedUnion("type", [textBlock, equationBlock, figureBlock]);

const edition = z.strictObject({ id, title: nonEmpty, edition: nonEmpty });
const plannedChapter = z.strictObject({
  id,
  editionId: id,
  number: z.number().int().positive(),
  title: nonEmpty,
  note: nonEmpty.optional(),
});

export const courseSource = z.strictObject({
  version: z.literal(dataVersion),
  title: nonEmpty,
  editions: z.array(edition),
  chapters: z.array(id),
  planned: z.array(plannedChapter).optional(),
});

const section = z.strictObject({
  id,
  title: nonEmpty,
  textbookPages: nonEmpty.optional(),
  blocks: z.array(contentBlock).min(1),
  learning: z.strictObject({
    goal: nonEmpty,
    keyIdea: nonEmpty,
    summary: z.array(nonEmpty).min(1),
    check: z.strictObject({
      question: nonEmpty,
      options: z.tuple([nonEmpty, nonEmpty, nonEmpty]),
      correct: z.number().int().min(0).max(2),
      explanation: nonEmpty,
    }),
  }).optional(),
});

const chapterReview = z.strictObject({
  overview: nonEmpty,
  roadmap: z.array(z.strictObject({
    sectionId: id,
    emphasis: z.enum(["foundation", "core"]),
    takeaway: nonEmpty,
  })).min(1),
  formulas: z.array(z.strictObject({
    name: nonEmpty,
    tex: nonEmpty,
    conditions: nonEmpty,
  })).min(1).optional(),
  practice: z.array(z.strictObject({
    title: nonEmpty,
    method: nonEmpty,
    questionIds: z.array(id).min(1),
  })).min(1).optional(),
  checks: z.array(z.strictObject({
    prompt: nonEmpty,
    answer: nonEmpty,
  })).min(1),
});

export const chapterSource = z.strictObject({
  editionId: id,
  number: z.number().int().positive().nullable(),
  title: nonEmpty,
  sections: z.array(section).min(1),
  questions: z.array(id),
  review: chapterReview.optional(),
});

const questionBase = {
  number: nonEmpty,
  sectionId: id,
  textbookPages: nonEmpty.optional(),
};

export const questionSource = z.discriminatedUnion("publication", [
  z.strictObject({
    ...questionBase,
    publication: z.literal("reference-only"),
    hints: z.array(explanationBlock).min(1),
    solution: z.array(explanationBlock).min(1),
  }),
  z.strictObject({
    ...questionBase,
    publication: z.literal("authorized"),
    statement: z.array(exerciseBlock).min(1),
    given: z.array(exerciseBlock).min(1).optional(),
    hints: z.array(exerciseBlock).min(1),
    solution: z.array(exerciseBlock).min(1),
  }),
]);

export type CourseSource = z.infer<typeof courseSource>;
export type PlannedChapter = z.infer<typeof plannedChapter>;
export type ChapterSource = z.infer<typeof chapterSource>;
export type QuestionSource = z.infer<typeof questionSource>;
export type ContentBlock = z.infer<typeof contentBlock>;

export interface ChapterSummary {
  id: string;
  editionId: string;
  number: number | null;
  title: string;
  file: string;
  hasReview?: true;
  sections: Array<{ id: string; title: string; goal?: string; headings?: string[] }>;
  questions: Array<{ id: string; number: string; sectionId: string }>;
}

export interface CourseCatalog {
  version: typeof dataVersion;
  title: string;
  editions: CourseSource["editions"];
  chapters: ChapterSummary[];
  planned?: PlannedChapter[];
}

export interface ChapterData {
  version: typeof dataVersion;
  id: string;
  editionId: string;
  number: number | null;
  title: string;
  sections: ChapterSource["sections"];
  questions: Array<QuestionSource & { id: string }>;
  review?: ChapterSource["review"];
}
