import { expect, it } from "vitest";
import { chapterSource, courseSource } from "../../scripts/course/contract.ts";
import { designs } from "../../src/chapters";

// Collect cases from the public source, never from what the UI happened to register.
const files = import.meta.glob("../../content/{course,chapters/*/chapter}.json", { eager:true, import:"default" });
const orbit = import.meta.glob("../../src/plates/orbit/*.webp");
function source(path: string) {
  return files["../../content/" + path];
}
const course = courseSource.parse(source("course.json"));

it("公开章节的演示与教材目录一一对应，画面共享名称不会冲突", () => {
  expect([...designs.keys()].sort()).toEqual([...course.chapters].sort());
  expect(new Set([...designs.values()].map(d => d.plan.model)).size).toBe(designs.size);
});

for (const id of course.chapters) {
  const chapter = chapterSource.parse(source("chapters/" + id + "/chapter.json"));
  const sections = chapter.sections.map(s => s.id);
  it(id + " 的目录标注覆盖真实小节，分镜能进入正文，机位序列完整", async () => {
    const { plan } = designs.get(id)!;
    expect(Object.keys(plan.regions).sort()).toEqual([...sections].sort());
    expect(sections).toContain(plan.lesson);
    expect(plan.solid).not.toBe(plan.ink);
    for (const [label, path, x, y] of Object.values(plan.regions)) {
      expect(label.trim()).not.toBe("");
      expect(path).toMatch(/^M/i);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(480);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(295);
    }
    const sequence = Array.from({length:20}, (_, i) => String(i + 1).padStart(2, "0"));
    for (const frame of [...sequence, "line"]) {
      const path = "../../src/plates/orbit/" + plan.model + "-" + frame + ".webp";
      expect(Object.hasOwn(orbit, path), path).toBe(true);
    }
    expect(plan.frames.length).toBeGreaterThan(1);
    expect((await plan.projection()).default).toBeTypeOf("function");
  });
}
