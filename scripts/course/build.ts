import { checkFormulas } from "./formulas.ts";
import { mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { z } from "zod";
import {
  chapterSource,
  courseSource,
  dataVersion,
  questionSource,
} from "./contract.ts";
import type { ChapterData, ContentBlock, CourseCatalog } from "./contract.ts";

async function readSource(root: string, file: string): Promise<Buffer> {
  const path = join(root, file);
  try {
    if (await realpath(path) !== path || !(await stat(path)).isFile()) {
      throw new Error("expected a regular file without symlinks");
    }
    return await readFile(path);
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`, { cause: error });
  }
}

async function readJson<T extends z.ZodType>(root: string, file: string, schema: T): Promise<z.output<T>> {
  const buffer = await readSource(root, file);
  let json: unknown;
  try {
    json = JSON.parse(buffer.toString("utf8"));
  } catch (error) {
    throw new Error(`${file}: invalid JSON`, { cause: error });
  }

  const result = schema.safeParse(json);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => {
      const at = issue.path.join(".");
      return at ? `${at}: ${issue.message}` : issue.message;
    });
    throw new Error(`${file}: ${issues.join("; ")}`);
  }
  return result.data;
}

const drawingElements = new Set([
  "svg", "g", "defs", "desc", "title", "style", "path", "line", "polyline", "polygon",
  "rect", "circle", "ellipse", "text", "tspan", "marker", "pattern", "clipPath", "mask",
  "linearGradient", "radialGradient", "stop", "symbol", "use",
]);

// Published diagrams are standalone SVG documents on the site's origin.
// Accept the static drawing vocabulary and local fragment references only.
function checkDrawing(file: string, bytes: Buffer) {
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const markup = source.replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*<\?xml\s+[^?]*\?>/, "");
  const local = /^#[\w.-]+$/;
  const tags = [...markup.matchAll(/<([\w:-]+)(?=[\s/>])/g)];
  const links = [...markup.matchAll(/\s(?:[\w-]+:)?(?:href|src)\s*=\s*(["'])(.*?)\1/gis)];
  if (tags[0]?.[1] !== "svg" || tags.some(([, tag]) => !drawingElements.has(tag)) ||
      /<!|<\?|&#|\son[\w:-]+\s*=|\sxml:base\s*=|@(?:import|font-face)|(?:-webkit-)?image-set\s*\(|\\/i.test(markup) ||
      links.some(([, , value]) => !local.test(value.trim())) ||
      /\burl\s*\((?!\s*(["']?)#[\w.-]+\1\s*\))/i.test(markup)) {
    throw new Error(`${file}: expected a static SVG with local fragment references`);
  }
}

function addUnique<T>(seen: Set<T>, value: T, file: string, label: string): void {
  if (seen.has(value)) {
    throw new Error(`${file}: duplicate ${label} "${value}"`);
  }
  seen.add(value);
}

async function compile(source: string, output: string): Promise<CourseCatalog> {
  const course = await readJson(source, "course.json", courseSource);
  const catalog: CourseCatalog = {
    version: dataVersion,
    title: course.title,
    editions: course.editions,
    chapters: [],
  };

  const editions = new Set<string>();
  const chapterIds = new Set<string>();
  const chapterNumbers = new Set<string>();
  for (const edition of course.editions) {
    addUnique(editions, edition.id, "course.json", "edition ID");
  }

  await mkdir(join(output, "chapters"), { recursive: true });
  for (const chapterId of course.chapters) {
    addUnique(chapterIds, chapterId, "course.json", "chapter ID");
    const chapterDirectory = `chapters/${chapterId}`;
    const chapterFile = `${chapterDirectory}/chapter.json`;
    const chapter = await readJson(source, chapterFile, chapterSource);
    checkFormulas(chapterFile, chapter);
    if (!editions.has(chapter.editionId)) {
      throw new Error(`${chapterFile}: unknown edition ID "${chapter.editionId}"`);
    }
    if (chapter.number !== null) {
      addUnique(chapterNumbers, `${chapter.editionId}/${chapter.number}`, chapterFile, "edition/chapter number");
    }

    const assets = new Set<string>();
    function assetPath(asset: string): string {
      assets.add(asset);
      return `assets/${chapterId}/${asset}`;
    }
    function mapBlocks<T extends ContentBlock>(blocks: T[]): T[] {
      return blocks.map((block) => {
        if (block.type === "figure") {
          return { ...block, asset: assetPath(block.asset) };
        }
        if (block.type === "interaction") {
          return {
            ...block,
            fallback: { ...block.fallback, asset: assetPath(block.fallback.asset) },
          };
        }
        return block;
      });
    }

    const sectionIds = new Set<string>();
    const sections = chapter.sections.map((section) => {
      addUnique(sectionIds, section.id, chapterFile, "section ID");
      return { ...section, blocks: mapBlocks(section.blocks) };
    });

    const questionIds = new Set<string>();
    const questionNumbers = new Set<string>();
    const questions: ChapterData["questions"] = [];
    for (const questionId of chapter.questions) {
      addUnique(questionIds, questionId, chapterFile, "question ID");
      const questionFile = `${chapterDirectory}/questions/${questionId}.json`;
      const question = await readJson(source, questionFile, questionSource);
      checkFormulas(questionFile, question);
      addUnique(questionNumbers, question.number, questionFile, "question number");
      if (!sectionIds.has(question.sectionId)) {
        throw new Error(`${questionFile}: unknown section ID "${question.sectionId}"`);
      }
      if (question.publication === "reference-only") {
        questions.push({ ...question, id: questionId });
      } else {
        questions.push({
          ...question,
          id: questionId,
          statement: mapBlocks(question.statement),
          given: question.given && mapBlocks(question.given),
          hints: mapBlocks(question.hints),
          solution: mapBlocks(question.solution),
        });
      }
    }

    const review = chapter.review;
    if (review) {
      const reviewedSections = new Set<string>();
      for (const { sectionId } of review.roadmap) {
        if (!sectionIds.has(sectionId)) {
          throw new Error(`${chapterFile}: review refers to unknown section ID "${sectionId}"`);
        }
        addUnique(reviewedSections, sectionId, chapterFile, "review section ID");
      }
      if (reviewedSections.size !== sectionIds.size) {
        throw new Error(`${chapterFile}: review roadmap must cover every section`);
      }
      for (const group of review.practice ?? []) {
        for (const questionId of group.questionIds) {
          if (!questionIds.has(questionId)) {
            throw new Error(`${chapterFile}: review refers to unknown question ID "${questionId}"`);
          }
        }
      }
    }

    const file = `chapters/${chapterId}.json`;
    const chapterData: ChapterData = {
      version: dataVersion,
      id: chapterId,
      editionId: chapter.editionId,
      number: chapter.number,
      title: chapter.title,
      sections,
      questions,
      ...(review ? { review } : {}),
    };
    catalog.chapters.push({
      id: chapterId,
      editionId: chapter.editionId,
      number: chapter.number,
      title: chapter.title,
      file,
      ...(review ? { hasReview: true as const } : {}),
      sections: sections.map(({ id, title, learning, blocks }) => {
        const headings = blocks.flatMap(block => block.type === "heading" ? [block.text] : []);
        return { id, title, ...(learning ? { goal: learning.goal } : {}), ...(headings.length ? { headings } : {}) };
      }),
      questions: questions.map(({ id, number, sectionId }) => ({ id, number, sectionId })),
    });
    await writeJson(join(output, file), chapterData);

    if (assets.size > 0) {
      const assetDirectory = join(output, "assets", chapterId);
      await mkdir(assetDirectory, { recursive: true });
      for (const asset of assets) {
        const file = `${chapterDirectory}/figures/${asset}`;
        const bytes = await readSource(source, file);
        if (asset.endsWith(".svg")) checkDrawing(file, bytes);
        await writeFile(join(assetDirectory, asset), bytes);
      }
    }
  }

  if (course.planned?.length) {
    for (const stub of course.planned) {
      addUnique(chapterIds, stub.id, "course.json", "chapter ID");
      if (!editions.has(stub.editionId)) {
        throw new Error(`course.json: unknown edition ID "${stub.editionId}"`);
      }
      addUnique(chapterNumbers, `${stub.editionId}/${stub.number}`, "course.json", "edition/chapter number");
    }
    catalog.planned = course.planned;
  }

  await writeJson(join(output, "catalog.json"), catalog);
  return catalog;
}

function writeJson(file: string, data: unknown) {
  return writeFile(file, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

function within(parent: string, path: string): boolean {
  const fromParent = relative(parent, path);
  return fromParent === "" || (!isAbsolute(fromParent) && fromParent !== ".." && !fromParent.startsWith(`..${sep}`));
}

export async function buildCourse(sourceDirectory: string, outputDirectory: string): Promise<CourseCatalog> {
  const source = await realpath(sourceDirectory);
  const requestedOutput = resolve(outputDirectory);
  const outputParent = dirname(requestedOutput);
  if (within(source, requestedOutput) || within(requestedOutput, source)) {
    throw new Error("use disjoint source and output directories");
  }
  await mkdir(outputParent, { recursive: true });
  const output = join(await realpath(outputParent), relative(outputParent, requestedOutput));
  if (within(source, output) || within(output, source)) {
    throw new Error("use disjoint source and output directories");
  }

  const lock = `${output}.lock`;
  try {
    await mkdir(lock);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      throw new Error(`${output}: a course build is already in progress`, { cause: error });
    }
    throw error;
  }

  let staging: string | undefined;
  let preserveStaging = false;
  try {
    staging = await mkdtemp(`${output}.staging-`);
    const next = join(staging, "next");
    const previous = join(staging, "previous");
    const catalog = await compile(source, next);

    let hadPrevious = false;
    try {
      await rename(output, previous);
      hadPrevious = true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    try {
      await rename(next, output);
    } catch (error) {
      if (hadPrevious) {
        try {
          await rename(previous, output);
        } catch (restoreError) {
          preserveStaging = true;
          throw new AggregateError([error, restoreError], `Previous course data remains at ${previous}`);
        }
      }
      throw error;
    }
    return catalog;
  } finally {
    try {
      if (staging && !preserveStaging) await rm(staging, { recursive: true, force: true });
    } finally {
      await rm(lock, { recursive: true, force: true });
    }
  }
}
