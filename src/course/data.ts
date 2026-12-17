import type { ChapterData } from "../../scripts/course/contract";
export type {
  CourseCatalog,
  ChapterData,
  ContentBlock,
  ChapterSummary,
  PlannedChapter,
} from "../../scripts/course/contract";

export function chapterLabel(chapter: Pick<ChapterData, "number" | "title">, includeTitle = false) {
  if (chapter.number === null) return chapter.title;
  const label = "第 " + chapter.number + " 章";
  return includeTitle ? label + " · " + chapter.title : label;
}

export function assetUrl(path: string) {
  return import.meta.env.BASE_URL + path;
}

export type { Progress, UpdateProgress } from "../progress";
