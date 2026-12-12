import { afterEach, expect, it, vi } from "vitest";
import { loadProgress, saveProgress } from "../../src/data";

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
