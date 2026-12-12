import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { chapterSource, courseSource } from "../../scripts/course/contract.ts";

// Collect from the public source list, before Playwright starts its build servers.
// A missing chapter in the output must fail a test rather than remove its cases.
function source(file: string): unknown {
  return JSON.parse(readFileSync(new URL("../../content/" + file, import.meta.url), "utf8"));
}

const course = courseSource.parse(source("course.json"));
const questionLinks: string[] = [];

for (const id of course.chapters) {
  const chapter = chapterSource.parse(source("chapters/" + id + "/chapter.json"));
  for (const question of chapter.questions) questionLinks.push("#exercise/" + id + "/" + question);

  for (const section of chapter.sections) {
    test(id + "/" + section.id + " 可直接阅读重点、小结并完成自测", async ({ page }) => {
      const lesson = section.learning;
      if (!lesson) throw new Error("正式课程小节缺少重点、小结与自测");
      await page.goto("./#read/" + id + "/" + section.id);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(section.title);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      const idea = page.locator(".key-idea p");
      await expect(idea).toBeVisible();
      // Use the original TeX in MathML, not the combined visual + accessible text.
      const text = await idea.evaluate(el => Array.from(el.childNodes, node =>
        node instanceof Element ? "$" + node.querySelector("annotation")?.textContent + "$" : node.textContent,
      ).join(""));
      expect(text).toBe(lesson.keyIdea);
      await expect(page.getByRole("region", { name: "本节小结" })).toBeVisible();
      const check = page.getByRole("region", { name: "检验理解" });
      const { correct, options } = lesson.check;
      await check.getByRole("button").nth((correct + 1) % options.length).click();
      await expect(check.getByText("再想一想", { exact: true })).toBeVisible();
      await check.getByRole("button").nth(correct).click();
      await expect(check.getByText("理解正确", { exact: true })).toBeVisible();
      await check.getByRole("button", { name: "重新思考" }).click();
      await expect(check.getByText("理解正确", { exact: true })).toHaveCount(0);
      expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
    });
  }
}

test("连续切换导航时只保留最后选择的页面", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("./");
  await page.locator(".assembly-pin").waitFor();
  await page.evaluate(async () => {
    const click = (hash: string) => document.querySelector<HTMLAnchorElement>('.mast a[href="#' + hash + '"]')!.click();
    for (const hash of ["library", "exercises", "home", "library", "exercises"]) {
      click(hash);
      await new Promise(requestAnimationFrame);
    }
  });
  await expect(page.locator("main h1")).toHaveText("习题册");
  const links = page.locator(".workbook .entry");
  await expect(links).toHaveCount(questionLinks.length);
  expect(await links.evaluateAll(items => items.map(link => link.getAttribute("href")))).toEqual(questionLinks);
  expect(errors).toEqual([]);
});
