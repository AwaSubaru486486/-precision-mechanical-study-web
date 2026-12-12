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
