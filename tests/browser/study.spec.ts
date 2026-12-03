import { expect, test } from "@playwright/test";

test("从首页读图、练习，再恢复本机记录", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./");
  await page.getByRole("link", { name: "开始研读" }).click();
  await expect(page.getByRole("heading", { name: "读图与运算" })).toBeVisible();
  await page
    .getByRole("button", { name: /放大图示/ })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  const slider = page.getByRole("slider", { name: "B 点坐标" });
  await slider.focus();
  await slider.press("Home");
  await expect(slider).toHaveValue("-4");
  await expect(page.locator(".readout")).toContainText("4.00");
  await slider.press("ArrowRight");
  await expect(page.locator(".readout")).toContainText("3.96");
  await page.getByRole("button", { name: "复位点 B" }).click();
  await expect(slider).toHaveValue("4");
  await page.getByRole("button", { name: "标记本节已学完" }).click();
  await page.getByRole("link", { name: "习题 2-2" }).click();
  const answer = page.getByRole("textbox", { name: "我的解题记录" });
  await answer.fill("坐标差的绝对值为 4 mm");
  await page.getByText("解题提示", { exact: true }).click();
  await expect(page.getByText("距离取坐标差的绝对值。")).toBeVisible();
  await page.getByText("查看分步解析", { exact: true }).click();
  await expect(page.getByText("距离与两个点的排列顺序无关。")).toBeVisible();
  await page.reload();
  await expect(answer).toHaveValue("坐标差的绝对值为 4 mm");
  await page.getByRole("link", { name: "学习总览" }).click();
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "1");
  await page.getByRole("link", { name: "继续学习" }).click();
  await expect(answer).toHaveValue("坐标差的绝对值为 4 mm");
  await page.getByRole("link", { name: "习题册", exact: true }).click();
  await page.getByRole("link", { name: /习题 2-1/ }).click();
  await expect(page.getByText(/请对照教材/)).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth <= innerWidth),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test("目录撤下章节后旧链接可回到空目录", async ({ page }) => {
  await page.route("**/catalog.json", (route) =>
    route.fulfill({
      json: { version: 1, title: "课程", editions: [], chapters: [] },
    }),
  );
  await page.goto("./#read/sample-chapter/sample-section");
  await expect(
    page.getByRole("heading", { name: "这项内容暂未收录" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "返回章节目录" }).click();
  await expect(page.getByText("章节将在教材与课件核对后加入。")).toBeVisible();
});

test("首页滑台支持分解、拖动、复位与减弱动态效果", async ({ page }) => {
  await page.goto("./");
  const bench = page.getByRole("region", { name: "直线滑台 · 坐标示意" });
  await bench.getByRole("button", { name: "分解视图" }).click();
  await expect(bench.locator(".carriage-layer")).toHaveClass(/lifted/);
  const picture = bench.getByRole("img");
  await picture.scrollIntoViewIfNeeded();
  const rect = await picture.boundingBox();
  if (!rect) throw new Error("示意图未显示");
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - rect.width / 5, y, { steps: 8 });
  await page.mouse.up();
  const slider = bench.getByRole("slider");
  expect(Number(await slider.inputValue())).toBeLessThan(4);
  await bench.getByRole("button", { name: "复位点 B" }).click();
  await bench.getByRole("button", { name: "演示行程" }).click();
  await expect(slider).not.toHaveValue("4");
  await bench.getByRole("button", { name: "暂停演示" }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await bench.getByRole("button", { name: "复位点 B" }).click();
  await bench.getByRole("button", { name: "演示行程" }).click();
  await expect(slider).toHaveValue("-4");
  await expect(bench.getByRole("button", { name: "演示行程" })).toBeVisible();
});
