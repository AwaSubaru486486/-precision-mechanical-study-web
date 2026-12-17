import { afterEach, expect, it, vi } from "vitest";
import {
  createProgressStore, exportStudyBackup, importStudyBackup, loadProgress, mergeStudyBackup, saveProgress,
  type InkStroke,
} from "../../src/progress";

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

it("旧编辑器保存同一笔记时保留不同版本，选择时不误删刚收到的内容", () => {
  let raw: string | null=null;
  vi.stubGlobal("localStorage",{getItem:()=>raw,setItem:(_:string,v:string)=>{raw=v;}});
  const a=createProgressStore(),b=createProgressStore(),key="a/b";
  a.update({type:"notes",key,text:"第一稿",previous:""});
  b.update({type:"notes",key,text:"第二稿",previous:""});
  expect(loadProgress()).toMatchObject({notes:{[key]:"第二稿"},noteCopies:{[key]:["第一稿"]}});
  a.update({type:"notes",key,text:"第三稿",previous:"第一稿"});
  b.update({type:"notes",key,text:"第一稿",previous:"第二稿",resolved:["第一稿"]});
  expect(loadProgress()).toMatchObject({notes:{[key]:"第一稿"},noteCopies:{[key]:["第三稿"]}});
});

it("删除笔记和订正错题后，另一个旧标签页的保存不会恢复已删除记录",()=>{
  let raw: string | null=null;
  vi.stubGlobal("localStorage",{getItem:()=>raw,setItem:(_:string,v:string)=>{raw=v;}});
  const a=createProgressStore(),key="a/b";
  a.update({type:"notes",key,text:"旧稿"});
  a.update({type:"mistakes",key,checked:true});
  const b=createProgressStore();
  a.update({type:"notes",key,text:"",previous:"旧稿"});
  a.update({type:"mistakes",key,checked:false});
  a.update({type:"completed",key,checked:true});
  b.update({type:"answers",key:"a/q",text:"验算"});
  const data=loadProgress();
  expect(data.notes?.[key]).toBeUndefined();
  expect(data.mistakes?.[key]).toBeUndefined();
  expect(data.completed[key]).toBe(true);
  expect(data.answers["a/q"]).toBe("验算");
});

it("标签页获得写锁后仍读到旧副本时，迟到的存储事件可以找回被覆盖的笔记", () => {
  const tab = Object.assign(new EventTarget(), {navigator:{}});
  vi.stubGlobal("window", tab);
  let raw: string | null=null;
  vi.stubGlobal("localStorage", {getItem:()=>raw,setItem:(_:string,value:string)=>{raw=value;}});
  const a = createProgressStore(), b = createProgressStore(), key="a/b";
  const stop = a.subscribe(()=>{});
  a.update({type:"notes",key,text:"甲稿",previous:""});
  // The second renderer still sees the shared starting point until its storage event.
  raw=null;
  b.update({type:"notes",key,text:"乙稿",previous:""});
  const notify = () => tab.dispatchEvent(Object.assign(new Event("storage"), {key:null}));
  notify();
  const saved = loadProgress();
  expect([saved.notes?.[key], ...(saved.noteCopies?.[key] ?? [])].sort()).toEqual(["甲稿","乙稿"].sort());
  b.update({type:"notes",key,text:"确认版",previous:saved.notes?.[key],resolved:saved.noteCopies?.[key]});
  notify();
  notify();
  expect(loadProgress().notes?.[key]).toBe("确认版");
  expect(loadProgress().noteCopies).toBeUndefined();
  stop();
});

it("摘录标记可独立恢复和删除，损坏的标记不影响已有笔记",()=>{
  let raw=JSON.stringify({...old,notes:{"a/b":"验算"},highlights:{bad:"x",one:true}});
  vi.stubGlobal("localStorage",{getItem:()=>raw,setItem:(_:string,v:string)=>{raw=v;}});
  const a=createProgressStore(),b=createProgressStore();
  a.update({type:"highlights",key:"two",checked:true});
  b.update({type:"highlights",key:"one",checked:false});
  expect(loadProgress()).toMatchObject({...old,notes:{"a/b":"验算"},highlights:{two:true}});
  expect(loadProgress().highlights).toEqual({two:true});
});

it("备份往返保留进度、笔记、标记、错题和题图笔迹", () => {
  const key = ["precision-ink", "v1", import.meta.env.MODE, import.meta.env.BASE_URL, "figure.svg"].join("/");
  const progress = {
    ...old, notes: { "a/b": "验算" }, highlights: { "a/b/block/0": true },
    mistakes: { "exercise/a/q": true }, noteCopies: { "a/b": ["第二稿"] },
  };
  const ink = { [key]: [{ tool: "pen" as const, points: [[0.1, 0.2] as [number, number], [0.8, 0.9] as [number, number]] }] };
  expect(importStudyBackup(exportStudyBackup(progress, ink))).toEqual({
    format: "precision-mechanical-study-backup", version: 1, progress, ink,
  });
});

it("导入题图笔迹时去重合并，不覆盖现有笔迹", async () => {
  const key = ["precision-ink", "v1", import.meta.env.MODE, import.meta.env.BASE_URL, "figure.svg"].join("/");
  const current: InkStroke[] = [{ tool: "pen", points: [[0.1, 0.2]] }];
  const added: InkStroke[] = [{ tool: "arrow", points: [[0.3, 0.4]] }];
  const values = new Map<string, string>([[key, JSON.stringify(current)]]);
  const progressKey = "precision-study/v1/" + import.meta.env.BASE_URL + "/" + import.meta.env.MODE;
  const storage = {
    getItem: (name: string) => values.get(name) ?? null,
    setItem: (name: string, value: string) => { values.set(name, value); },
  };
  vi.stubGlobal("localStorage", storage);
  const backup = importStudyBackup(exportStudyBackup(old, { [key]: [...current, ...added] }));
  expect(await mergeStudyBackup(backup)).toBe(1);
  expect(JSON.parse(values.get(key)!)).toEqual([...current, ...added]);
  expect(JSON.parse(values.get(progressKey)!)).toMatchObject(old);
});

it("拒绝坏 JSON、未知字段和异常记录且不触碰原学习数据", () => {
  let raw = JSON.stringify({ ...old, revision: 4 });
  vi.stubGlobal("localStorage", {
    getItem: () => raw,
    setItem: (_: string, value: string) => { raw = value; },
  });
  expect(() => importStudyBackup("{bad")).toThrow("有效的 JSON");
  const valid = JSON.parse(exportStudyBackup({ ...old, notes: {} }, {}));
  valid.progress.answers = { "a/q": 42 };
  expect(() => importStudyBackup(JSON.stringify(valid))).toThrow("progress.answers");
  valid.progress.answers = {};
  valid.extra = true;
  expect(() => importStudyBackup(JSON.stringify(valid))).toThrow("Unexpected backup field");
  expect(raw).toBe(JSON.stringify({ ...old, revision: 4 }));
});

it("导入合并缺失条目、保留本机冲突值并递增原有 revision", async () => {
  let raw = JSON.stringify({
    ...old, revision: 7, notes: { "a/b": "本机笔记" }, answers: { "a/q": "本机答案" },
  });
  vi.stubGlobal("localStorage", {
    getItem: () => raw,
    setItem: (_: string, value: string) => { raw = value; },
  });
  const backup = importStudyBackup(exportStudyBackup({
    ...old, last: "read/c/d", completed: { "a/b": true, "c/d": true },
    notes: { "a/b": "备份笔记", "c/d": "新笔记" }, answers: { "a/q": "备份答案", "c/q": "新答案" },
  }, {}));
  await mergeStudyBackup(backup);
  expect(loadProgress()).toMatchObject({
    last: "read/a/b", completed: { "a/b": true, "c/d": true },
    notes: { "a/b": "本机笔记", "c/d": "新笔记" },
    answers: { "a/q": "本机答案", "c/q": "新答案" },
  });
  expect(JSON.parse(raw).revision).toBe(8);
});

it("兼容没有可选字段的 precision-study/v1 原记录", () => {
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(old) });
  expect(loadProgress()).toMatchObject({ ...old, mistakes: {}, notes: {} });
});

it("已有记录保留正常笔记键，导入拒绝与内建属性同名的字典键", () => {
  const noteCopies = { toString: ["异常键"], "a/b": ["原稿"] };
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({ ...old, noteCopies }) });
  expect(loadProgress().noteCopies).toEqual({ "a/b": ["原稿"] });
  const valid = JSON.parse(exportStudyBackup(old, {}));
  valid.progress.noteCopies = noteCopies;
  expect(() => importStudyBackup(JSON.stringify(valid))).toThrow("progress.noteCopies");
});

it("备份写入进度失败时恢复已更新的题图并移除本次新增的题图", async () => {
  const ink = (file: string) =>
    ["precision-ink", "v1", import.meta.env.MODE, import.meta.env.BASE_URL, file].join("/");
  const existingKey = ink("existing.svg"), newKey = ink("new.svg");
  const original = JSON.stringify([{ tool: "pen", points: [[0.1, 0.2]] }]);
  const added: InkStroke[] = [{ tool: "arrow", points: [[0.3, 0.4]] }];
  const storage = new Map<string, string>([[existingKey, original]]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (key.startsWith("precision-study/")) throw new Error("quota");
      storage.set(key, value);
    },
    removeItem: (key: string) => storage.delete(key),
  });
  const backup = importStudyBackup(exportStudyBackup(old, { [existingKey]: added, [newKey]: added }));
  await expect(mergeStudyBackup(backup)).rejects.toThrow("未导入备份");
  expect([...storage]).toEqual([[existingKey, original]]);
});
