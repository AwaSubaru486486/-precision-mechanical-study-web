import type { ChapterSummary, CourseCatalog } from "./data";

export function readingPath(chapter: string, id: string) {
  return "read/" + chapter + "/" + id;
}

export function exercisePath(chapter: string, id: string) {
  return "exercise/" + chapter + "/" + id;
}

export type Lesson = { path: string; title: string };

// One ordering for link validation, the cover, chapter turns and touch gestures.
export function indexCourse({ chapters }: CourseCatalog) {
  const byId = new Map<string, ChapterSummary>();
  const lessons: Lesson[] = [];
  const position = new Map<string, number>();
  const resumable = new Set<string>();
  for (const chapter of chapters) {
    byId.set(chapter.id, chapter);
    for (const section of chapter.sections) {
      const path = readingPath(chapter.id, section.id);
      position.set(path, lessons.length);
      lessons.push({ path, title: section.title });
      resumable.add(path);
    }
    for (const question of chapter.questions) {
      resumable.add(exercisePath(chapter.id, question.id));
    }
    if (chapter.hasReview) resumable.add("review/" + chapter.id);
  }
  return { byId, lessons, position, resumable };
}
export type CourseIndex = ReturnType<typeof indexCourse>;
