import { expect, it } from "vitest";
import { chapterSource, courseSource, questionSource } from "../../scripts/course/contract.ts";
import { designs, experimentFor, guideFor } from "../../src/chapters";

// Collect cases from the public source, never from what the UI happened to register.
const files = import.meta.glob("../../content/{course,chapters/*/chapter,chapters/*/questions/*}.json", { eager:true, import:"default" });
const figures = import.meta.glob<string>("../../content/chapters/*/figures/*.svg",{eager:true,query:"?raw",import:"default"});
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
  it(id + " 的正式小节有教材位置、正文导览与自测，章末复习能找到所有配套题", () => {
    expect(chapter.review, id).toBeDefined();
    const coverage = new Set(chapter.review?.practice?.flatMap(group => group.questionIds));
    expect([...coverage].sort(), id).toEqual([...chapter.questions].sort());
    for (const section of chapter.sections) {
      const key = id + "/" + section.id;
      expect(section.textbookPages?.trim(), key).toBeTruthy();
      expect(section.blocks.some(block => block.type === "heading"), key).toBe(true);
      expect(section.learning, key).toBeDefined();
      expect(new Set(section.learning?.check.options).size, key).toBe(3);
    }
  });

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
    const titles = plan.frames.map(([title]) => title.trim());
    expect(new Set(titles).size, id).toBe(plan.frames.length);
    for (const [title, narration] of plan.frames) {
      expect(title.trim(), id).not.toBe("");
      expect(narration.trim(), title).not.toBe("");
    }
    expect((await plan.projection()).default).toBeTypeOf("function");
  });
  it(id + " 的分步图解与题目、坐标系和解析块一致", async () => {
    const guides = (await designs.get(id)?.guides?.())?.default ?? {};
    const illustrated: string[] = [];
    for (const qid of chapter.questions) {
      const question = questionSource.parse(source("chapters/" + id + "/questions/" + qid + ".json"));
      if (question.publication !== "authorized") continue;
      const drawings = question.statement.filter(b => b.type === "figure");
      if (!drawings.length) continue;
      illustrated.push(qid);
      const key = id + "/" + qid;
      const plan = await guideFor(id, qid);
      expect(plan, key).toBeDefined();
      const asset = guides[qid].asset;
      expect(drawings.map(b => b.asset), key).toContain(asset);
      expect(plan!.asset).toBe("assets/" + id + "/" + asset);
      const svg = figures["../../content/chapters/" + id + "/figures/" + asset];
      if (asset.endsWith(".svg")) {
        const box = svg.match(/<svg\b[^>]*\bviewBox=["']([^"']+)["']/)?.[1];
        expect(box?.trim().split(/[\s,]+/).map(Number), key).toEqual(plan!.viewBox);
      }
      expect(plan!.steps.length, key).toBeGreaterThan(1);
      const starts = plan!.steps.map(s => s.start);
      expect(starts[0], key).toBe(0);
      expect(starts, key).toEqual([...new Set(starts)].sort((a,b)=>a-b));
      for (const step of plan!.steps) {
        expect(question.solution[step.start], key).toBeDefined();
        expect(step.title.trim(), key).not.toBe("");
      }
      const extra = guides[qid].supplement;
      if (extra) {
        expect(question.solution[extra.block], key).toMatchObject({type:"figure",asset:extra.asset});
        expect(plan!.supplement?.asset, key).toBe("assets/" + id + "/" + extra.asset);
        expect(extra.steps, key).toHaveLength(plan!.steps.length);
        const diagram = figures["../../content/chapters/" + id + "/figures/" + extra.asset];
        const box = diagram.match(/<svg\b[^>]*\bviewBox=["']([^"']+)["']/)?.[1];
        expect(box?.trim().split(/[\s,]+/).map(Number), key).toEqual(extra.viewBox);
      }
    }
    expect(Object.keys(guides).sort()).toEqual(illustrated.sort());
  });

  it(id + " 的每节实验、公式扩展和错因图解与课程源文件对应", async () => {
    const design = designs.get(id)!;
    const [{default: labs}, {default: sketches}] = await Promise.all([design.experiments(), design.mistakes()]);
    expect(Object.keys(labs).sort()).toEqual([...sections].sort());
    expect(Object.keys(sketches).sort()).toEqual([...sections].sort());
    for (const section of chapter.sections) {
      const key = id + "/" + section.id;
      const lab = labs[section.id];
      if (lab.afterFirstEquation) expect(section.blocks.some(b => b.type === "equation"), key).toBe(true);
      if (lab.alternative) expect(new Set(lab.alternative.labels).size, key).toBe(2);
      for (const bench of lab.alternative ? [lab,lab.alternative] : [lab]) {
        expect(Number.isFinite(bench.initial), key).toBe(true);
        expect(bench.Drawing, key).toBeTypeOf("function");
        if (bench.trial) {
          expect(bench.trial.options[bench.trial.correct], key).toBeTruthy();
          expect(Number.isFinite(bench.trial.target), key).toBe(true);
        }
      }
      const check = section.learning!.check;
      const sketch = sketches[section.id]({arrow:"url(#a)", force:"url(#f)"});
      const wrong = check.options.filter((_, i) => i !== check.correct);
      expect(Object.keys(sketch.hints).sort(), key).toEqual(wrong.sort());
      const reasons = Object.values(sketch.hints).map(h => h.trim());
      expect(reasons, key).not.toContain("");
      expect(new Set(reasons).size, key).toBe(wrong.length);
    }
  });
}

it("遇到未登记的章节或无效小节时，不误用其他章节的实验", async () => {
  expect(await experimentFor("unlisted","purpose")).toBeUndefined();
  expect(await experimentFor("introduction","constructor")).toBeUndefined();
});
