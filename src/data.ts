import type { CourseCatalog, ChapterData } from "../scripts/course/contract";
export type {
  CourseCatalog,
  ChapterData,
  ContentBlock,
  ChapterSummary,
} from "../scripts/course/contract";

export function chapterLabel(chapter: Pick<ChapterData, "number" | "title">, includeTitle = false) {
  if (chapter.number === null) return chapter.title;
  const label = "第 " + chapter.number + " 章";
  return includeTitle ? label + " · " + chapter.title : label;
}

export function assetUrl(path: string) {
  return import.meta.env.BASE_URL + path;
}

export async function readData<T extends CourseCatalog | ChapterData>(
  file: string,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(assetUrl(file), { signal });
  if (!response.ok) throw new Error("读取课程文件失败");
  const data = await response.json();
  if (data?.version !== 1) throw new Error("课程数据版本需要更新");
  return data;
}

export interface Progress {
  last: string;
  completed: Record<string, boolean>;
  answers: Record<string, string>;
  mistakes?: Record<string, boolean>;
  notes?: Record<string, string>;
}
export function recordMistake(progress: Progress, path: string, wrong: boolean): Progress {
  const mistakes = {...progress.mistakes};
  if (wrong) mistakes[path] = true;
  else delete mistakes[path];
  return {...progress, mistakes};
}

const storageKey =
  "precision-study/v1/" + import.meta.env.BASE_URL + "/" + import.meta.env.MODE;
export function loadProgress(): Progress {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    const dictionary = (value: unknown, type: string) =>
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      Object.values(value).every((item) => typeof item === type);
    if (
      typeof parsed?.last === "string" &&
      dictionary(parsed.completed, "boolean") &&
      dictionary(parsed.answers, "string")
    )
      return {
        last:parsed.last, completed:parsed.completed, answers:parsed.answers,
        mistakes:dictionary(parsed.mistakes,"boolean")?parsed.mistakes:{},
        notes:dictionary(parsed.notes,"string")?parsed.notes:{},
      };
  } catch {
    /* Some browsers disable local storage. */
  }
  return { last: "", completed: {}, answers: {} };
}
export function saveProgress(progress: Progress) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}
