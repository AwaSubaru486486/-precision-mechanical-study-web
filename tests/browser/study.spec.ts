import { expect, test, type Locator } from "@playwright/test";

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
  await page.locator(".answer summary").click();
  const answer = page.getByRole("textbox", { name: "我的解题记录" });
  await answer.fill("坐标差的绝对值为 4 mm");
  await page.getByText("解题提示", { exact: true }).click();
  await expect(page.getByText("距离取坐标差的绝对值。")).toBeVisible();
  await page.getByText("查看分步解析", { exact: true }).click();
  await expect(page.getByText("距离与两个点的排列顺序无关。")).toBeVisible();
  await page.reload();
  await page.locator(".answer summary").click();
  await expect(answer).toHaveValue("坐标差的绝对值为 4 mm");
  await page.getByRole("link", { name: "学习总览" }).click();
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "1");
  await page.getByRole("link", { name: "继续学习" }).click();
  await page.locator(".answer summary").click();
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


async function scrollAssembly(track: Locator, fraction: number) {
  await track.evaluate((element, t) => {
    const plot = element.querySelector(".assembly-window")!;
    scrollTo(0, (plot.getBoundingClientRect().top + scrollY) * t);
  }, fraction);
}

test("首页行星减速器只随原生滚动分级展开，快速回滚可复位", async ({ page }) => {
  await page.goto("./");
  const track = page.getByRole("region", { name: "两级行星减速器拆解" });
  const pin = track.locator(".assembly-pin");
  await expect(track.getByRole("slider")).toHaveCount(0);
  await expect(track.locator("progress, output")).toHaveCount(0);
  await expect(pin).toHaveAttribute("data-pose", "assembled");
  const directory = page.locator(".dashboard .directory h2");
  expect(await directory.evaluate(el => el.getBoundingClientRect().top -
    document.querySelector(".assembly-pin")!.getBoundingClientRect().bottom)).toBeLessThan(40);
  await scrollAssembly(track, .44);
  await expect(pin).toHaveAttribute("data-pose", "axial");
  await expect(pin).toHaveAttribute("data-renderer", "sequence");
  const tile = () => track.locator("canvas").evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const initial = await tile();
  await scrollAssembly(track, .46);
  await expect.poll(async () => (await tile()) !== initial).toBe(true);
  await scrollAssembly(track, 1.1);
  await expect(pin).toHaveAttribute("data-pose", "radial");
  await expect(track.getByText("展开 · 看清两级轮系")).toBeVisible();
  await scrollAssembly(track, 0);
  await expect(pin).toHaveAttribute("data-pose", "assembled");
  // Chromium can combine opposite keyboard scrolls before PageDown has landed.
  // Test the two native scrolls separately. The abrupt reversal is exercised above.
  const landed = page.evaluate(() => new Promise<void>(resolve => {
    window.addEventListener("scrollend", () => resolve(), { once: true });
  }));
  await page.keyboard.press("PageDown");
  await expect(pin).toHaveAttribute("data-pose", "radial");
  await landed;
  await page.keyboard.press("Control+Home");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(pin).toHaveAttribute("data-pose", "assembled");
  await expect(track.getByRole("link", { name: "章节目录", exact: true })).toHaveCount(0);
  await directory.scrollIntoViewIfNeeded();
  await expect(directory).toBeInViewport();
  await page.locator(".dashboard .directory").getByRole("link", { name: /读图与运算/ }).click();
  await expect(page.getByRole("heading", { name: "读图与运算", level: 1 })).toBeVisible();
});

test.describe("高像素密度的减速器", () => {
  test.use({ deviceScaleFactor: 2 });

  test("往返拆解只读两张零件贴图，停在中间位置可看高清细节", async ({ page }) => {
    const maps: string[] = [];
    page.on("request", request => {
      const path = new URL(request.url()).pathname;
      if (path.includes("/motion-") && path.endsWith(".webp")) maps.push(path);
    });
    await page.goto("./");
    const track = page.locator(".assembly-story");
    const pin = track.locator(".assembly-pin");
    const canvas = track.locator("canvas");
    for (const t of [.38, .84, .28]) {
      await scrollAssembly(track, t);
      await expect(pin).toHaveAttribute("data-pose", t > .7 ? "radial" : "axial");
      await expect(pin).toHaveAttribute("data-renderer", "sequence");
      await expect.poll(() => canvas.evaluate((el: HTMLCanvasElement) => el.width)).toBeGreaterThanOrEqual(1536);
    }
    await scrollAssembly(track, 0);
    await expect(pin).toHaveAttribute("data-renderer", "poster");
    expect(maps).toHaveLength(2);
    expect(maps).toEqual(expect.arrayContaining([expect.stringContaining("/motion-parts-"), expect.stringContaining("/motion-depth-")]));
    await track.getByRole("button", { name: "局部放大" }).click();
    await expect(track.locator(".loupe span")).toHaveCSS("background-image", /cover-detail-/);
  });
});

test("高清贴图未到时也能连续拆装，补齐后保留当前角度和滚动位置", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/motion-*.webp", async route => {
    await gate;
    await route.continue();
  });
  await page.goto("./", { waitUntil: "domcontentloaded" });
  const track = page.locator(".assembly-story");
  const pin = track.locator(".assembly-pin");
  const canvas = pin.locator(".assembly-window > canvas");
  const width = () => canvas.evaluate((el: HTMLCanvasElement) => el.width);
  // Measure the painted silhouette, not just the scroll-driven caption.
  // Spreading the two stages leaves more empty space in the viewport.
  const coverage = () => canvas.evaluate((el: HTMLCanvasElement) => {
    const {width, height} = el;
    const rgba = el.getContext("2d")!.getImageData(0, 0, width, height).data;
    let count = 0;
    for (let i = 3; i < rgba.length; i += 4) if (rgba[i] > 128) count++;
    return count / (width * height);
  });
  await scrollAssembly(track, .14);
  await expect(canvas).toBeVisible();
  await expect.poll(coverage).toBeGreaterThan(.35);
  await scrollAssembly(track, .78);
  await expect.poll(coverage).toBeLessThan(.30);
  await scrollAssembly(track, .32);
  await expect(pin).toHaveAttribute("data-pose", "axial");
  await expect.poll(coverage).toBeGreaterThan(.37);
  const preview = await coverage();
  const y = await page.evaluate(() => scrollY);
  await expect.poll(width).toBeLessThan(1000);
  release();
  await expect.poll(width).toBeGreaterThanOrEqual(1536);
  await expect(canvas).toBeVisible();
  await expect(pin).toHaveAttribute("data-pose", "axial");
  expect(Math.abs(await coverage() - preview)).toBeLessThan(.04);
  expect(await page.evaluate(() => scrollY)).toBe(y);
});

for (const failure of [false, true]) {
  test("展开图" + (failure ? "下载失败" : "还在下载") + "时保持展开并可反向合拢", async ({ page }) => {
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/planetary-8-*.webp", async route => {
      if (failure) return route.abort();
      await gate;
      await route.continue();
    });
    await page.goto("./");
    const track = page.locator(".assembly-story");
    const pin = track.locator(".assembly-pin");
    const canvas = pin.locator(".assembly-window > canvas");
    const image = pin.locator(".assembly-window img");
    await expect(pin).toHaveAttribute("data-renderer", "poster");
    const requested = page.waitForRequest("**/planetary-8-*.webp");
    await scrollAssembly(track, 1.1);
    await requested;
    await expect(pin).toHaveAttribute("data-pose", "radial");
    // Wait for the full-resolution pass, past the point at which the
    // browser used to show the old cover for an undecoded endpoint.
    await expect.poll(() => canvas.evaluate((el: HTMLCanvasElement) => el.width)).toBeGreaterThanOrEqual(1536);
    await expect(canvas).toBeVisible();
    await expect(image).toHaveCSS("opacity", "0");
    release();
    if (!failure) {
      await expect(pin).toHaveAttribute("data-renderer", "poster");
      await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    }
    await scrollAssembly(track, 0);
    await expect(pin).toHaveAttribute("data-pose", "assembled");
    await expect(image).toHaveAttribute("src", /planetary-0-/);
    await expect(pin).toHaveAttribute("data-renderer", "poster");
  });
}

test("连续拆解帧失效时滚动能看到同一模型的中间姿态与完整爆炸图", async ({ page }) => {
  await page.route("**/motion-*.webp", route => route.abort());
  await page.goto("./");
  const track = page.locator(".assembly-story");
  const image = track.locator(".assembly-window img");
  for (const [t, index] of [[0, 0], [.25, 2], [.5, 4], [.75, 6], [1, 8], [0, 0]]) {
    await scrollAssembly(track, t);
    await expect(image).toHaveAttribute("src", new RegExp("planetary-" + index + "-"));
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThanOrEqual(1536);
  }
  await page.getByRole("link", { name: "开始研读" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("读图与运算");
});

test("减少动态设置以静态图呈现拆合，横屏仍可自然滚向目录", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const models: string[] = [];
  page.on("request", req => { if (req.url().includes("/motion-")) models.push(req.url()); });
  await page.goto("./");
  const track = page.locator(".assembly-story");
  await expect(track.locator(".assembly-pin")).toHaveAttribute("data-pose", "assembled");
  await page.setViewportSize({ width: 844, height: 390 });
  await scrollAssembly(track, .24);
  await expect(track.locator("img")).toHaveAttribute("src", /planetary-0-/);
  await scrollAssembly(track, .76);
  await expect(track.locator("img")).toHaveAttribute("src", /planetary-8-/);
  const rect = await track.locator(".assembly-window").boundingBox();
  expect(rect!.y).toBeGreaterThanOrEqual(0);
  expect(rect!.y + rect!.height).toBeLessThanOrEqual(390);
  expect(models).toEqual([]);
  await page.locator(".directory h2").scrollIntoViewIfNeeded();
  await expect(page.locator(".directory h2")).toBeInViewport();
});
