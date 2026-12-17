import { expect, test } from "@playwright/test";
import { chapters } from "./chapters.ts";

const questionLinks: string[] = [];

for (const {id, chapter} of chapters) {
  for (const question of chapter.questions) questionLinks.push("#exercise/" + id + "/" + question);

  test(id + " 演示逐步配准解说并能从最后一步进入本章实验", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./#lab/" + id);
    const steps = page.locator(".studio-steps button");
    await expect(steps.first()).toBeVisible();
    const count = await steps.count();
    expect(count).toBeGreaterThan(1);
    for (let index = 0; index < count; index++) {
      const step = steps.nth(index);
      await step.click();
      await expect(step).toHaveAttribute("aria-current", "step");
      const title = await step.getAttribute("aria-label");
      if (!title) throw new Error(id + " 分镜 " + index + " 缺少标题");
      await expect(page.locator(".step-narrative h2")).toContainText(title);
      const explanation = await page.locator(".step-narrative p").innerText();
      expect(explanation.trim()).not.toBe("");
      await expect(page.locator(".projection > svg")).toHaveAccessibleName(explanation);
    }
    await page.getByRole("link", { name: "进入研读" }).click();
    await expect(page.getByRole("button", {name:"定格对照"})).toBeVisible();
    const link = new URL(page.url()).hash;
    expect(chapter.sections.map(section => "#read/" + id + "/" + section.id)).toContain(link);
  });

  for (const section of chapter.sections) {
    test(id + "/" + section.id + " 可直接阅读重点、小结并完成自测", async ({ page }) => {
      const lesson = section.learning;
      if (!lesson) throw new Error("正式课程小节缺少重点、小结与自测");
      await page.goto("./#read/" + id + "/" + section.id);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(section.title);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "定格对照" })).toBeVisible();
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
      const diagram = check.locator(".mistake-diagram");
      await expect(diagram.getByRole("img")).toBeVisible();
      const firstReason = await diagram.locator("figcaption").innerText();
      await check.locator(".check-options button").nth((correct + 2) % options.length).click();
      await expect(diagram.locator("figcaption")).not.toHaveText(firstReason);
      await check.getByRole("button").nth(correct).click();
      await expect(check.getByText("理解正确", { exact: true })).toBeVisible();
      await expect(diagram).toHaveCount(0);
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
