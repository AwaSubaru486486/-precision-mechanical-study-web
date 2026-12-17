import { assetUrl, type ChapterData, type ChapterSummary, type CourseCatalog } from "./data";

async function readData(file: string, signal: AbortSignal): Promise<unknown> {
  signal.throwIfAborted();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timeout = setTimeout(cancel, 20_000);
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const response = await fetch(assetUrl(file), { signal: controller.signal });
    if (!response.ok) throw new Error("读取课程文件失败");
    const data = await response.json();
    controller.signal.throwIfAborted();
    if (data?.version !== 1) throw new Error("课程数据版本需要更新");
    return data;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener("abort", cancel);
  }
}

// The build owns the full source schema. At runtime check the published index
// before using it for links, then check that the two HTTP responses agree.
function validId(id: unknown): id is string {
  return typeof id === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
}

function uniqueRows<T extends {id: string}>(rows: T[]) {
  return Array.isArray(rows) && rows.every(item => validId(item?.id)) &&
    new Set(rows.map(item => item.id)).size === rows.length;
}

function validSummary(ch: ChapterSummary, editions: Set<string>) {
  if (!editions.has(ch.editionId) || typeof ch.title !== "string" ||
      !(ch.number === null || (Number.isInteger(ch.number) && ch.number > 0)) ||
      ch.file !== `chapters/${ch.id}.json` ||
      !(ch.hasReview === undefined || ch.hasReview === true) ||
      !uniqueRows(ch.sections) || !ch.sections.length || !uniqueRows(ch.questions)) return false;
  const ids = new Set(ch.sections.map(s => s.id));
  return ch.sections.every(s => typeof s.title === "string" && (s.goal === undefined || typeof s.goal === "string") &&
    (s.headings === undefined || (Array.isArray(s.headings) && s.headings.every(h => typeof h === "string")))) &&
    ch.questions.every(q => typeof q.number === "string" && ids.has(q.sectionId));
}

export async function readCatalog(signal: AbortSignal): Promise<CourseCatalog> {
  const catalog = await readData("catalog.json", signal) as CourseCatalog;
  if (typeof catalog.title === "string" && uniqueRows(catalog.editions) && uniqueRows(catalog.chapters)) {
    const editions = new Set(catalog.editions.map(e => e.id));
    const chapterIds = new Set(catalog.chapters.map(ch => ch.id));
    if (catalog.editions.every(e => typeof e.title === "string" && typeof e.edition === "string") &&
        catalog.chapters.every(ch => validSummary(ch, editions)) &&
        (catalog.planned === undefined || (uniqueRows(catalog.planned) && catalog.planned.every(ch =>
          !chapterIds.has(ch.id) && editions.has(ch.editionId) &&
          Number.isInteger(ch.number) && ch.number > 0 && typeof ch.title === "string" &&
          (ch.note === undefined || typeof ch.note === "string"))))) return catalog;
  }
  throw new Error("课程目录不完整");
}

function checkChapter(value: unknown, chapter: ChapterSummary) {
  const data = value as ChapterData;
  if (data.id !== chapter.id || data.editionId !== chapter.editionId ||
      data.number !== chapter.number || data.title !== chapter.title ||
      !Array.isArray(data.sections) || data.sections.length !== chapter.sections.length ||
      !Array.isArray(data.questions) || data.questions.length !== chapter.questions.length ||
      Boolean(data.review) !== Boolean(chapter.hasReview) ||
      !chapter.sections.every(({ id, title, goal, headings }, i) => {
        const s = data.sections[i];
        if (s?.id !== id || s.title !== title || s.learning?.goal !== goal ||
            !Array.isArray(s.blocks) || !s.blocks.length || s.blocks.some(block => !block?.type)) return false;
        // Earlier catalogs may omit the optional search headings.
        if (!headings) return true;
        const titles = s.blocks.flatMap(block => block.type === "heading" ? [block.text] : []);
        return titles.length === headings.length && titles.every((title, index) => title === headings[index]);
      }) ||
      !chapter.questions.every(({ id, sectionId, number }, i) => {
        const q = data.questions[i];
        return q?.id === id && q.sectionId === sectionId && q.number === number &&
          (q.publication === "reference-only" || (q.publication === "authorized" && Array.isArray(q.statement))) &&
          Array.isArray(q.hints) && Array.isArray(q.solution);
      })) throw new Error("章节与课程目录不一致");
  return data;
}

// The catalog is immutable for this document. Key by its summary objects, so
// a fresh catalog cannot inadvertently reuse a previous edition of a chapter.
const recent = new Map<ChapterSummary, ChapterData>();
const maxChapters = 6;
type Request = {
  controller: AbortController;
  promise: Promise<ChapterData>;
  readers: number;
};
const pending = new Map<ChapterSummary, Request>();

function start(chapter: ChapterSummary): Request {
  const controller = new AbortController();
  const promise = readData(chapter.file, controller.signal).then(value => {
    controller.signal.throwIfAborted();
    const data = checkChapter(value, chapter);
    recent.set(chapter, data);
    if (recent.size > maxChapters) recent.delete(recent.keys().next().value!);
    return data;
  }).finally(() => {
    if (pending.get(chapter)?.controller === controller) pending.delete(chapter);
  });
  const request = { promise, controller, readers: 0 };
  pending.set(chapter, request);
  return request;
}

// A workbook preview may be in flight when a reader follows a question link.
// Cancel the transfer only when the last interested reader has left.
export async function readChapter(chapter: ChapterSummary, signal: AbortSignal): Promise<ChapterData> {
  signal.throwIfAborted();
  const cached = recent.get(chapter);
  if (cached) {
    recent.delete(chapter);
    recent.set(chapter, cached);
    return cached;
  }
  const request = pending.get(chapter) ?? start(chapter);
  request.readers++;
  const leave = () => {
    if (--request.readers === 0 && pending.get(chapter) === request) {
      pending.delete(chapter);
      request.controller.abort();
    }
  };
  let cancel: () => void = () => {};
  try {
    const value = await new Promise<ChapterData>((resolve, reject) => {
      cancel = () => {
        leave();
        reject(signal.reason);
      };
      signal.addEventListener("abort", cancel, { once: true });
      request.promise.then(resolve, reject);
    });
    signal.throwIfAborted();
    return value;
  } finally {
    signal.removeEventListener("abort", cancel);
    if (!signal.aborted) leave();
  }
}
