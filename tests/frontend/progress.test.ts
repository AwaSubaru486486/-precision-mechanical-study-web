import { afterEach, expect, it, vi } from "vitest";
import { createProgressStore, loadProgress, saveProgress } from "../../src/progress";

const old={last:"read/a/b",completed:{"a/b":true},answers:{"a/q":"42"}};
afterEach(()=>vi.unstubAllGlobals());
it("保留 v1 已有进度，使损坏的可选字段互不影响",()=>{
  vi.stubGlobal("localStorage",{getItem:()=>JSON.stringify(old)});
  expect(loadProgress()).toMatchObject({...old,notes:{},mistakes:{}});
  vi.stubGlobal("localStorage",{getItem:()=>JSON.stringify({...old,notes:{"a/b":false},mistakes:{"read/a/b":true}})});
  expect(loadProgress()).toMatchObject({...old,notes:{},mistakes:{"read/a/b":true}});
});
it("阅读和习题的错项单独保存，写入失败时反馈给页面",()=>{
  let saved="";
  vi.stubGlobal("localStorage",{setItem:(_:string,data:string)=>{saved=data;},getItem:()=>saved});
  const data={...old,notes:{"a/b":"力臂"},mistakes:{"read/a/b":true,"exercise/a/b":true}};
  expect(saveProgress(data)).toBe(true);
  expect(loadProgress()).toEqual(data);
  vi.stubGlobal("localStorage",{setItem:()=>{throw Error("full");}});
  expect(saveProgress(data)).toBe(false);
});

it("损坏一个解题记录仍保留其他题、小节笔记和学完状态", () => {
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({
    ...old, answers: { "a/q": "42", "b/q": 5 }, notes: { "a/b": "复习", "c/d": [] },
  }) });
  expect(loadProgress()).toMatchObject({ ...old, notes: { "a/b": "复习" } });
});

it("原记录无法解析时只在内存记笔记，不用空对象覆盖本机原文", () => {
  let raw = '{"notes":{"a/b":"旧笔记"';
  vi.stubGlobal("localStorage", { getItem: () => raw, setItem: (_:string, value:string) => { raw = value; } });
  const store = createProgressStore();
  store.update({ type:"visit", path:"read/a/b" });
  store.update({ type:"notes", key:"a/b", text:"新笔记" });
  expect(store.getSnapshot()).toMatchObject({ issue:"damaged", progress:{ notes:{"a/b":"新笔记"} } });
  expect(raw).toBe('{"notes":{"a/b":"旧笔记"');
});

it("浏览器拒绝写入后，继续答题仍保留页面内的所有改动", () => {
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(old), setItem: () => { throw Error("full"); } });
  const store = createProgressStore();
  store.update({ type:"notes", key:"a/b", text:"力臂" });
  store.update({ type:"mistakes", key:"read/a/b", checked:true });
  expect(store.getSnapshot()).toMatchObject({
    issue:"unavailable", progress:{ ...old, notes:{"a/b":"力臂"}, mistakes:{"read/a/b":true} },
  });
});
