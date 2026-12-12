import { mkdtemp, rm, writeFile, cp, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, it } from "vitest";
import { buildCourse } from "../../scripts/course/build.ts";
import { verifySite } from "../../scripts/verify-site.ts";

let root: string;
let generated: string;
let out: string;
const sample = fileURLToPath(new URL("./fixtures/sample/", import.meta.url));

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "precision-release-"));
  generated = join(root, "course");
  out = join(root, "site");
  await buildCourse(sample, generated);
  await cp(generated, out, { recursive: true });
  await writeFile(join(out, "index.html"), "<!doctype html>");
});
afterEach(() => rm(root, {recursive:true, force:true}));

it("只允许打包器产物和已生成的同一套课程文件，拒绝额外的私有文件", async () => {
  await verifySite(out, generated, ["index.html"]);
  await writeFile(join(out, "assets/notes.pptx"), "synthetic");
  await expect(verifySite(out, generated, ["index.html"])).rejects.toThrow("assets/notes.pptx");
  await expect(verifySite(out, generated, ["index.html","assets/notes.pptx"])).rejects.toThrow("assets/notes.pptx");
});

it("课程错包或漏图时拒绝发布", async () => {
  await writeFile(join(out, "catalog.json"), "{}");
  await expect(verifySite(out, generated, ["index.html"])).rejects.toThrow("catalog.json");
  await cp(join(generated, "catalog.json"), join(out, "catalog.json"));
  await unlink(join(out, "assets/sample-chapter/sample-diagram.svg"));
  await expect(verifySite(out, generated, ["index.html"])).rejects.toThrow("sample-diagram.svg");
});
