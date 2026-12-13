import { access, mkdtemp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, it } from "vitest";
import { buildCourse } from "../../scripts/course/build.ts";
import type { ChapterData } from "../../scripts/course/contract.ts";

it("内容实作手册的三份示例按原样生成目录、小节、复习与题目回链", async () => {
  const guide = await readFile(new URL("../../docs/content-workflow.md", import.meta.url), "utf8");
  const files = [
    "course.json",
    "chapters/length/chapter.json",
    "chapters/length/questions/convert-gap.json",
  ];
  const root = await mkdtemp(join(tmpdir(), "precision-handbook-"));
  try {
    const source = join(root, "source");
    const out = join(root, "output");
    // Only write these known fixture paths. The guide supplies JSON, never commands.
    for (const file of files) {
      const marker = "`" + file + "`\n\n```json\n";
      const example = guide.replaceAll("\r\n", "\n").split(marker)[1]?.split("\n```")[0];
      if (!example) throw new Error("实作手册缺少示例 " + file);
      const path = join(source, file);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, example);
    }

    const catalog = await buildCourse(source, out);
    expect(catalog.chapters).toHaveLength(1);
    const [entry] = catalog.chapters;
    expect(entry).toMatchObject({ id: "length", hasReview: true, file: "chapters/length.json" });
    const data: ChapterData = JSON.parse(await readFile(join(out, entry.file), "utf8"));
    const [section] = data.sections;
    const [question] = data.questions;
    expect(section.learning?.check.options).toHaveLength(3);
    expect(question.sectionId).toBe(section.id);
    expect(data.review?.roadmap[0].sectionId).toBe(section.id);
    expect(data.review?.practice?.[0].questionIds).toEqual([question.id]);
    expect(entry.questions[0]).toMatchObject({ id: question.id, sectionId: section.id });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

it("交接入口与章节手册的仓库链接可定位到文件或目录", async () => {
  const root = new URL("../../", import.meta.url);
  const docs = (await readdir(new URL("docs/", root))).filter(name => name.endsWith(".md"));
  const guide = "docs/chapter-standard.md";
  const entryPoints = ["README.md", "AGENTS.md"];
  for (const path of [...entryPoints, ...docs.map(name => "docs/" + name)]) {
    const file = new URL(path, root);
    const text = await readFile(file, "utf8");
    if (entryPoints.includes(path)) expect(text, path).toContain("](" + guide + ")");
    // Only check local Markdown destinations. No external requests, no shell commands.
    for (const [, href] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(?:[a-z]+:|#)/i.test(href)) continue;
      const target = new URL(href, file);
      expect(target.href.startsWith(root.href), path + " → " + href).toBe(true);
      await expect(access(target), path + " → " + href).resolves.toBeUndefined();
    }
  }
});
