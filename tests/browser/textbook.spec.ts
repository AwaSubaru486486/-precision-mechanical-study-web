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
  await expect(page.locator(".exercise-copy")).toContainText("水平梁");
  await expect(page.locator(".source")).toContainText("教材第 27 页");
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
  const staticDiagram = page.locator("details").filter({ hasText: "对照静态受力图" });
  await staticDiagram.getByRole("button", { name: /^放大图示/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect(await dialog.getByRole("img").evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await dialog.getByRole("button", { name: "关闭大图" }).click();
  await expect(dialog).not.toBeVisible();
});

test("第一章题干、已知条件和配图在作答前可直接阅读", async ({ page }) => {
  const root = "./#exercise/statics/exercise-";
  for (let number = 1; number <= 11; number++) {
    await page.goto(root + number);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("习题 1-" + number);
    const article = page.getByRole("article");
    await expect(article.locator(".exercise-copy p").first()).toBeVisible();
    await expect(article).not.toContainText("请对照教材");
    await expect(page.locator(".source")).toContainText(
      number <= 7 ? "教材第 26 页" : number === 8 ? "教材第 26–27 页" : "教材第 27 页",
    );
    await expect(article.locator(".katex-error")).toHaveCount(0);
    await expect(article.locator("details[open]")).toHaveCount(0);
    expect(await article.locator(".exercise-statement .equation").evaluateAll(
      formulas => formulas.every(formula => formula.scrollWidth <= formula.clientWidth),
    )).toBe(true);
    if (number >= 3) {
      const zoom = article.getByRole("button", { name: /^放大图示/ });
      await zoom.getByRole("img").evaluate(img => (img as HTMLImageElement).decode());
      await expect(zoom).toBeVisible();
      await zoom.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: "关闭大图" }).click();
    }
    expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("每节可查看重点小结并完成自测", async ({ page }) => {
  await page.goto("./");
  const catalog = await (await page.request.get("catalog.json")).json();
  for (const chapter of catalog.chapters) {
    const data = await (await page.request.get(chapter.file)).json();
    for (const section of data.sections) {
      await page.goto("./#read/" + chapter.id + "/" + section.id);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(section.title);
      await expect(page.locator(".key-idea")).toContainText(section.learning.keyIdea);
      await expect(page.getByRole("region", { name: "本节小结" })).toBeVisible();
      const check = page.getByRole("region", { name: "检验理解" });
      await check.getByRole("button").nth((section.learning.check.correct + 1) % 3).click();
      await expect(check.getByText("再想一想", { exact: true })).toBeVisible();
      await check.getByRole("button").nth(section.learning.check.correct).click();
      await expect(check.getByText("理解正确", { exact: true })).toBeVisible();
      await check.getByRole("button", { name: "重新思考" }).click();
      await expect(check.getByText("理解正确", { exact: true })).toHaveCount(0);
      expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
    }
  }
});

test("从章末复习回看重点、公式和原题，并保留自检入口", async ({ page }) => {
  await page.goto("./#library");
  await page.locator('a[href="#review/statics"]').click();
  await expect(page.getByRole("heading", { name: "章末复习", level: 1 })).toBeVisible();
  const roadmap = page.getByRole("region", { name: "知识脉络" });
  await expect(roadmap.getByRole("link")).toHaveCount(6);
  await expect(page.locator(".review-formulas .katex").first()).toBeVisible();
  await expect(page.locator(".katex-error")).toHaveCount(0);
  const check = page.locator(".chapter-review details").first();
  await check.locator("summary").click();
  await expect(check.locator("p")).toBeVisible();
  await page.locator(".review-method a").first().click();
  await expect(page).toHaveURL(/#exercise\/statics\//);
  await page.goBack();
  await roadmap.getByRole("link").last().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("摩擦");
  await page.getByRole("link", { name: "进入章末复习" }).click();
  await expect(page.getByRole("heading", { name: "章末复习", level: 1 })).toBeVisible();
  await page.goto("./#review/unknown");
  await expect(page.getByRole("heading", { name: "这项内容暂未收录" })).toBeVisible();
});

test("点击小节后焦点跟随标题，上下节可往返，减少动态时直接呈现", async ({ page }) => {
  await page.goto("./#library");
  await page.locator('a[href="#read/statics/rigid-body"]').press("Enter");
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText("刚体的概念");
  await expect(title).toBeFocused();
  await page.getByRole("link", { name: /^下一节/ }).click();
  await expect(title).toHaveText("力的性质");
  await expect(page.locator(".route-content")).toHaveAttribute("data-entry", "next");
  await page.goBack();
  await expect(title).toBeFocused();
  await expect(page.locator(".route-content")).toHaveAttribute("data-entry", "previous");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("link", { name: /^下一节/ }).click();
  await expect(title).toHaveText("力的性质");
  await expect(page.locator("article")).toHaveCSS("animation-name", "none");
});

test("从主导航到目录再到正文，标题跨页移动且读入章节时保留目录", async ({ page }) => {
  await page.goto("./");
  const animation = () => page.locator("h1 .route-title").evaluate(el =>
    el.getAnimations().some(a => a.id === "directory-title-arrives"));
  await page.getByRole("navigation", { name: "主导航" }).getByText("章节目录").click();
  await expect(page.locator(".listing h1")).toHaveText("章节目录");
  expect(await animation()).toBe(true);
  let resume!: () => void;
  const gate = new Promise<void>(resolve => { resume = resolve; });
  await page.route("**/chapters/statics.json", async route => { await gate; await route.continue(); });
  const enter = page.locator('a[href="#read/statics/rigid-body"]');
  await enter.click();
  await expect(enter).toHaveAttribute("data-opening", "");
  await expect(page.locator(".listing h1")).toBeVisible();
  resume();
  await expect(page.locator(".reading h1")).toHaveText("刚体的概念");
  expect(await animation()).toBe(true);
});

test("从拆解后的首页目录进入正文，滚回页首不会触发已卸载的动画", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("./");
  const directory = page.locator(".dashboard .directory");
  await directory.scrollIntoViewIfNeeded();
  await expect(page.locator(".assembly-pin")).toHaveAttribute("data-pose", "radial");
  await directory.getByRole("link", { name: /刚体的概念/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("刚体的概念");
  await page.getByRole("navigation", { name: "主导航" }).getByText("章节目录").click();
  await expect(page.locator(".listing h1")).toHaveText("章节目录");
  expect(errors).toEqual([]);
});

test("查看行星轮与两级减速传动，输入 16 圈后输出 1 圈", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.getByRole("button", { name: "行星轮" }).click();
  await expect(page.getByText(/它们一边自转/)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "传动演示" }).click();
  const drive = page.getByRole("dialog", { name: "两级传动演示" });
  const step = drive.getByRole("button", { name: "转到下一整圈" });
  for (let i = 0; i < 16; i++) await step.click();
  await expect(drive.locator("b")).toHaveText(["16.00", "4.00", "1.00"]);
  await drive.getByRole("button", { name: "复位" }).click();
  await expect(drive.locator("b")).toHaveText(["0.00", "0.00", "0.00"]);
  await drive.getByRole("button", { name: "播放" }).click();
  await drive.getByRole("button", { name: "暂停" }).click();
  await page.keyboard.press("Escape");
  await expect(drive).not.toBeVisible();
});

test("检索小节、节内跳读与专注模式，按解题记录找题", async ({ page }, info) => {
  await page.goto("./");
  await page.getByRole("button", { name: "搜索课程" }).click();
  const input = page.getByRole("searchbox");
  await input.fill("零件受力");
  await input.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("零件受力分析与受力图");
  await expect(page.locator("dialog.finder a")).toHaveCount(0);
  const map = page.getByRole("complementary", { name: "本节导览" });
  if (info.project.use.hasTouch) {
    await map.getByRole("combobox").selectOption({label:"亲手把支座换成力"});
  } else {
    await map.getByRole("button", { name: /亲手把支座换成力/ }).click();
  }
  await expect(page.getByRole("heading", { name: "亲手把支座换成力" })).toBeInViewport();
  await map.getByRole("button", { name: "专注阅读" }).click();
  await map.getByRole("button", { name: "退出专注" }).click();
  await page.getByRole("link", { name: "习题册", exact:true }).click();
  await page.getByRole("button", { name: /已有记录/ }).click();
  await expect(page.getByRole("status")).toContainText("还没有解题记录");
  await page.getByRole("button", { name: /全部/ }).click();
  await page.locator('.sheet a[href="#exercise/statics/exercise-9"]').click();
  await page.getByRole("textbox", { name: "我的解题记录" }).fill("铰链反力");
  await page.getByRole("link", { name: "下一题" }).click();
  await expect(page.getByRole("heading", {level:1})).toHaveText("习题 1-10");
  await page.getByRole("link", { name: "返回习题册" }).click();
  await page.getByRole("button", { name: /已有记录/ }).click();
  await expect(page.locator(".sheet .entry")).toHaveCount(1);
  await expect(page.locator(".sheet .entry")).toContainText("习题 1-9");
});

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
  await expect(page.locator(".workbook .entry")).toHaveCount(11);
  expect(errors).toEqual([]);
});

test("目录对齐模型与线稿，支持点按、拖动和键盘", async ({ page }) => {
  await page.goto("./#library");
  const plate = page.getByRole("button", { name: /丝杠滑台，切换/ });
  await plate.scrollIntoViewIfNeeded();
  await page.locator(".plate-art").first().locator("img").evaluateAll(images => Promise.all(images.map(i => (i as HTMLImageElement).decode())));
  await plate.click();
  await expect(plate).toContainText("看实物");
  await plate.press("Enter");
  await expect(plate).toContainText("看线稿");
  const box = (await plate.boundingBox())!;
  await page.mouse.move(box.x + box.width * .7, box.y + box.height/2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .3, box.y + box.height/2, { steps: 6 });
  await page.mouse.up();
  await expect(plate).toContainText("看实物");
  const percent = parseFloat(await plate.locator("i").evaluate(i => i.style.left));
  expect(Math.abs(percent - 30)).toBeLessThan(2);
});

test("标题图以教材算例检验跨中与端点反力、静摩擦上限和位移误差", async ({ page }, info) => {
  await page.goto("./#read/statics/equilibrium");
  const diagram = page.getByRole("group", { name: "动手验证" });
  const load = diagram.getByRole("slider");
  const reactions = diagram.locator(".reaction-value");
  await expect(reactions).toHaveText(["80 N","40 N"]);
  await diagram.scrollIntoViewIfNeeded();
  if (info.project.use.hasTouch) await diagram.tap();
  else await diagram.click();
  await expect(reactions).toHaveText(["60 N","60 N"]);
  await load.press("End");
  await expect(reactions).toHaveText(["0 N","120 N"]);
  await load.press("Home");
  await expect(reactions).toHaveText(["120 N","0 N"]);
  await page.goto("./#read/statics/friction");
  await expect(diagram).toContainText("25.88 N");
  await expect(diagram).toContainText("28.98 N");
  await expect(diagram).toContainText("能静止");
  await load.press("End");
  await expect(diagram).toContainText("将下滑");
  await page.goto("./#read/introduction/requirements");
  await expect(diagram).toContainText("9.992 mm");
  await expect(diagram).toContainText("-8 μm");
});

test("对照表与章末公式可逐条默记并恢复原文", async ({ page }) => {
  for (const [path, selector, action] of [
    ["read/statics/free-body",".concept-comparison","遮住右栏"],
    ["review/statics",".review-formulas","遮住公式"],
  ]) {
    await page.goto("./#"+path);
    const section=page.locator(selector);
    const rows=section.locator(".recall-line");
    await page.getByRole("button", {name:action}).click();
    await expect(rows.first().locator("div").first()).toBeHidden();
    await rows.first().getByRole("button").click();
    await expect(rows.first().locator("div").first()).toBeVisible();
    await expect(rows.last().locator("div").first()).toBeHidden();
    await page.getByRole("button", {name:"全部显示"}).click();
    await expect(rows).toHaveCount(0);
    await expect(section).toBeVisible();
  }
});

test("在题图上画力与笔记，重载后可看原图、撤销且不会串题", async ({ page }) => {
  const page9="./#exercise/statics/exercise-9";
  const open=page.getByRole("button", {name:/^放大图示/});
  const dialog=page.getByRole("dialog");
  const strokes=dialog.locator("polyline");
  await page.goto(page9);
  await open.click();
  const drawing=dialog.locator(".ink-paper svg");
  const box=(await drawing.boundingBox())!;
  const draw=async (start:number,end:number)=>{
    await page.mouse.move(box.x+box.width*start,box.y+box.height*.45);
    await page.mouse.down();
    await page.mouse.move(box.x+box.width*end,box.y+box.height*.81,{steps:8});
    await page.mouse.up();
  };
  await draw(.3,.3);
  await expect(strokes).toHaveCount(1);
  await dialog.getByRole("button",{name:"放大两倍"}).click();
  await expect.poll(async()=> (await drawing.boundingBox())!.width).toBeGreaterThan(box.width*1.9);
  await expect(strokes).toHaveCount(1);
  await dialog.getByRole("button",{name:"恢复大小"}).click();
  await dialog.getByRole("button",{name:"画笔"}).click();
  await draw(.14,.72);
  await expect(strokes).toHaveCount(2);
  await page.reload();
  await open.click();
  await expect(strokes).toHaveCount(2);
  await dialog.getByRole("button",{name:"原图"}).click();
  await expect(strokes).toHaveCount(0);
  await dialog.getByRole("button",{name:"标记"}).click();
  await dialog.getByRole("button",{name:"撤销"}).click();
  await expect(strokes).toHaveCount(1);
  await page.goto("./#exercise/statics/exercise-10");
  await expect(page.locator("h1")).toHaveText("习题 1-10");
  await open.click();
  await expect(strokes).toHaveCount(0);
});

test("习题册可把题干与配图并排展开，并保留题号筛选", async ({ page }) => {
  await page.goto("./#exercises");
  const row=page.locator('.sheet a[href="#exercise/statics/exercise-9"]');
  await expect(row.getByRole("img")).toBeVisible();
  await page.getByRole("button",{name:"展开题干"}).click();
  await expect(row.locator("p")).toContainText("水平梁");
  await expect(row.getByRole("img")).toBeVisible();
  await page.getByRole("button",{name:/待作答/}).click();
  await expect(row.locator(".katex").first()).toBeVisible();
  expect(await page.evaluate(()=>document.body.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole("button",{name:"按图浏览"}).click();
  await expect(row.locator("p")).toHaveCount(0);
});

test("简支梁从目录进入演示，暂停、跳步、回滚和进入研读", async ({ page }) => {
  await page.goto("./#library");
  const model = page.getByRole("link", { name: /^演示简支梁/ });
  await model.scrollIntoViewIfNeeded();
  const original = await page.evaluate(() => scrollY);
  await model.click();
  const step = page.locator(".studio-steps [aria-current]");
  await expect(step).toHaveAccessibleName("观察整机");
  await page.getByRole("button", {name:"自动演示"}).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(20);
  await page.getByRole("button", {name:"暂停演示"}).click();
  const paused = await page.evaluate(() => scrollY);
  await page.waitForTimeout(180);
  expect(await page.evaluate(() => scrollY)).toBe(paused);
  await page.getByRole("button", { name:"检查平衡" }).click();
  await expect(step).toHaveAccessibleName("检查平衡");
  await page.getByRole("button", { name:"上一步" }).click();
  await expect(step).toHaveAccessibleName("对 A 取矩");
  await page.getByRole("link", {name:"返回章节目录"}).click();
  await expect(model).toBeInViewport();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(original,0);
  await model.click();
  await page.getByRole("link", {name:"进入研读"}).click();
  await expect(page).toHaveURL(/#read\/statics\/equilibrium$/);
  await expect(page.locator(".reaction-value")).toHaveText(["80 N","40 N"]);
});

test("减少动态时滑台可逐步读出指令和误差，手动滚回起点", async ({ page }) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("./#lab/introduction");
  await page.getByRole("button", {name:"核对误差"}).click();
  await expect(page.locator(".step-narrative")).toContainText("8 μm");
  await page.evaluate(() => scrollTo(0,0));
  await expect(page.locator(".step-narrative")).toContainText("观察整机");
});

test("点选力矩符号，改变力或垂距后推导与等效作用线一起变化", async ({ page }) => {
  await page.goto("./#read/statics/force-system");
  const bench = page.getByRole("region",{name:"力矩实验"});
  await expect(bench.locator("output")).toContainText("−12.0 N·m");
  await bench.locator("summary").click();
  await expect(bench.locator("ol")).toContainText("0.175 m");
  await bench.getByRole("slider",{ name:"力臂厘米数" }).press("Home");
  await bench.getByRole("button",{ name:"力矩 M" }).click();
  await expect(bench.locator("output")).toContainText("0.0 N·m");
  await expect(bench.locator("p")).toContainText("作用线穿过 O");
  await expect(bench.locator("ol")).toContainText("-0.125 m");
  await bench.getByRole("button",{name:"复位"}).click();
  await bench.getByRole("slider",{ name:"力的大小" }).press("End");
  await expect(bench.locator("output")).toContainText("−30.0 N·m");
  await expect(bench.locator("ol")).toContainText("0.25 m");
});

test("先预测再验证，拖动后继续用当前图的数值验算", async ({page})=>{
  await page.goto("./#read/statics/equilibrium");
  const forecast=page.getByRole("region",{name:"先猜再验证"});
  const verify=forecast.getByRole("button",{name:"验证"});
  await expect(verify).toBeDisabled();
  await forecast.getByRole("button",{name:"A 端"}).click();
  await expect(page.locator(".reaction-value")).toHaveText(["80 N","40 N"]);
  await verify.click();
  await expect(page.locator(".reaction-value")).toHaveText(["20 N","100 N"]);
  await expect(forecast.getByRole("status")).toContainText("再看一眼");
  await page.getByRole("slider",{name:"移动载荷",exact:true}).press("End");
  await expect(forecast).toContainText("120 × 6.0 ÷ 6 = 120 N");
  await forecast.getByRole("button",{name:"再试一次"}).click();
  await expect(page.locator(".reaction-value")).toHaveText(["80 N","40 N"]);
});

test("考前速览随章节调整栏目，切换表盘、默记公式、按题型回到原题",async({page})=>{
  await page.goto("./#cram/statics");
  const tabs=page.getByRole("navigation",{name:"速览栏目"});
  await expect(tabs.getByRole("link")).toHaveCount(5);
  const dial=page.getByRole("button",{name:/切换速览栏目/});
  await dial.click();
  await expect(page).toHaveURL(/cram\/statics\/formulas$/);
  await page.getByRole("button",{name:"遮住公式"}).click();
  await page.getByRole("button",{name:"揭开力对点的矩"}).click();
  await expect(page.getByRole("button",{name:"重新遮住力对点的矩"})).toBeVisible();
  await page.getByLabel("选择速览章节").selectOption("introduction");
  await expect(tabs.getByRole("link")).toHaveCount(3);
  await page.getByLabel("选择速览章节").selectOption("statics");
  await tabs.getByText("题型").click();
  await page.locator(".review-method a").first().click();
  await expect(page).toHaveURL(/#exercise\/statics\/exercise-1$/);
});

test("自测错项、手动错题和笔记可从我的速览回看，订正后不丢笔记",async({page})=>{
  await page.goto("./#read/statics/equilibrium");
  const catalog=await (await page.request.get("catalog.json")).json();
  const data=await (await page.request.get(catalog.chapters.find((c:{id:string})=>c.id==="statics").file)).json();
  const correct=data.sections.find((s:{id:string})=>s.id==="equilibrium").learning.check.correct;
  await page.locator(".lesson-notes summary").click();
  await page.getByLabel("小节笔记").fill("对 A 取矩");
  const choices=page.locator(".check-options button");
  await choices.nth((correct+1)%3).click();
  await expect(page.locator(".flagged")).toBeVisible();
  await page.goto("./#exercise/statics/exercise-9");
  await page.getByRole("button",{name:"加入错题"}).click();
  await page.getByLabel("我的解题记录").fill("先画自由体");
  await page.reload();
  await page.getByRole("link",{name:"考前速览"}).click();
  await page.getByRole("link",{name:"我的",exact:true}).click();
  await expect(page.locator(".personal h2").first()).toHaveText("待订正 2");
  await expect(page.locator(".personal")).toContainText("先画自由体");
  await page.locator('[data-bookmark="check"]').click();
  await expect(page.locator(".lesson-check")).toBeInViewport();
  await choices.nth(correct).click();
  await page.goto("./#cram/statics/mine");
  await expect(page.locator(".personal h2").first()).toHaveText("待订正 1");
  await page.locator('[data-bookmark="note"]').click();
  await expect(page.getByLabel("小节笔记")).toHaveValue("对 A 取矩");
  await expect(page.getByLabel("小节笔记")).toBeInViewport();
});

test("手机从标题横滑翻节，双指缩放题图不会误画，退出后能立即再开",async({page},info)=>{
  test.skip(!info.project.use.hasTouch,"仅触屏使用手势");
  await page.goto("./#read/statics/force-system");
  const cdp=await page.context().newCDPSession(page);
  const touch=(type:"touchStart"|"touchMove"|"touchEnd",points:number[][])=>
    cdp.send("Input.dispatchTouchEvent",{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
  const intro=await page.locator(".paper-intro").boundingBox();
  const y=intro!.y+64;
  await touch("touchStart",[[280,y]]);
  await touch("touchMove",[[195,y]]);
  await touch("touchMove",[[123,y]]);
  await touch("touchEnd",[]);
  await expect(page).toHaveURL(/read\/statics\/free-body$/);
  await page.goto("./#exercise/statics/exercise-9");
  const open=page.getByRole("button",{name:/^放大图示/});
  await open.click();
  const surface=page.locator(".drawing-dialog[open] .ink-paper svg");
  const original=(await surface.boundingBox())!;
  const middle=original.y+original.height/2;
  await touch("touchStart",[[152,middle],[232,middle]]);
  await touch("touchMove",[[102,middle],[282,middle]]);
  await touch("touchEnd",[]);
  await expect.poll(async()=> (await surface.boundingBox())!.width).toBeGreaterThan(original.width*1.65);
  await expect(surface.locator("polyline")).toHaveCount(0);
  await page.getByRole("button",{name:"恢复大小"}).click();
  await page.keyboard.press("Escape");
  await expect(surface).toHaveCount(0);
  await open.click();
  await expect(surface).toBeVisible();
});

test("真实移动视口切换线稿、目录与演示时没有被撑宽，转场按时完成",async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  try {
    await page.addInitScript(()=>{
      const start=document.startViewTransition?.bind(document);
      if(!start)return;
      document.startViewTransition=(callback)=>{
        const transition=start(callback);
        transition.ready.then(()=>document.body.dataset.transition="ready",()=>document.body.dataset.transition="cancel");
        return transition;
      };
    });
    await page.goto("./#library");
    const plate=page.getByRole("button",{name:/丝杠滑台，切换/});
    await expect(plate).toBeVisible();
    const width=()=>page.evaluate(()=>Math.max(innerWidth,document.body.scrollWidth));
    expect(await width()).toBe(390);
    await plate.tap();
    await page.waitForTimeout(90);
    expect(await width()).toBe(390);
    await page.getByRole("link",{name:/^演示丝杠/}).tap();
    await expect(page.locator("body")).toHaveAttribute("data-transition","ready");
    await expect(page.locator(".studio")).toBeVisible();
    expect(await width()).toBe(390);
  }finally{
    await page.close();
  }
});

test("首页同视角切换轮系与线稿，局部放大后仍能滚动拆解", async ({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("./");
  const cover = page.locator(".assembly-pin");
  const switchView = (name:string) => cover.getByRole("button",{name,exact:true});
  await switchView("轮系").click();
  await expect(cover.getByText(/浅色轮廓标出/)).toBeVisible();
  await expect(cover.locator(".inspection-pass span")).toHaveCount(2);
  await expect(switchView("行星轮")).not.toBeVisible();
  await switchView("线稿").click();
  await expect(cover.locator(".inspection-pass span")).toHaveCount(1);
  await expect(switchView("行星轮")).toBeVisible();
  const zoom = switchView("局部放大");
  await zoom.click();
  const lens = cover.locator(".loupe");
  await expect(lens).toBeVisible();
  await zoom.press("ArrowRight");
  await expect(lens).toHaveAttribute("style", /--x: 50%/);
  await zoom.press("Escape");
  await expect(lens).toHaveCount(0);
  await switchView("滚动拆解").click();
  await expect(cover).toHaveAttribute("data-pose","radial");
  await expect(switchView("装配")).toHaveAttribute("aria-pressed","true");
  await expect(cover.locator(".inspection-pass")).toHaveCount(0);
});

test("拨动输入轮、拖动刻度和键盘步进保持两级减速比", async ({page})=>{
  await page.goto("./");
  await page.getByRole("button",{name:"传动演示"}).click();
  const dial = page.getByRole("slider",{name:"输入轴圈数"});
  const values = page.locator(".drive-values b");
  await dial.click();
  await expect(values).toHaveText(["8.00","2.00","0.50"]);
  const wheel = (await page.locator(".hand-wheel").boundingBox())!;
  const {x,y,width,height} = wheel;
  await page.mouse.move(x+width*.8, y+height/2);
  await page.mouse.down();
  await page.mouse.move(x+width*.5, y+height*.8,{steps:6});
  await page.mouse.up();
  await expect(values).toHaveText(["8.25","2.06","0.52"]);
  await dial.press("End");
  await expect(values).toHaveText(["16.00","4.00","1.00"]);
  await dial.press("Home");
  await expect(values).toHaveText(["0.00","0.00","0.00"]);
});

test("原理实验定格旧受力图，交换读数后可以继续调节并清除", async ({page})=>{
  await page.goto("./#read/statics/equilibrium");
  const live=page.getByRole("group",{name:"动手验证"});
  const trace=page.getByRole("group",{name:"定格读数"});
  await page.getByRole("button",{name:"定格对照"}).click();
  await expect(trace).toContainText("80 N");
  const swap=page.getByRole("button",{name:"交换读数"});
  await expect(swap).toBeDisabled();
  await live.getByRole("slider").press("End");
  await expect(live.locator(".reaction-value")).toHaveText(["0 N","120 N"]);
  await expect(trace).toContainText("80 N");
  await swap.click();
  await expect(trace).toContainText("120 N");
  await expect(live.locator(".reaction-value")).toHaveText(["80 N","40 N"]);
  await page.getByRole("button",{name:"退出对照"}).click();
  await expect(trace).toHaveCount(0);
  await expect(live.getByRole("slider")).toHaveValue("2");
});

test("本章快测沿用小节题，错题可单独重练并同步订正记录", async ({page})=>{
  await page.goto("./#cram/introduction");
  const catalog = await (await page.request.get("catalog.json")).json();
  const data = await (await page.request.get(catalog.chapters.find((c:{id:string})=>c.id==="introduction").file)).json();
  await page.getByRole("button",{name:/本章快测/}).click();
  const quiz = page.getByRole("dialog",{name:"本章快测"});
  const options = quiz.locator(".check-options button");
  for (const [i,section] of data.sections.entries()) {
    const check = section.learning.check;
    await expect(quiz.getByRole("heading")).toHaveText(check.question);
    await options.nth(i===0 ? (check.correct+1) % check.options.length : check.correct).click();
    await expect(options.first()).toBeDisabled();
    await expect(quiz.locator(".round-feedback")).toContainText(check.explanation);
    await quiz.getByRole("button",{name:i===data.sections.length-1?"查看结果":"下一题"}).click();
  }
  await expect(quiz.getByRole("heading")).toHaveText("本轮答对 2 / 3 题");
  await expect(quiz.locator(".round-end > a")).toHaveCount(1);
  await quiz.locator(".round-end > a").click();
  await page.getByRole("link",{name:"返回快测结果"}).click();
  await expect(quiz.getByRole("heading")).toHaveText("本轮答对 2 / 3 题");
  await quiz.getByRole("button",{name:"只练错题"}).click();
  await expect(quiz.getByRole("heading")).toHaveText(data.sections[0].learning.check.question);
  await page.keyboard.press(String.fromCharCode(65+data.sections[0].learning.check.correct));
  await quiz.getByRole("link",{name:"回看本节"}).click();
  await page.getByRole("link",{name:/返回快测.*1.*1/}).click();
  await expect(quiz.locator(".round-index")).toContainText("01 / 01");
  await quiz.getByRole("button",{name:"查看结果"}).click();
  await expect(quiz).toContainText("本轮全部答对");
  await page.keyboard.press("Escape");
  await expect(quiz).not.toBeVisible();
  await page.getByRole("button",{name:/本章快测/}).click();
  await options.nth((data.sections[0].learning.check.correct+1) % 3).click();
  await quiz.getByRole("button",{name:"关闭快测"}).click();
  await page.reload();
  await page.getByRole("link",{name:"我的",exact:true}).click();
  await expect(page.locator('[data-bookmark="check"]')).toHaveCount(1);
  await expect(page.locator('[data-bookmark="check"]')).toContainText(data.sections[0].title);
});

test("封面与目录无需公式库，进入正文后才加载公式并保留可读数学标记", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", request => {
    if (/\/assets\/katex-.*\.js$/i.test(request.url())) requests.push(request.url());
  });
  await page.goto("./");
  await page.getByRole("link", { name: "章节目录", exact: true }).click();
  await expect(page.locator(".listing h1")).toHaveText("章节目录");
  expect(requests).toHaveLength(0);
  await page.locator('a[href="#read/statics/equilibrium"]').click();
  await expect(page.locator("main math").first()).toBeAttached();
  expect(requests).toHaveLength(1);
});

test("同一帧内连续拨动输入轮也能累计整圈，转轴与齿轮中心重合", async ({page}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.getByRole("button", {name:"传动演示"}).click();
  const gear = page.locator(".hand-wheel svg");
  const {x,y,width} = (await gear.boundingBox())!;
  await page.mouse.move(x + width * .8, y + width / 2);
  await gear.evaluate(el => {
    window.addEventListener("pointerdown", event => {
      const box = el.getBoundingClientRect();
      for (const [x,y] of [[.5,.8],[.2,.5],[.5,.2],[.8,.5]]) {
        el.dispatchEvent(new PointerEvent("pointermove", {
          bubbles:true, isPrimary:true, pointerId:event.pointerId, buttons:1,
          clientX:box.left + box.width*x, clientY:box.top + box.height*y,
        }));
      }
    }, {once:true});
  });
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.locator(".drive-values b")).toHaveText(["1.00","0.25","0.06"]);
});

test("速览、正文、习题册共用章节，浏览同一章只需要一次下载", async ({page}) => {
  let requests = 0;
  await page.route("**/chapters/statics.json", route => {
    requests++;
    return route.continue();
  });
  await page.goto("./#cram/statics");
  await page.locator('.cram-focus a[href="#read/statics/rigid-body"]').click();
  await expect(page.locator(".reading h1")).toHaveText("刚体的概念");
  await page.getByRole("link", { name: "习题册", exact: true }).click();
  await expect(page.locator(".sheet img").first()).toBeAttached();
  expect(requests).toBe(1);
});

test("全书习题册只下载靠近视窗的章节，预览失败后能就地重试", async ({page}) => {
  const downloads: string[] = [];
  await page.route("**/catalog.json", async route => {
    const catalog = await (await route.fetch()).json();
    const chapter = catalog.chapters.find((c: {id:string}) => c.id === "statics");
    catalog.chapters = Array.from({length: 8}, (_,i) => ({
      ...chapter, number:i+1, id:"part-"+i, file:"chapters/part-"+i+".json",
    }));
    await route.fulfill({json:catalog});
  });
  await page.route("**/chapters/part-*.json", async route => {
    const url = route.request().url();
    const id = url.split("/").pop()!.split(".")[0];
    downloads.push(id);
    if (downloads.length === 1) return route.fulfill({status:503});
    const original = await (await route.fetch({url: new URL("statics.json", url).href})).json();
    await route.fulfill({json:{...original, id, number:Number(id.split("-")[1])+1}});
  });
  await page.goto("./#exercises");
  const first = page.locator(".sheet").first();
  await first.getByRole("button", {name:"重新读取"}).click();
  await expect(first.locator("img").first()).toBeAttached();
  expect(downloads).toEqual(["part-0", "part-0"]);
  const last = page.locator(".sheet").last();
  await last.scrollIntoViewIfNeeded();
  await expect(last.locator("img").first()).toBeAttached();
  expect(downloads).toContain("part-7");
});

test("打开两个标签页交替写笔记和习题记录，互相可见且刷新后均保留", async ({page, context}) => {
  await page.goto("./#read/statics/rigid-body");
  await page.locator(".lesson-notes summary").click();
  const other = await context.newPage();
  await other.goto("./#exercise/statics/exercise-9");
  const draft = other.getByRole("textbox", {name:"我的解题记录"});
  await expect(draft).toBeVisible();
  await page.getByLabel("小节笔记").fill("考虑刚体假设");
  await other.getByRole("button", {name:"学习记录"}).click();
  await expect(other.getByRole("dialog").getByText("刚体的概念")).toBeVisible();
  await other.keyboard.press("Escape");
  await draft.fill("先取矩");
  await page.getByRole("button", {name:"标记本节已学完"}).click();
  await other.reload();
  await expect(draft).toHaveValue("先取矩");
  await page.reload();
  await page.locator(".lesson-notes summary").click();
  await expect(page.getByLabel("小节笔记")).toHaveValue("考虑刚体假设");
});

test("快测回看正文后可原题续答，浏览器后退也会恢复答案，显式关闭才重开", async ({page}) => {
  await page.goto("./#cram/statics/checks");
  const start = page.getByRole("button",{name:/本章快测/});
  const quiz = page.getByRole("dialog",{name:"本章快测"});
  await start.click();
  await quiz.getByRole("heading").press("A");
  await quiz.getByRole("button",{name:"下一题"}).click();
  await quiz.getByRole("heading").press("B");
  const feedback = await quiz.locator(".round-feedback").innerText();
  const read = quiz.getByRole("link",{name:"回看本节"});
  await read.click();
  await expect(page.locator(".reading h1")).toHaveText("力的性质");
  const resume = page.getByRole("link",{name:/返回快测.*2.*6/});
  await expect(resume).toBeVisible();
  await page.goBack();
  await expect(quiz.locator(".round-index")).toContainText("02 / 06");
  await expect(quiz.locator(".round-feedback")).toHaveText(feedback, {useInnerText:true});
  await read.click();
  await resume.click();
  await expect(page).toHaveURL(/#cram\/statics\/checks$/);
  await expect(quiz.getByRole("button",{name:"下一题"})).toBeFocused();
  await quiz.getByRole("button",{name:"下一题"}).click();
  await expect(quiz.locator(".round-index")).toContainText("03 / 06");
  await page.keyboard.press("Escape");
  await start.click();
  await expect(quiz.locator(".round-index")).toContainText("01 / 06");
});

test("验证后交换简支梁定格，区分预测位置与当前验算位置", async ({page}) => {
  await page.goto("./#read/statics/equilibrium");
  await page.getByRole("button",{name:"定格对照"}).click();
  await page.getByRole("button",{name:"B 端"}).click();
  await page.getByRole("button",{name:"验证", exact:true}).click();
  const forecast = page.getByRole("region",{name:"先猜再验证"});
  await expect(forecast).toContainText("预测结果 · 距 A 5.0 m");
  await page.getByRole("button",{name:"交换读数"}).click();
  await expect(page.getByRole("group",{name:"定格读数"})).toContainText("5.0 m");
  await expect(page.locator(".experiment-line output")).toContainText("当前");
  await expect(forecast).toContainText("预测结果 · 距 A 5.0 m");
  await expect(forecast).toContainText("随图验算 · 距 A 2.0 m");
  await expect(forecast).toContainText("120 × 2.0 ÷ 6 = 40 N");
});

test("目录缺项和缓存串章可重试，错误页面不会成为继续学习的位置", async ({page}) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/catalog.json", route => route.fulfill({json:{version:1, chapters:[{}]}}), { times:1 });
  await page.goto("./");
  await expect(page.locator("main h1")).toHaveText("课程文件读取失败");
  await page.getByRole("button", {name:"重新读取"}).click();
  await page.getByRole("link",{name:"开始研读"}).click();
  await expect(page.locator(".reading h1")).toHaveText("精密机械设计课程的地位和作用");
  await page.route("**/chapters/statics.json", async route => {
    const json = await (await route.fetch()).json();
    await route.fulfill({json:{...json, id:"another-chapter"}});
  }, { times:1 });
  await page.getByRole("link", {name:"章节目录",exact:true}).click();
  await page.locator('a[href="#read/statics/rigid-body"]').click();
  await expect(page.locator("main h1")).toHaveText("课程文件读取失败");
  await page.getByRole("link", {name:"学习总览"}).click();
  await expect(page.getByRole("link", {name:"继续学习"})).toHaveAttribute("href","#read/introduction/purpose");
  await page.locator('a[href="#read/statics/rigid-body"]').click();
  await expect(page.locator(".reading h1")).toHaveText("刚体的概念");
  expect(errors).toEqual([]);
});

test("新章有很多小节但没有配套实验时，长目录不撑宽页面且标题用满版心", async ({page}, info) => {
  await page.setViewportSize({width:info.project.use.hasTouch ? 360 : 1024, height:800});
  const sections = Array.from({length:24}, (_,i) => ({id:"unit-"+i, title:"测试小节 "+(i+1)}));
  const chapter = {id:"long", editionId:"edition", number:10, title:"测试长章", sections, questions:[]};
  await page.route("**/catalog.json", route => route.fulfill({json:{
    version:1, title:"测试", editions:[{id:"edition",title:"示例",edition:"第 1 版"}],
    chapters:[{...chapter,file:"chapters/long.json"}],
  }}));
  await page.route("**/chapters/long.json", route => route.fulfill({json:{
    version:1, ...chapter, sections:sections.map(s=>({...s, blocks:[{type:"text",text:"示例正文"}]})),
  }}));
  await page.goto("./#read/long/unit-17");
  await expect(page.locator(".reading h1")).toHaveText("测试小节 18");
  await expect(page.locator(".paper-title")).not.toHaveText("");
  expect(await page.locator(".paper-intro").evaluate(el =>
    el.clientWidth / el.parentElement!.clientWidth)).toBeGreaterThan(.95);
  expect(await page.evaluate(()=>document.body.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("combobox", {name:"切换小节"}).selectOption("read/long/unit-23");
  await expect(page.locator(".reading h1")).toHaveText("测试小节 24");
  await expect(page.getByRole("link",{name:/下一节/})).toHaveCount(0);
});

test("直接访问复习或正文网址时，导航与演示入口无需先访问其他页面", async ({page}) => {
  await page.goto("./#review/statics");
  await expect(page.locator(".review-jump")).toHaveCSS("justify-content", "space-between");
  await page.goto("./#read/statics/equilibrium");
  const demo = page.locator(".reading").getByRole("link", { name:/简支梁演示/ });
  await expect(demo).toHaveCSS("display", "flex");
  expect((await demo.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});
