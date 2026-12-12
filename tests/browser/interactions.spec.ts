import { test, expect } from "@playwright/test";

test("换取矩点只改变力臂与所求量，定格和极限位置仍正确",async({page})=>{
  await page.goto("./#read/statics/equilibrium");
  const terms = page.locator(".beam-terms");
  await expect(terms).toContainText("120 × 2.0 ÷ 6 = 40 N");
  await page.getByRole("button",{name:"定格对照"}).click();
  await page.getByRole("button",{name:"对 B 取矩"}).click();
  await expect(terms).toContainText("120 × 4.0 ÷ 6 = 80 N");
  await page.getByRole("button",{name:"梁长 L"}).click();
  await expect(page.locator(".beam-span")).toHaveCSS("opacity","1");
  await page.getByRole("slider",{name:"移动载荷"}).press("End");
  await expect(terms).toContainText("120 × 0.0 ÷ 6 = 0 N");
  await page.getByRole("button",{name:"交换读数"}).click();
  await expect(terms).toContainText("120 × 4.0 ÷ 6 = 80 N");
});

test("有图习题可逐步对照原图，返回上一步不会改动解答",async({page})=>{
  for(const n of [3,4,5,6,7,8,9,10,11]) {
    await page.goto("./#exercise/statics/exercise-"+n);
    await page.getByText("查看分步解析",{exact:true}).click();
    const overlay=page.locator(".solution-layer:visible");
    await expect(overlay).toHaveCount(1);
    await page.getByRole("button",{name:"下一步图解"}).click();
    await expect(page.locator(".solution-row[data-active]")).toContainText("02");
    if(n===9){
      await expect(overlay).toContainText("0.6 m");
      await page.getByRole("button",{name:"对照原图"}).click();
      await expect(overlay).toHaveCount(0);
      await page.getByRole("button",{name:"恢复辅助线"}).click();
      await expect(overlay).toContainText("0.2 m");
    }
    await page.getByRole("button",{name:"上一步图解"}).click();
    await expect(page.locator(".solution-row[data-active]")).toContainText("01");
  }
});

test("目录聚焦不同小节时只标出本章的结构，移出后收起",async({page},info)=>{
  await page.goto("./#library");
  const section = (id:string)=>page.locator('.contents a[href$="/'+id+'"]');
  const hint = page.locator(".plate-hint");
  if(!info.project.use.hasTouch) {
    await section("purpose").hover();
    await expect(hint).toContainText("手轮输入");
    await section("free-body").hover();
    await expect(hint).toContainText("右侧滚支");
    await page.mouse.move(0,0);
    await expect(hint).toHaveCount(0);
  }
  await page.emulateMedia({reducedMotion:"reduce"});
  await section("free-body").focus();
  await page.keyboard.press("Tab");
  await expect(hint).toContainText("两端支座");
  await expect(hint).toHaveCSS("animation-name","none");
  await page.keyboard.press("Tab");
  await expect(hint).toContainText("滚子接触处");
  await page.keyboard.press("Tab");
  await expect(hint).toHaveCount(0);
});

test("题图从原位展开，缩放后关闭保持阅读位置和焦点，深色下辅助线清晰",async({page})=>{
  await page.emulateMedia({colorScheme:"dark",reducedMotion:"no-preference"});
  await page.goto("./#exercise/statics/exercise-9");
  const button = page.getByRole("button",{name:/^放大图示/});
  await button.scrollIntoViewIfNeeded();
  await button.locator("img").evaluate(async img=>{await (img as HTMLImageElement).decode(); await document.fonts.ready;});
  await button.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  const before=await page.evaluate(()=>scrollY);
  await button.click();
  const modal=page.getByRole("dialog");
  await expect(modal).toBeVisible();
  await expect(modal).not.toHaveAttribute("data-flying","");
  await page.getByRole("button",{name:"放大两倍"}).click();
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
  await expect(button).toBeFocused();
  expect(await page.evaluate(()=>scrollY)).toBe(before);
  await page.emulateMedia({reducedMotion:"reduce"});
  await button.click();
  await expect(modal).not.toHaveAttribute("data-flying","");
  await page.keyboard.press("Escape");
  await page.getByText("查看分步解析",{exact:true}).click();
  await expect(page.locator(".solution-layer:visible")).toBeVisible();
  await expect(page.locator(".solution-mobile img")).toHaveCSS("filter",/invert/);
});

test("搜索显示真实段落，方向键切换预览，回车打开所选段落",async({page})=>{
  await page.goto("./#library");
  await page.getByRole("button",{name:"搜索课程"}).click();
  const input=page.getByRole("searchbox");
  await input.fill("力矩");
  const pane=page.locator(".finder-preview");
  await expect(pane).toContainText("逆时针");
  await expect(page.locator(".finder-list mark").first()).toHaveText("力矩");
  await input.press("ArrowUp");
  await expect(page.locator(".finder-row [data-active]")).toHaveAttribute("id","match-1");
  await expect(pane.locator("b")).toContainText("合力的作用线");
  await input.press("ArrowDown");
  await expect(pane).toContainText("逆时针");
  await input.fill("１－９");
  await expect(page.locator(".finder-list mark").first()).toHaveText("1-9");
  await expect(pane).toContainText("水平梁");
  await input.fill("力矩");
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(page.locator(".lesson-heading").nth(1)).toBeFocused();
});
