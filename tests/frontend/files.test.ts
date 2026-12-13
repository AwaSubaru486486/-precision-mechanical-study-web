import { afterEach, expect, it, vi } from "vitest";
import { readChapter } from "../../src/course/courseFiles";
import type { ChapterSummary } from "../../src/course/data";

const summary: ChapterSummary = {
  id: "test", editionId: "edition", title: "测试", number: 1, file: "chapters/test.json",
  sections: [{ id: "first", title: "第一节" }], questions: [],
};
const chapter = {
  ...summary, version: 1, sections: [{ ...summary.sections[0], blocks: [{ type: "text", text: "正文" }] }],
};
afterEach(() => vi.unstubAllGlobals());

it("共用同一次传输时，离开预览不应打断另一位读者", async () => {
  const fetch = vi.fn(async (_: string, { signal }: RequestInit) => {
    await Promise.resolve();
    signal?.throwIfAborted();
    return Response.json(chapter);
  });
  vi.stubGlobal("fetch", fetch);
  const preview = new AbortController();
  const first = readChapter(summary, preview.signal);
  const second = readChapter(summary, new AbortController().signal);
  preview.abort();
  await expect(first).rejects.toMatchObject({ name: "AbortError" });
  await expect(second).resolves.toMatchObject({ id: "test" });
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("所有读者离开后停止传输，再次进入可以重试", async () => {
  vi.stubGlobal("fetch", async (_: string, { signal }: RequestInit) => {
    await Promise.resolve();
    signal?.throwIfAborted();
    return Response.json(chapter);
  });
  const entry = { ...summary };
  const controller = new AbortController();
  const first = readChapter(entry, controller.signal);
  controller.abort();
  const second = readChapter(entry, new AbortController().signal);
  await expect(first).rejects.toMatchObject({ name: "AbortError" });
  await expect(second).resolves.toMatchObject({ id: "test" });
});

it("相同章号下的旧小节清单和错误题号不能混入缓存", async () => {
  const entry = { ...summary, questions: [{id:"q1",number:"1-1",sectionId:"first"}] };
  const payload = {
    ...chapter, questions: [{...entry.questions[0], publication:"reference-only",
      hints:[{type:"text",text:"提示"}], solution:[{type:"text",text:"解答"}]}],
  };
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({...payload, sections:[]}))
    .mockResolvedValueOnce(Response.json({...payload, questions:[{...payload.questions[0],number:"1-3"}]}))
    .mockResolvedValueOnce(Response.json(payload));
  vi.stubGlobal("fetch", fetch);
  const signal = new AbortController().signal;
  await expect(readChapter(entry, signal)).rejects.toThrow("章节与课程目录不一致");
  await expect(readChapter(entry, signal)).rejects.toThrow("章节与课程目录不一致");
  await expect(readChapter(entry, signal)).resolves.toMatchObject(payload);
});
