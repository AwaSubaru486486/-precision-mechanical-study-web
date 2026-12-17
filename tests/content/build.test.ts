import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildCourse } from "../../scripts/course/build.ts";
import type {
  ChapterData,
  ChapterSource,
  CourseCatalog,
  CourseSource,
  QuestionSource,
} from "../../scripts/course/contract.ts";

const sample = fileURLToPath(new URL("./fixtures/sample/", import.meta.url));
const chapterFile = "chapters/sample-chapter/chapter.json";
const referenceQuestionFile = "chapters/sample-chapter/questions/question-a.json";
const authorizedQuestionFile = "chapters/sample-chapter/questions/question-b.json";
const figureFile = "chapters/sample-chapter/figures/sample-diagram.svg";
const publishedFigure = "assets/sample-chapter/sample-diagram.svg";

let sandbox: string;
let source: string;
let output: string;

async function readJson<T>(directory: string, relativePath: string): Promise<T> {
  return JSON.parse(await readFile(join(directory, relativePath), "utf8")) as T;
}

async function writeSource(relativePath: string, value: unknown): Promise<void> {
  const file = join(source, relativePath);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(value));
}

beforeEach(async () => {
  sandbox = await mkdtemp(join(tmpdir(), "precision-course-test-"));
  source = join(sandbox, "content");
  output = join(sandbox, "dist");
  await cp(sample, source, { recursive: true });
});

afterEach(async () => {
  await rm(sandbox, { recursive: true, force: true });
});

describe("course data build", () => {
  it("publishes chapter review and rejects broken practice links", async () => {
    const chapter = await readJson<ChapterSource>(source, chapterFile);
    chapter.review = {
      overview: "先认图，再计算。",
      roadmap: [{ sectionId: "sample-section", emphasis: "core", takeaway: "找准方向。" }],
      practice: [{ title: "读图", method: "先确定坐标。", questionIds: ["question-b"] }],
      checks: [{ prompt: "需要先确定什么？", answer: "坐标。" }],
    };
    await writeSource(chapterFile, chapter);
    const catalog = await buildCourse(source, output);
    const file = catalog.chapters[0].file;
    expect(catalog.chapters[0].hasReview).toBe(true);
    expect((await readJson<ChapterData>(output, file)).review).toEqual(chapter.review);

    chapter.questions = chapter.questions.filter((questionId) => questionId !== "question-b");
    await writeSource(chapterFile, chapter);
    await expect(buildCourse(source, output)).rejects.toThrow('review refers to unknown question ID "question-b"');
    expect((await readJson<ChapterData>(output, file)).review).toEqual(chapter.review);
  });

  it("publishes lesson goals and learning blocks, rejecting an unusable answer key", async () => {
    const sourceChapter = await readJson<ChapterSource>(source, chapterFile);
    const lesson = sourceChapter.sections[0];
    lesson.learning = {
      goal: "理解受力模型",
      keyIdea: "先确定研究对象",
      summary: ["区分外力与内力"],
      check: { question: "隔离谁？", options: ["研究对象", "所有零件", "支座"], correct: 0, explanation: "由求解目标确定。" },
    };
    lesson.blocks.unshift(
      { type: "heading", text: "确定对象" },
      { type: "comparison", title: "模型选择", columns: ["问题", "模型"], rows: [["求挠度", "考虑变形"]] },
    );
    await writeSource(chapterFile, sourceChapter);
    const catalog = await buildCourse(source, output);
    expect(catalog.chapters[0].sections[0].goal).toBe(lesson.learning.goal);
    expect(catalog.chapters[0].sections[0].headings?.[0]).toBe("确定对象");
    const generated = await readJson<ChapterData>(output, catalog.chapters[0].file);
    expect(generated.sections[0].learning).toEqual(lesson.learning);
    expect(generated.sections[0].blocks.slice(0, 2)).toEqual(lesson.blocks.slice(0, 2));

    lesson.learning.check.correct = 3;
    await writeSource(chapterFile, sourceChapter);
    await expect(buildCourse(source, output)).rejects.toThrow();
    expect(await readJson<ChapterData>(output, catalog.chapters[0].file)).toEqual(generated);
  });

  it("generates a versioned catalog, chapter payloads, and only referenced assets", async () => {
    await writeFile(join(source, "chapters/sample-chapter/figures/unlisted.svg"), "unlisted");
    await writeFile(join(source, "private-notes.txt"), "private");

    const catalog = await buildCourse(source, output);
    expect(await readJson<CourseCatalog>(output, "catalog.json")).toEqual(catalog);
    expect(catalog).toMatchObject({
      version: 1,
      editions: [{ id: "sample-edition", title: "示例教材", edition: "测试版" }],
      chapters: [{
        id: "sample-chapter",
        editionId: "sample-edition",
        number: 2,
        file: "chapters/sample-chapter.json",
        sections: [{ id: "sample-section", title: "读图与运算" }],
        questions: [
          { id: "question-b", number: "2-2", sectionId: "sample-section" },
          { id: "question-a", number: "2-1", sectionId: "sample-section" },
        ],
      }],
    });
    const chapter = await readJson<ChapterData>(output, catalog.chapters[0].file);
    expect(chapter).toMatchObject({
      version: 1,
      id: "sample-chapter",
      editionId: "sample-edition",
      sections: [{
        id: "sample-section",
        blocks: [
          { type: "text" },
          { type: "equation" },
          { type: "figure", asset: publishedFigure },
          {
            type: "interaction",
            component: "distance-demo",
            parameters: { start: 0, end: 4 },
            fallback: { asset: publishedFigure },
          },
        ],
      }],
    });
    const [authorized, reference] = chapter.questions;
    expect(authorized).toMatchObject({
      id: "question-b",
      publication: "authorized",
      statement: [{ type: "text" }, { type: "figure", asset: publishedFigure }],
    });
    expect(reference).toEqual({
      ...await readJson<QuestionSource>(source, referenceQuestionFile),
      id: "question-a",
    });
    expect(await readFile(join(output, publishedFigure))).toEqual(
      await readFile(join(source, figureFile)),
    );
    expect(await readdir(join(output, "assets/sample-chapter"))).toEqual(["sample-diagram.svg"]);
    await expect(readFile(join(output, "private-notes.txt"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("adds, reorders, and withdraws chapters while keeping retained IDs stable", async () => {
    const course = await readJson<CourseSource>(source, "course.json");
    const initial = await buildCourse(source, output);
    const extraChapter: ChapterSource = {
      editionId: "sample-edition",
      number: 5,
      title: "新增测试章节",
      sections: [{
        id: "extra-section",
        title: "新增一节",
        blocks: [{ type: "text", text: "供测试章节变化。" }],
      }],
      questions: [],
    };
    await writeSource("chapters/extra-chapter/chapter.json", extraChapter);
    await writeSource("course.json", { ...course, chapters: ["sample-chapter", "extra-chapter"] });
    const added = await buildCourse(source, output);
    expect(added.chapters.map(({ id }) => id)).toEqual(["sample-chapter", "extra-chapter"]);

    await writeSource("course.json", { ...course, chapters: ["extra-chapter", "sample-chapter"] });
    const reordered = await buildCourse(source, output);
    expect(reordered.chapters.map(({ id }) => id)).toEqual(["extra-chapter", "sample-chapter"]);
    expect(reordered.chapters[1]).toEqual(initial.chapters[0]);

    await writeSource("course.json", { ...course, chapters: ["extra-chapter"] });
    const restricted = await buildCourse(source, output);
    expect(restricted.chapters).toEqual([reordered.chapters[0]]);
    expect(await readdir(join(output, "chapters"))).toEqual(["extra-chapter.json"]);
    await expect(readFile(join(output, publishedFigure))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("keeps an unnumbered introduction before the first indexed chapter", async () => {
    const course = await readJson<CourseSource>(source, "course.json");
    const sampleChapter = await readJson<ChapterSource>(source, chapterFile);
    await writeSource("course.json", { ...course, chapters: ["introduction", ...course.chapters] });
    await writeSource("chapters/introduction/chapter.json", {
      ...sampleChapter,
      number: null,
      title: "绪论",
      sections: [{ id: "overview", title: "课程概览", blocks: [{ type: "text", text: "导读" }] }],
      questions: [],
    });

    const catalog = await buildCourse(source, output);
    expect(catalog.chapters.map(({ id, number }) => ({ id, number }))).toEqual([
      { id: "introduction", number: null },
      { id: "sample-chapter", number: 2 },
    ]);
    expect(await readJson<ChapterData>(output, catalog.chapters[0].file)).toMatchObject({
      title: "绪论",
      number: null,
    });
  });

  it.each([
    {
      label: "full statement",
      invalid: { statement: [{ type: "text", text: "测试题干" }] },
    },
    {
      label: "figure in the solution",
      invalid: { solution: [{ type: "figure", asset: "sample-diagram.svg", alt: "测试配图" }] },
    },
  ])("rejects a reference-only exercise containing a $label", async ({ invalid }) => {
    const exercise = await readJson<QuestionSource>(source, referenceQuestionFile);
    await writeSource(referenceQuestionFile, { ...exercise, ...invalid });

    await expect(buildCourse(source, output)).rejects.toThrow(referenceQuestionFile);
  });

  it("locates a duplicate chapter ID in the catalog", async () => {
    const course = await readJson<CourseSource>(source, "course.json");
    await writeSource("course.json", { ...course, chapters: ["sample-chapter", "sample-chapter"] });

    await expect(buildCourse(source, output)).rejects.toThrow("course.json");
  });

  it("locates a duplicate exercise number", async () => {
    const exercise = await readJson<QuestionSource>(source, authorizedQuestionFile);
    await writeSource(authorizedQuestionFile, { ...exercise, number: "2-1" });

    await expect(buildCourse(source, output)).rejects.toThrow(/question-(a|b)\.json/);
  });

  it("locates an exercise that refers to a deleted section", async () => {
    const exercise = await readJson<QuestionSource>(source, referenceQuestionFile);
    await writeSource(referenceQuestionFile, { ...exercise, sectionId: "removed-section" });

    await expect(buildCourse(source, output)).rejects.toThrow(referenceQuestionFile);
  });

  it("reports a missing figure and retains the preceding successful build", async () => {
    await buildCourse(source, output);
    const catalogBefore = await readFile(join(output, "catalog.json"));
    const chapterBefore = await readFile(join(output, "chapters/sample-chapter.json"));
    const figureBefore = await readFile(join(output, publishedFigure));
    await rm(join(source, figureFile));

    await expect(buildCourse(source, output)).rejects.toThrow("sample-diagram.svg");
    expect(await readFile(join(output, "catalog.json"))).toEqual(catalogBefore);
    expect(await readFile(join(output, "chapters/sample-chapter.json"))).toEqual(chapterBefore);
    expect(await readFile(join(output, publishedFigure))).toEqual(figureBefore);
  });

  it("rejects figure links outside the public source tree", async () => {
    const privateFigure = join(sandbox, "private.svg");
    await writeFile(privateFigure, "<svg/>");
    await rm(join(source, figureFile));
    await symlink(privateFigure, join(source, figureFile));

    await expect(buildCourse(source, output)).rejects.toThrow("sample-diagram.svg");
  });

  it.each([
    '<foreignObject/>',
    '<use href="external.svg#outline"/>',
    '<rect fill="url(external.svg#paint)"/>',
  ])("keeps the published drawing when its replacement contains unsupported SVG markup (%s)", async markup => {
    await buildCourse(source, output);
    const previous = await readFile(join(output, publishedFigure));
    await writeFile(join(source, figureFile), `<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`);
    await expect(buildCourse(source, output)).rejects.toThrow("expected a static SVG with local fragment references");
    expect(await readFile(join(output, publishedFigure))).toEqual(previous);
  });
});

describe("公式在替换课程前通过网页渲染检查", () => {
  it("拒绝解析中的无效行内公式，指出题目文件和字段并保留上次产物", async () => {
    await buildCourse(source, output);
    const saved = await readFile(join(output,"chapters/sample-chapter.json"));
    const question = await readJson<QuestionSource>(source, authorizedQuestionFile);
    question.solution = [{type:"text", text:"反力为 $\\frac{1}{2$。"}];
    await writeSource(authorizedQuestionFile, question);
    await expect(buildCourse(source, output)).rejects.toThrow(/question-b\.json: solution\.0\.text/);
    expect(await readFile(join(output,"chapters/sample-chapter.json"))).toEqual(saved);
  });
});

it("拒绝正文大公式与对照表未配对的定界符，忽略互动内部参数", async () => {
  const chapter = await readJson<ChapterSource>(source, chapterFile);
  const blocks = chapter.sections[0].blocks;
  const interaction = blocks.find(b => b.type === "interaction")!;
  interaction.parameters = { text:"不作为公式读取 $", tex:"\\unknown" };
  await writeSource(chapterFile,chapter);
  await expect(buildCourse(source, output)).resolves.toHaveProperty("version", 1);

  blocks[1] = { type:"equation", tex:"\\notACommand{x}" };
  await writeSource(chapterFile,chapter);
  await expect(buildCourse(source,output)).rejects.toThrow(/chapter\.json: sections\.0\.blocks\.1\.tex/);

  blocks[1] = { type:"comparison", title:"表", columns:["力","单位"], rows:[["$F", "N"]] };
  await writeSource(chapterFile,chapter);
  await expect(buildCourse(source,output)).rejects.toThrow(/blocks\.1\.rows\.0\.0/);
});
