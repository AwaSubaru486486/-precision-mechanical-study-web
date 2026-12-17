import { expect, test } from "@playwright/test";

test("开屏等全部图层解码后显影，落位与首页模型重合，同一会话仅按需重播", async ({ page }) => {
  await page.emulateMedia({ colorScheme:"dark", reducedMotion:"no-preference" });
  let release!: () => void;
  const detail = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/cover-detail-*.webp", async route => { await detail; await route.continue(); });
  await page.goto("./#home", {waitUntil:"domcontentloaded"});
  const opening = page.locator(".opening");
  await expect(page.locator("html")).toHaveAttribute("data-theme","dark");
  await expect(opening.locator(".opening-drawing img")).toHaveAttribute("src", /drawing-/);
  await expect(opening.locator(".opening-train")).toHaveAttribute("src", /train-/);
  await expect(opening.locator(".opening-light")).toHaveCount(6);
  await expect(opening.locator(".opening-credit")).toContainText("87");
  await expect(opening).toHaveAttribute("data-stage","scan");
  await expect(page.getByText("正在读取课程…")).toHaveCount(0);
  // Freeze only these two acts to measure the final pose even on a busy runner.
  const pause = await page.addStyleTag({ content:`
    .opening[data-stage=metal] .opening-scan, .opening[data-stage=handoff] .opening-flight {
      animation-play-state:paused !important;
    }` });
  release();
  await expect(opening).toHaveAttribute("data-stage","metal");
  await expect(opening.locator(".opening-credit")).toContainText("100");
  await opening.locator(".opening-scan").evaluate(el => el.getAnimations()[0].finish());
  await expect(opening).toHaveAttribute("data-stage","handoff");
  const difference = await opening.locator(".opening-flight").evaluate(el => {
    const flight = el.getAnimations()[0];
    flight.currentTime = Number(flight.effect!.getTiming().duration) * .9;
    const a = el.getBoundingClientRect();
    const b = document.querySelector(".assembly-window img")!.getBoundingClientRect();
    return Math.max(Math.abs(a.x-b.x), Math.abs(a.y-b.y), Math.abs(a.width-b.width), Math.abs(a.height-b.height));
  });
  expect(difference).toBeLessThan(.1);
  await pause.evaluate(el => (el as HTMLStyleElement).remove());
  await expect(opening).toHaveCount(0);
  expect(await page.evaluate(() => document.fonts.status)).toBe("loaded");
  const images = page.locator(".assembly-window img, .volume:first-of-type .plate-art img");
  await expect(images).toHaveCount(3);
  expect(await images.evaluateAll(list => list.every(img => (img as HTMLImageElement).naturalWidth > 0))).toBe(true);
  await page.reload();
  await expect(page.locator(".assembly-pin")).toBeVisible();
  await expect(opening).toHaveCount(0);
  await page.getByRole("button", {name:"重播开屏"}).click();
  await expect(opening).toHaveAttribute("data-stage","scan");
  await expect(opening).toHaveCount(0);
  await expect(page.locator(".assembly-pin h1")).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.goto("./?intro");
  await expect(opening).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(opening).toHaveCount(0);
});

test("开屏避开直达链接，减少动效时只等待资源并直接交接", async ({ page }) => {
  await page.emulateMedia({ reducedMotion:"reduce" });
  await page.goto("./?intro#read/statics/equilibrium");
  await expect(page.locator(".reading h1")).toBeVisible();
  const opening = page.locator(".opening");
  await expect(opening).toHaveCount(0);
  let release!: () => void;
  const catalog = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/catalog.json", async route => { await catalog; await route.continue(); });
  await page.goto("./", {waitUntil:"domcontentloaded"});
  await expect(opening).toHaveAttribute("data-stage","scan");
  await expect(opening.locator(".opening-light")).toHaveCount(0);
  expect(await opening.evaluate(el => el.getAnimations({subtree:true}).length)).toBe(0);
  await expect(page.locator(".notice")).toHaveCount(0);
  release();
  await expect(page.locator(".assembly-window img")).toBeVisible();
  await expect(opening).toHaveCount(0);
  await page.locator('.mast a[href="#library"]').click();
  await expect(page.locator(".listing")).toBeVisible();
  await page.goBack();
  await expect(page.locator(".assembly-pin")).toBeVisible();
  await expect(opening).toHaveCount(0);
});

test("解码未完成时不会提前显影，滚动、键盘与跳转都能打断开屏", async ({ page }) => {
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      await decode.call(this);
      if (this.closest(".plate-art")) await new Promise(() => {});
    };
  });
  const opening = page.locator(".opening");
  await page.goto("./?intro#");
  await expect(opening.locator(".opening-credit")).toContainText("87");
  await expect(opening).toHaveAttribute("data-stage","scan");
  await page.evaluate(() => scrollTo(0, 12));
  await expect(opening).toHaveCount(0);
  for (const key of ["Tab", "Control+k"]) {
    await page.reload();
    await expect(opening).toBeVisible();
    await page.keyboard.press(key);
    await expect(opening).toHaveCount(0);
  }
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.reload();
  await expect(opening).toBeVisible();
  await page.evaluate(() => { location.hash = "#library"; });
  await expect(opening).toHaveCount(0);
  await expect(page.locator(".listing")).toBeVisible();
});

test("开屏等待目录超时后可在原页重新读取", async ({ page }) => {
  await page.clock.install();
  let release!: () => void;
  const catalog = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/catalog.json", async route => {
    await catalog;
    await route.abort();
  }, { times:1 });
  await page.goto("./", {waitUntil:"domcontentloaded"});
  const opening = page.locator(".opening");
  await expect(opening).toBeVisible();
  await page.clock.fastForward(8000);
  await expect(opening).toHaveCount(0);
  await page.getByRole("button", {name:"重新读取"}).click();
  release();
  await expect(page.locator(".assembly-pin h1")).toBeVisible();
  await expect(opening).toHaveCount(0);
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

test("缺少视口观察器时目录仍可访问，阅读进度跟随页面且不会写入已学完", async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(window,"IntersectionObserver",{value:undefined}));
  await page.goto("./#library");
  const link = page.locator('a[href="#read/statics/equilibrium"]');
  await expect(link).toHaveCSS("opacity","1");
  const completed = await page.getByRole("progressbar").getAttribute("value");
  await link.click();
  await page.getByRole("button",{name:"专注阅读"}).click();
  const line = page.locator(".reading-line");
  await expect(line).toBeAttached();
  await page.evaluate(async () => { await document.fonts.ready; scrollTo(0, document.body.scrollHeight); });
  await expect.poll(() => line.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(1);
  await page.getByRole("link",{name:"返回章节目录"}).click();
  await expect(line).toHaveCount(0);
  await expect(page.getByRole("progressbar")).toHaveAttribute("value",completed!);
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

test("按住输入轮时弹窗完成入场，四分之一圈仍以按下时的轴心计算", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.getByRole("button", { name: "传动演示" }).click();
  await page.getByRole("slider", { name: "输入轴圈数" }).click();
  const dialog = page.getByRole("dialog", { name: "两级传动演示" });
  // Set both poses explicitly so the test does not depend on the browser's frame rate.
  await dialog.evaluate(el => { el.style.transform = "translateY(18px) scale(.96)"; });
  async function quarterTurn(clockwise: boolean) {
    const { x, y, width, height } = (await dialog.locator(".hand-wheel").boundingBox())!;
    const right = [x + width * .8, y + height / 2] as const;
    const bottom = [x + width / 2, y + height * .8] as const;
    await page.mouse.move(...(clockwise ? right : bottom));
    await page.mouse.down();
    await dialog.evaluate(el => el.style.removeProperty("transform"));
    await page.mouse.move(...(clockwise ? bottom : right), { steps: 6 });
    await page.mouse.up();
  }
  await quarterTurn(true);
  await expect(dialog.locator(".drive-values b")).toHaveText(["8.25", "2.06", "0.52"]);
  await quarterTurn(false);
  await expect(dialog.locator(".drive-values b")).toHaveText(["8.00", "2.00", "0.50"]);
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
  await expect(first.getByRole("alert")).toHaveCount(1);
  await expect(first.locator(".entry").first()).toContainText("习题 1-1");
  await expect(first.locator(".entry").first().getByText("平面一般力系的简化",{exact:true})).toHaveCount(1);
  await page.getByRole("button",{name:/待作答/}).click();
  await page.getByRole("button",{name:"展开题干"}).click();
  await first.getByRole("button", {name:"重新读取"}).press("Enter");
  await expect(first.getByRole("alert")).toHaveCount(0);
  await expect(page.getByRole("button",{name:/待作答/})).toHaveAttribute("aria-pressed","true");
  await expect(first.locator(".sheet-grid")).toHaveAttribute("data-expanded","true");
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
  await other.locator(".answer summary").click();
  const draft = other.getByRole("textbox", {name:"我的解题记录"});
  await expect(draft).toBeVisible();
  await page.getByLabel("小节笔记").fill("考虑刚体假设");
  await other.getByRole("button", {name:"学习记录"}).click();
  await expect(other.getByRole("dialog").getByText("刚体的概念")).toBeVisible();
  await other.keyboard.press("Escape");
  await draft.fill("先取矩");
  await page.getByRole("button", {name:"标记本节已学完"}).click();
  await other.reload();
  await other.locator(".answer summary").click();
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

test("两个标签页同时编辑同一条笔记，刷新后仍可查看和选择两个版本",async({page,context})=>{
  const other=await context.newPage();
  for (const tab of [page,other]){
    await tab.goto("./#read/statics/rigid-body");
    await tab.locator(".lesson-notes summary").click();
    // Focus captures the revision being edited. Start both drafts before
    // either tab saves, even when one Playwright action runs much later.
    const editor = tab.getByLabel("小节笔记");
    await editor.click();
    await expect(editor).toBeFocused();
    await expect(editor).toHaveValue("");
  }
  await Promise.all([page.getByLabel("小节笔记").fill("保留甲稿"),other.getByLabel("小节笔记").fill("保留乙稿")]);
  await expect(page.locator(".note-copies")).toBeVisible();
  await page.reload();
  await page.locator(".lesson-notes summary").click();
  const otherVersion=page.locator(".note-copies > div p");
  await expect(otherVersion).toBeVisible();
  const alternative=await otherVersion.innerText();
  const current=await page.getByLabel("小节笔记").inputValue();
  expect([alternative,current].sort()).toEqual(["保留甲稿","保留乙稿"].sort());
  await page.getByRole("button",{name:"使用此版本"}).click();
  await expect(page.locator(".note-copies")).toHaveCount(0);
  await page.reload();
  await page.locator(".lesson-notes summary").click();
  await expect(page.getByLabel("小节笔记")).toHaveValue(alternative);
  await other.close();
});
