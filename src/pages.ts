import type { CourseIndex } from "./courseIndex";
import type { ChapterData, ChapterSummary } from "./data";
import { planFor } from "./studio/plans";

// Prepare code and chapter together before taking the transition snapshot. A stale
// link must not request a chapter or take the place of the last valid lesson.
export async function loadPage(
  route: string,
  index: CourseIndex,
  read: (chapter: ChapterSummary) => Promise<ChapterData>,
) {
  const [page, cid, id, ...tail] = route.split("/");
  const chapter = index.byId.get(cid);
  if (route === "home" || route === "library") return { kind: route } as const;
  if (route === "exercises") {
    return { kind: "exercises", Page: (await import("./Workbook")).Workbook } as const;
  }
  if (route === "cram" || (page === "cram" && chapter && !tail.length)) {
    return { kind: "cram", Page: (await import("./Cram")).Cram, cid, tab: id } as const;
  }
  if (chapter && route === "lab/" + cid) {
    const plan = planFor(cid);
    if (plan) return { kind: "lab", Page: (await import("./studio/Studio")).Studio, chapter, plan } as const;
  }
  if (chapter && index.resumable.has(route)) {
    if (page === "review") {
      const [{ ChapterReview }, data] = await Promise.all([import("./ChapterReview"), read(chapter)]);
      if (data.review) return { kind: "review", Page: ChapterReview, data, review: data.review } as const;
    } else {
      const [{ Study }, data] = await Promise.all([import("./Study"), read(chapter)]);
      return { kind: "study", Page: Study, data, id, exercise: page === "exercise" } as const;
    }
  }
  return { kind: "missing" } as const;
}

export type Page = Awaited<ReturnType<typeof loadPage>> | { kind: "error" };
