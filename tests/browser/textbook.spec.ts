import { expect, test } from "@playwright/test";

test("从绪论读入第一章，核对所有小节、题号和本机记录", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "绪论", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "第 1 章 · 结构设计中的静力学平衡" })).toBeVisible();
  await expect(page.locator(".directory")).not.toContainText("null");
  await page.getByRole("link", { name: "开始研读" }).click();
  for (const section of [
    "精密机械设计课程的地位和作用", "精密机械设计的基本任务和要求", "精密机械设计的目标和一般方法",
  ]) {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(section);
    await expect(page.locator(".source")).toContainText("绪论");
    await expect(page.locator(".source")).not.toContainText(/第\s*章/);
    await page.getByRole("link", { name: /^下一节/ }).click();
  }
  await expect(page.locator(".source")).toContainText("第 1 章");
  await page.getByRole("button", { name: "标记本节已学完" }).click();
  for (const section of ["刚体的概念", "力的性质", "平面一般力系的简化", "零件受力分析与受力图", "平面一般力系的平衡", "摩擦"]) {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(section);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
    if (section !== "摩擦") await page.getByRole("link", { name: /^下一节/ }).click();
  }
  await page.getByRole("link", { name: "习题册", exact: true }).click();
  for (let number = 1; number <= 11; number++) {
    await expect(page.locator(".entry").filter({ hasText: new RegExp("习题 1-" + number + "(?![0-9])") })).toHaveCount(1);
  }
  await page.getByRole("link", { name: /习题 1-9/ }).click();
  await expect(page.getByText(/请对照教材/)).toContainText("1-9");
  await page.getByText("解题提示", { exact: true }).click();
  await expect(page.getByText(/先求绳索通过滑轮/)).toBeVisible();
  await page.getByText("查看分步解析", { exact: true }).click();
  await expect(page.locator("details .katex")).toBeVisible();
  const notes = page.getByRole("textbox", { name: "我的解题记录" });
  await notes.fill("先隔离梁，再对 A 点取矩。");
  await page.reload();
  await expect(notes).toHaveValue("先隔离梁，再对 A 点取矩。");
  await page.getByRole("link", { name: "学习总览" }).click();
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "1");
  await page.getByRole("link", { name: "继续学习" }).click();
  await expect(notes).toHaveValue("先隔离梁，再对 A 点取矩。");
  await page.getByRole("link", { name: "回到小节" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("平面一般力系的平衡");
  expect(errors).toEqual([]);
});

test("隔离梁、移动集中力并与静态图对照", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./#read/statics/free-body");
  const bench = page.getByRole("region", { name: "把支座换成反力" });
  await expect(bench.getByRole("img")).toHaveAccessibleName(/水平滚支/);
  const isolate = bench.getByRole("button", { name: "隔离梁" });
  if (info.project.use.hasTouch) await isolate.tap();
  else await isolate.press("Space");
  const slider = bench.getByRole("slider", { name: "载荷距 A 点" });
  const values = bench.locator("dd");
  await expect(values).toHaveText(["0 N", "80 N", "40 N"]);
  expect(await bench.locator(".force-layer").evaluate(el => getComputedStyle(el).animationName)).toBe("none");
  if (info.project.use.hasTouch) {
    await slider.tap({ position: { x: 12, y: 21 } });
    expect(Number(await slider.inputValue())).toBeLessThan(2);
  }
  await bench.getByRole("button", { name: "移至跨中" }).click();
  await expect(values).toHaveText(["0 N", "60 N", "60 N"]);
  await slider.press("Home");
  await expect(values).toHaveText(["0 N", "120 N", "0 N"]);
  await slider.press("End");
  await expect(values).toHaveText(["0 N", "0 N", "120 N"]);
  await slider.press("ArrowLeft");
  expect(Number(await slider.inputValue())).toBeLessThan(6);
  await isolate.click();
  await expect(isolate).toHaveAttribute("aria-pressed", "false");
  await page.getByText("对照静态受力图", { exact: true }).click();
  await page.getByRole("button", { name: /^放大图示/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect(await dialog.getByRole("img").evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await dialog.getByRole("button", { name: "关闭大图" }).click();
  await expect(dialog).not.toBeVisible();
});
