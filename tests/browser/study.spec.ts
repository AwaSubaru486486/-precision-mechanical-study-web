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

test("首页滑台随滚动拆合，手动检查后可反向装回", async ({ page }) => {
  await page.goto("./");
  const story = page.getByRole("region", { name: "丝杠微调滑台拆解" });
  const slider = story.getByRole("slider", { name: "拆解进度" });
  await expect(slider).toHaveValue("0");
  const bounds = await story.evaluate(track => {
    const panel = track.querySelector<HTMLElement>(".assembly-pin")!;
    const start = track.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(panel).top);
    return { start, length: track.clientHeight - panel.offsetHeight };
  });
  const scroll = (fraction: number) => page.evaluate(y => window.scrollTo(0, y), bounds.start + bounds.length * fraction);
  await scroll(.5);
  await expect(slider).toHaveValue("50");
  await expect(story.getByText("打开工作台", { exact: true })).toBeVisible();
  await scroll(1.1);
  await expect(slider).toHaveValue("100");
  await scroll(0);
  await expect(slider).toHaveValue("0");
  await slider.focus();
  await slider.press("End");
  await expect(slider).toHaveValue("100");
  await slider.press("ArrowLeft");
  await expect(slider).toHaveValue("99");
  await scroll(.8);
  await scroll(0);
  await expect(slider).toHaveValue("0");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".directory").scrollIntoViewIfNeeded();
  await expect(slider).toHaveValue("0");
  await slider.press("End");
  await expect(story.getByText("传动与导向", { exact: true })).toBeVisible();
  await story.getByRole("link", { name: "章节目录" }).click();
  await expect(page).toHaveURL(/#library$/);
});

test("模型文件无法加载时仍能比较装配与展开图", async ({ page }) => {
  await page.route("**/*.glb", route => route.abort());
  await page.goto("./");
  const slider = page.getByRole("slider", { name: "拆解进度" });
  await slider.press("End");
  const image = page.locator(".assembly-window img");
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute("src", /exploded/);
  await expect.poll(() => image.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.getByRole("link", { name: "开始研读" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("读图与运算");
});

test("横屏后仍可展开到终点，往返各阶段时图框保持在视口", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  const slider = page.getByRole("slider", { name: "拆解进度" });
  await slider.waitFor();
  await page.setViewportSize({ width: 844, height: 390 });
  await slider.press("End");
  await expect(slider).toHaveValue("100");
  const panel = page.locator(".assembly-pin");
  await page.evaluate(() => document.fonts.ready);
  const height = await panel.evaluate(el => el.clientHeight);
  for (const key of ["Home", "End"]) {
    await slider.press(key);
    await expect(slider).toHaveValue(key === "Home" ? "0" : "100");
    expect(await panel.evaluate(el => el.clientHeight)).toBe(height);
    const rect = await page.locator(".assembly-window").boundingBox();
    expect(rect!.y).toBeGreaterThanOrEqual(0);
    expect(rect!.y + rect!.height).toBeLessThanOrEqual(390);
  }
});
