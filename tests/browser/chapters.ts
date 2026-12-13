import { readFileSync } from "node:fs";
import { chapterSource, courseSource, questionSource } from "../../scripts/course/contract.ts";

// Collect from the public source list, before Playwright starts its build servers.
// A missing chapter in the output must fail a test rather than remove its cases.
function source(file: string): unknown {
  return JSON.parse(readFileSync(new URL("../../content/" + file, import.meta.url), "utf8"));
}

const course = courseSource.parse(source("course.json"));

export const chapters = course.chapters.map(id => {
  const chapter = chapterSource.parse(source("chapters/" + id + "/chapter.json"));
  const illustrated = chapter.questions.filter(qid => {
    const q = questionSource.parse(source("chapters/" + id + "/questions/" + qid + ".json"));
    return q.publication === "authorized" && q.statement.some(b => b.type === "figure");
  });
  return { id, chapter, illustrated };
});
