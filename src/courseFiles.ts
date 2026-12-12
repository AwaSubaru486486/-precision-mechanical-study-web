import { assetUrl, type ChapterData, type ChapterSummary, type CourseCatalog } from "./data";

async function readData(file: string, signal: AbortSignal) {
  const response = await fetch(assetUrl(file), { signal });
  if (!response.ok) throw new Error("读取课程文件失败");
  const data = await response.json();
  if (data?.version !== 1) throw new Error("课程数据版本需要更新");
  return data;
}

export async function readCatalog(signal: AbortSignal): Promise<CourseCatalog> {
  return readData("catalog.json", signal);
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
  const promise = readData(chapter.file, controller.signal).then(data => {
    controller.signal.throwIfAborted();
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
  signal.addEventListener("abort", leave, { once: true });
  try {
    const value = await request.promise;
    signal.throwIfAborted();
    return value;
  } finally {
    signal.removeEventListener("abort", leave);
  }
}
