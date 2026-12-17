import { expect, test } from "@playwright/test";

test("站名、教材出处与轻量阅读控件在窄屏和减少动效下可用", async ({page}, info) => {
  await page.goto("./#read/statics/rigid-body");
  const brand = page.getByRole("link", {name:"Precision Mechanical Design"});
  await expect(brand).toHaveAttribute("href","#home");
  await expect(page.locator(".source")).not.toContainText("主编");
  const mask = page.getByRole("button",{name:"遮住右栏"}).first();
  const figure = page.locator(".drawing > button").first();
  if (!info.project.use.hasTouch) {
    await mask.hover();
    await expect(mask).toHaveCSS("text-decoration-line","none");
    await figure.hover();
    await expect(figure.locator(".zoom-icon")).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
    await expect(figure.locator("path").first()).not.toHaveCSS("transform","none");
    await page.emulateMedia({reducedMotion:"reduce"});
    await expect(figure.locator("path").first()).toHaveCSS("transform","none");
    for (const width of [320,360,390,710,711,800,900,961,1024,1440]) {
      await page.setViewportSize({width,height:740});
      const fits = await page.locator(".mast-inner").evaluate(m => {
        const [brand,nav,tools] = [...m.children].map(c=>c.getBoundingClientRect());
        return brand.right <= nav.left && nav.right <= tools.left && tools.right <= innerWidth;
      });
      expect(fits, String(width)).toBe(true);
    }
  }
  await expect(figure.locator("img")).toHaveCSS("border-radius","6px");
  await mask.click();
  await expect(page.getByRole("button",{name:"全部显示"}).first()).toBeVisible();
  await page.getByRole("link",{name:"章节目录",exact:true}).click();
  await page.getByText("教材说明").click();
  await expect(page.locator(".edition-info p").first()).toContainText("精密机械设计基础");
});

test("矮窗口的阅读导览跟随当前项，不移动正文", async ({page}) => {
  await page.setViewportSize({width:1024,height:600});
  await page.goto("./#read/statics/force-properties");
  const rail=page.locator(".reading-map");
  const current=rail.locator("li [aria-current]");
  await expect(current).toBeVisible();
  await page.evaluate(async () => { await document.fonts.ready; scrollTo(0,document.body.scrollHeight); });
  await expect(current).toContainText("配套练习");
  await expect(current).toBeInViewport({ratio:0.99});
  expect(await page.evaluate(()=>Math.abs(document.documentElement.scrollHeight-scrollY-innerHeight))).toBeLessThan(2);
  await page.locator(".lesson-heading").first().evaluate(el=>el.scrollIntoView());
  await expect(current).toContainText("力的三要素");
  await expect(current).toBeInViewport({ratio:0.99});
});

test("习题 1-9 在手机上整行显示最终结果，宽屏仍并排", async ({page}) => {
  await page.goto("./#exercise/statics/exercise-9");
  await page.getByText("查看分步解析",{exact:true}).click();
  const equation=page.locator(".answer-page .equation");
  await expect(equation.locator("math")).toHaveCount(2);
  await page.evaluate(()=>document.fonts.ready);
  for(const width of [320,360,390,1440]) {
    await page.setViewportSize({width,height:844});
    const {extra,stacked}=await equation.evaluate(el=>{
      const [a,b]=[...el.querySelectorAll(".katex-display")].map(x=>x.getBoundingClientRect());
      return {extra:el.scrollWidth-el.clientWidth,stacked:b.top>=a.bottom};
    });
    expect(extra,String(width)).toBeLessThanOrEqual(1);
    expect(stacked).toBe(width<400);
  }
});

test("窄屏连续等式可在运算符后分行，宽屏中保留整行推导", async ({page}) => {
  for (const number of [3,5,7,11]) {
    await page.goto("./#exercise/statics/exercise-"+number);
    await page.getByText("查看分步解析",{exact:true}).click();
    const equation=page.locator(".answer-page .equation").first();
    await expect(equation.locator("math")).toHaveCount(1);
    await page.evaluate(()=>document.fonts.ready);
    for (const width of [320,360,390,1440]) {
      await page.setViewportSize({width,height:844});
      const {extra,split}=await equation.evaluate(el=>{
        const parts=el.querySelectorAll(".katex-html > .katex-base");
        const split=parts[parts.length-1].getBoundingClientRect().top >= parts[0].getBoundingClientRect().bottom;
        return {extra:el.scrollWidth-el.clientWidth,split};
      });
      expect(extra,"1-"+number+" / "+width).toBeLessThanOrEqual(1);
      if (width===320 || width===1440) expect(split).toBe(width===320);
    }
  }
});

test("局部放大保留半开、展开和低动效状态，不回到顶部", async ({page}, info) => {
  await page.goto("./");
  const panel = page.locator(".assembly-pin");
  const toggle = panel.getByRole("button",{name:"局部放大"});
  await expect(toggle).toBeVisible();
  // Playwright's locator.click may first scroll the target to the center.
  // Tap the actual on-screen control so only the app can move the viewport.
  const press = async () => {
    const rect = (await toggle.boundingBox())!;
    const x=rect.x+rect.width/2, y=rect.y+rect.height/2;
    if (info.project.use.hasTouch) await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
  };
  const distance = await panel.locator(".assembly-window").evaluate(el=>Math.ceil(el.getBoundingClientRect().top));
  for (const t of [.5,1,0,1]) {
    if (t===0) await page.emulateMedia({reducedMotion:"reduce"});
    const y = Math.round(distance*t);
    await page.evaluate(pos=>scrollTo(0,pos),y);
    await expect(panel).toHaveAttribute("data-pose",t===1?"radial":t?"axial":"assembled");
    await expect(panel).toHaveAttribute("data-renderer",t===.5?"sequence":"poster");
    await expect(toggle).toBeInViewport({ratio:.95});
    await press();
    await expect(toggle).toHaveAttribute("aria-pressed","true");
    expect(await page.evaluate(()=>scrollY)).toBe(y);
    if (t===.5) {
      const lens = panel.locator(".loupe canvas");
      await expect(lens).toBeVisible();
      await expect.poll(()=>lens.evaluate((c:HTMLCanvasElement)=>
        c.getContext("2d")!.getImageData(0,0,c.width,c.height).data.some(x=>x>0))).toBe(true);
    } else {
      await expect(panel.locator(".loupe span")).toHaveCSS("background-image",t ? /exploded-detail-/ : /cover-detail-/);
    }
    await press();
    await expect(panel.locator(".loupe")).toHaveCount(0);
    expect(await page.evaluate(()=>scrollY)).toBe(y);
  }
});

test("配套练习后退、旋转屏幕和再次后退仍能回到原题", async ({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("./#read/statics/force-properties");
  const exercise = page.locator(".related a").first();
  await exercise.evaluate(el=>el.scrollIntoView({block:"center"}));
  await exercise.click();
  await expect(page.locator(".answer-page")).toBeVisible();
  await page.setViewportSize({width:740,height:420});
  await page.goBack();
  await expect(exercise).toBeInViewport();
  await page.goForward();
  await expect(page.locator(".answer-page")).toBeVisible();
  await page.goBack();
  await expect(exercise).toBeInViewport();
  await page.getByRole("link",{name:"章节目录",exact:true}).click();
  await page.locator('.listing a[href="#read/statics/force-properties"]').click();
  await expect(page.locator(".paper-title")).toBeInViewport();
});

test("习题册返回后保留筛选与展开状态，已完成的待答题让位给下一题",async({page})=>{
  await page.goto("./#exercise/statics/exercise-9");
  const back=page.getByRole("link",{name:"返回习题册"});
  const answerFold=page.locator(".answer");
  await expect(answerFold).not.toHaveAttribute("open");
  const bookmarkBox=await page.locator(".answer-page .bookmark").boundingBox();
  const actionBox=await page.locator(".answer-page .action").boundingBox();
  expect(bookmarkBox!.y).toBeGreaterThan(actionBox!.y);
  await answerFold.locator("summary").click();
  const draft=page.locator(".answer textarea");
  await draft.fill("先取矩");
  await back.click();
  await page.getByRole("button",{name:/已有记录/}).click();
  await page.getByRole("button",{name:"展开题干"}).click();
  const entries=page.locator(".sheet .entry");
  await entries.first().click();
  await back.click();
  await expect(entries).toHaveCount(1);
  await expect(entries.first()).toContainText("习题 1-9");
  await expect(page.locator(".sheet-grid")).toHaveAttribute("data-expanded","true");
  await page.getByRole("button",{name:/待作答/}).click();
  await expect(entries.nth(5)).toContainText("习题 1-6");
  const pending=await entries.count();
  await entries.nth(5).click();
  await page.locator(".answer summary").click();
  await draft.fill("列方程");
  await page.goBack();
  await expect(entries).toHaveCount(pending-1);
  await expect(entries.nth(5)).toContainText("习题 1-7");
  await expect(entries.nth(5)).toBeInViewport();
  await expect(page.locator(".sheet-grid").first()).toHaveAttribute("data-expanded","true");
});

test("搜索正文标题和全角题号，回车跳转同页及跨页知识点",async({page}, info)=>{
  await page.goto("./#library");
  const search = async (text:string) => {
    await page.getByRole("button",{name:"搜索课程"}).click();
    const input = page.getByRole("searchbox");
    await input.fill(text);
    return input;
  };
  for (const [text,index] of [["三力平衡","03"],["力的三要素","01"],["压紧机构","08"]]) {
    const input=await search(text);
    await expect(page.locator(".finder-row").first()).toContainText("第 "+index+" 段");
    await input.press("Enter");
    const heading = page.locator(".lesson-heading").filter({hasText:text});
    await expect(heading).toBeInViewport();
    await expect(heading).toBeFocused();
    if (info.project.use.hasTouch) await expect(page.locator(".reading-map select")).toHaveValue(String(Number(index)-1));
    else await expect(page.locator(".reading-map [aria-current]")).toContainText(text);
  }
  const input=await search("1－9");
  for (const q of ["1－9","1 - 9","1-9","１－９","1-1"]) {
    await input.fill(q);
    await expect(page.locator(".finder-list strong").first()).toHaveText(q==="1-1"?"习题 1-1":"习题 1-9");
  }
});

test("学习记录中的笔记与正文标题可以分别打开，同页也有效",async({page})=>{
  await page.goto("./#read/statics/rigid-body");
  const note=page.locator(".lesson-notes");
  await note.locator("summary").click();
  await note.locator("textarea").fill("考虑变形");
  await page.getByRole("link",{name:"习题册",exact:true}).click();
  await expect(page.locator(".workbook")).toBeVisible();
  const records=page.getByRole("button",{name:"学习记录"});
  for(let i=0;i<2;i++){
    await records.click();
    await page.getByRole("link",{name:"有笔记",exact:true}).press("Enter");
    await expect(note.locator("textarea")).toBeFocused();
    await expect(note.locator("textarea")).toBeInViewport();
    await expect(note.locator("textarea")).toHaveValue("考虑变形");
    await note.locator("summary").click();
    await records.click();
    await page.locator(".finder-list").getByRole("link",{name:/刚体的概念/}).click();
    await expect(page.locator(".paper-title")).toBeInViewport();
  }
});

test("连续拖动跨过零点和数位边界时，滑杆和单位留在原位", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  for (const [route, name, unit, values] of [
    ["introduction/purpose", "转动手轮", "圈", [0, 4, 4.05, 4.1, 4.65, 6]],
    ["introduction/requirements", "调整偏差", "μm", [-12, -8, 0, 9, 12]],
    ["statics/force-properties", "改变方向", "°", [0, 9, 10, 90, 110, 180]],
    ["statics/friction", "抬高斜面", "°", [0, 0.1, 9.9, 10, 18, 30]],
  ] as const) {
    await page.goto("./#read/" + route);
    // The previous lesson stays visible while a new chapter loads, even after the hash changes.
    const control = page.getByRole("slider", {name, exact:true});
    await expect(control).toBeVisible();
    const line = page.locator(".experiment-line").filter({has:control});
    const readings = await line.evaluate(async (el, {unit, values}) => {
      await document.fonts.ready;
      const input = el.querySelector("input")!;
      const output = el.querySelector("output")!;
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      return values.map(value => {
        setValue.call(input, String(value));
        input.dispatchEvent(new Event("input", {bubbles:true}));
        const track = input.getBoundingClientRect();
        const text = document.createTreeWalker(output, NodeFilter.SHOW_TEXT);
        for (let node = text.nextNode(); node; node = text.nextNode()) {
          const start = node.textContent!.indexOf(unit);
          if (start < 0) continue;
          const range = new Range();
          range.setStart(node, start);
          range.setEnd(node, start + unit.length);
          const marker = range.getBoundingClientRect();
          return {value:output.textContent, positions:[track.left,track.right,marker.x,marker.y]};
        }
        throw new Error("缺少单位 " + unit);
      });
    }, {unit,values});
    expect(new Set(readings.map(r=>r.value)).size,route).toBe(values.length);
    for (const reading of readings) expect(reading.positions,route+" "+reading.value).toEqual(readings[0].positions);
  }
});

test("端盖与壳体随两个方向独立反光，触屏和低动效无需光照图", async ({page},info) => {
  const lights: string[] = [];
  page.on("request", r => { if (/\/light-(face|shell)-.*\.webp/.test(r.url())) lights.push(r.url()); });
  // Enter from the directory to isolate pointer lighting from the opening film.
  await page.goto("./#library");
  await page.locator('.mast .brand').click();
  const image = page.locator(".assembly-window img");
  const layer = page.locator(".reflections");
  await expect(image).toBeVisible();
  await image.evaluate(async el => { await Promise.all(el.getAnimations().map(a=>a.finished)); });
  const r = (await image.boundingBox())!;
  const move = (x:number,y:number) => page.mouse.move(r.x+x*r.width, r.y+y*r.height);
  await move(.32,.25);
  if (info.project.use.hasTouch) {
    await expect(layer).toBeHidden();
    expect(lights).toHaveLength(0);
    return;
  }
  await expect(layer).toBeVisible();
  await expect.poll(()=>lights.length).toBe(6);
  const bank = (name:string) => layer.locator(`[data-bank="${name}"]`).evaluateAll(nodes => nodes.map(n=>(n as HTMLElement).style.opacity));
  const face = await bank("face"), shell = await bank("shell");
  await move(.68,.25);
  expect(await bank("face")).not.toEqual(face);
  expect(await bank("shell")).toEqual(shell);
  await move(.68,.78);
  expect(await bank("shell")).not.toEqual(shell);
  await page.getByRole("button", {name:"线稿",exact:true}).first().click();
  await expect(layer).toBeHidden();
  await page.getByRole("button", {name:"装配",exact:true}).click();
  await page.emulateMedia({reducedMotion:"reduce"});
  await move(.4,.4);
  await expect(layer).toBeHidden();
});

test("导览浮层跟随鼠标和键盘，阅读标记只跟正文移动",async ({page},info)=>{
  test.skip(!!info.project.use.hasTouch,"触屏沿用原生段落选择器");
  await page.setViewportSize({width:1024,height:800});
  await page.goto("./#read/introduction/requirements");
  const rail = page.locator(".reading-map");
  const rows = rail.locator("li button");
  await page.locator(".lesson-pages h2").nth(2).evaluate(async el=>{
    await document.fonts.ready;
    el.scrollIntoView({block:"start",behavior:"instant"});
  });
  await expect(rows.nth(2)).toHaveAttribute("aria-current","location");
  const active = rail.locator("li [aria-current]");
  const before = await active.textContent();
  const originalY = await page.evaluate(()=>scrollY);
  const target = rows.nth(4);
  const rect = (await target.boundingBox())!;
  await page.mouse.move(rect.x+30,rect.y+15);
  await expect(target).toHaveAttribute("data-preview","true");
  await expect.poll(()=>target.evaluate(button=>{
    if (!(button instanceof HTMLButtonElement)) return false;
    const plate = getComputedStyle(button.closest("ol")!, "::after");
    return Math.abs(new DOMMatrix(plate.transform).m42 - button.offsetTop) < .5 &&
      Math.abs(parseFloat(plate.height) + 4 - button.offsetHeight) < 1;
  })).toBe(true);
  expect(await active.textContent()).toBe(before);
  expect(await page.evaluate(()=>scrollY)).toBe(originalY);
  await page.mouse.move(0,0);
  await expect(rail.locator("[data-preview]")).toHaveCount(0);
  await page.emulateMedia({reducedMotion:"reduce"});
  await rows.nth(2).focus();
  await page.keyboard.press("Tab");
  await expect(rows.nth(3)).toHaveAttribute("data-preview","true");
  await page.keyboard.press("Enter");
  await expect(rows.nth(3)).toHaveAttribute("aria-current","location");
});

test("目录使用宋体小节标题，悬停时文字滑动而行宽和点击范围不变，演示入口没有文字下划线",async({page},info)=>{
  await page.goto("./#library");
  const row = page.locator(".contents a").nth(1);
  await expect(row.locator("strong")).toHaveCSS("font-family",/Study Song/);
  await page.evaluate(()=>document.fonts.ready);
  if (!info.project.use.hasTouch) {
    // Wait for the directory's own 8px entrance before measuring the row's hover.
    await page.locator(".listing").evaluate(async el => {
      await Promise.all(el.getAnimations().map(animation=>animation.finished));
    });
    const measure = () => row.evaluate(async el => {
      await Promise.all(el.getAnimations({subtree:true}).map(animation=>animation.finished));
      const {x, y, width, height} = el.querySelector("strong")!.parentElement!.getBoundingClientRect();
      return {x, layout:[y, width, height, el.getBoundingClientRect().toJSON()]};
    });
    const start = await measure();
    await row.hover();
    const over = await measure();
    expect(over.x).toBeGreaterThan(start.x);
    expect(over.layout).toEqual(start.layout);
    await page.mouse.move(0,0);
    expect(await measure()).toEqual(start);
    await page.emulateMedia({reducedMotion:"reduce"});
    await row.hover();
    expect(await measure()).toEqual(start);
  }
  await row.click();
  const link = page.locator(".play-lesson");
  await expect(link).toBeVisible();
  if (!info.project.use.hasTouch) await link.hover();
  await expect(link).toHaveCSS("text-decoration-line","none");
  await link.click();
  await expect(page).toHaveURL(/#lab\/introduction$/);
});

test("明暗主题先跟随系统，手动选择保持到刷新后，切换不重置实验", async ({page}) => {
  await page.emulateMedia({ colorScheme:"dark", reducedMotion:"reduce" });
  await page.goto("./#read/introduction/purpose");
  const root = page.locator("html");
  const toggle = page.getByRole("button", {name:"深色模式"});
  await expect(toggle).toHaveAttribute("aria-pressed","true");
  await expect(root).toHaveCSS("color-scheme","dark");
  await page.emulateMedia({ colorScheme:"light" });
  await expect(toggle).toHaveAttribute("aria-pressed","false");
  const dial = page.getByRole("slider", {name:"转动手轮"});
  await dial.press("End");
  const value = await dial.inputValue();
  await toggle.press("Enter");
  await expect(root).toHaveAttribute("data-theme","dark");
  await expect(root).not.toHaveAttribute("data-theme-transition",/.+/);
  await expect(dial).toHaveValue(value);
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed","true");
  await page.getByRole("link",{name:"习题册",exact:true}).first().click();
  await expect(page.locator(".problem-preview img").first()).toHaveCSS("mix-blend-mode","screen");
  await toggle.click();
  await page.emulateMedia({ colorScheme:"dark" });
  await expect(root).toHaveAttribute("data-theme","light");
  await expect(page.locator(".problem-preview img").first()).toHaveCSS("mix-blend-mode","multiply");
});

test("快速切换主题后恢复页面转场，禁用存储仍可切换", async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {get() { throw new DOMException("Blocked", "SecurityError"); }});
  });
  await page.emulateMedia({ colorScheme:"light", reducedMotion:"no-preference" });
  await page.goto("./#library");
  const root = page.locator("html");
  const toggle = page.getByRole("button",{name:"深色模式"});
  await toggle.click();
  await expect(root).toHaveAttribute("data-theme","dark");
  await toggle.evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
  await expect(root).not.toHaveAttribute("data-theme-transition",/.+/);
  await expect(toggle).toHaveAttribute("aria-pressed","true");
  await page.getByRole("link",{name:"考前速览",exact:true}).click();
  await expect(page.locator(".chapter-picker")).toBeVisible();
  await expect(root).toHaveAttribute("data-theme","dark");
  await toggle.click();
  await expect(root).toHaveAttribute("data-theme","light");
});
