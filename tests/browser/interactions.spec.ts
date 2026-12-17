import { chapters } from "./chapters.ts";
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

for (const {id, illustrated} of chapters) {
  for (const qid of illustrated) {
    test(id + "/" + qid + " 有图习题可逐步对照原图，返回上一步不会改动解答", async ({page}) => {
      await page.goto("./#exercise/" + id + "/" + qid);
      await page.getByText("查看分步解析",{exact:true}).click();
      const overlay=page.locator(".solution-layer:visible");
      await expect(overlay).toHaveCount(1);
      await page.getByRole("button",{name:"下一步图解"}).click();
      await expect(page.locator(".solution-row[data-active]")).toContainText("02");
      if(id==="statics" && qid==="exercise-9"){
        await expect(overlay).toContainText("0.6 m");
        await page.getByRole("button",{name:"对照原图"}).click();
        await expect(overlay).toHaveCount(0);
        await page.getByRole("button",{name:"恢复辅助线"}).click();
        await expect(overlay).toContainText("0.2 m");
      }
      await page.getByRole("button",{name:"上一步图解"}).click();
      await expect(page.locator(".solution-row[data-active]")).toContainText("01");
    });
  }
}

test("题 6-8 可在同一解析步骤切换位移图与轮廓图，单独对照原图",async({page})=>{
  await page.goto("./#exercise/cams/exercise-8");
  await page.getByText("查看分步解析",{exact:true}).click();
  const layer=page.locator(".solution-layer:visible");
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  await expect(layer).toHaveAttribute("viewBox","0 0 680 276");
  await button("下一步图解").click();
  await expect(layer).toContainText("0° 右侧");
  await button("看补图").click();
  await expect(layer).toHaveAttribute("viewBox","0 0 460 452");
  await expect(layer).toContainText("16.14°");
  await button("对照原图").click();
  await expect(layer).toHaveCount(0);
  await button("恢复辅助线").click();
  await button("下一步图解").click();
  await expect(layer).toContainText("13.65 mm");
  await button("看题图").click();
  await expect(layer).toHaveAttribute("viewBox","0 0 680 276");
  await expect(layer).toContainText("tan 25°");
});

test("题 6-8 的补图两处入口共用标记，切回题图保留独立笔迹",async({page})=>{
  await page.goto("./#exercise/cams/exercise-8");
  await page.getByText("查看分步解析",{exact:true}).click();
  const main=page.locator(".exercise-figures .drawing > button");
  const inline=page.locator(".solution-row .drawing > button");
  const dialog=page.getByRole("dialog");
  const marks=dialog.locator(".ink-paper polyline");
  const close=()=>dialog.getByRole("button",{name:"关闭大图"}).click();
  async function draw() {
    const box=(await dialog.locator(".ink-paper svg").boundingBox())!;
    await page.mouse.move(box.x+.15*box.width,box.y+.42*box.height);
    await page.mouse.down();
    await page.mouse.move(box.x+.6*box.width,box.y+.48*box.height,{steps:6});
    await page.mouse.up();
  }
  await main.click();
  await draw();
  await expect(marks).toHaveCount(1);
  await close();
  await page.getByRole("button",{name:"看补图"}).click();
  await main.click();
  await expect(marks).toHaveCount(0);
  await draw();
  await close();
  await inline.click();
  await expect(marks).toHaveCount(1);
  await dialog.getByRole("button",{name:"撤销"}).click();
  await close();
  await main.click();
  await expect(marks).toHaveCount(0);
  await close();
  await page.getByRole("button",{name:"看题图"}).click();
  await main.click();
  await expect(marks).toHaveCount(1);
});

test("belts 选择平带与 V 带时隔离定格读数，拖动式带正反行程守恒",async({page})=>{
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  await page.goto("./#read/belts/overview");
  await button("定格对照").click();
  await button("V 带楔紧").click();
  await expect(page.locator(".tracing")).toHaveCount(0);
  await button("0.60").click();
  await button("验证").click();
  await expect(page.locator(".forecast-result")).toContainText("猜对了");
  await button("平带包角").click();
  await expect(page.locator(".forecast-result")).toHaveCount(0);
  await expect(page.getByRole("slider",{name:"中心距 a"})).toHaveValue("245");
  await page.goto("./#read/belts/other-belts");
  const reading=page.locator(".experiment-line output");
  await expect(reading).toContainText("24.00");
  await expect(page.locator(".drive-readings")).toContainText("12.566");
  await button("定格对照").click();
  await button("36°").click();
  await button("验证").click();
  await expect(reading).toContainText("36.00");
  await page.getByRole("slider",{name:"输入转角"}).press("Home");
  await expect(reading).toContainText("-36.00");
  await button("交换读数").click();
  await expect(reading).toContainText("24.00");
  await expect(page.locator(".tracing-value")).toContainText("-36.00");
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
  const count=await page.locator(".finder-row a").count();
  await input.press("ArrowUp");
  await expect(page.locator(".finder-row [data-active]")).toHaveAttribute("id","match-"+(count-1));
  await input.press("ArrowDown");
  await expect(page.locator(".finder-row [data-active]")).toHaveAttribute("id","match-0");
  await expect(pane).toContainText("逆时针");
  await input.press("ArrowDown");
  await expect(page.locator(".finder-row [data-active]")).toHaveAttribute("id","match-1");
  await expect(pane.locator("b")).toContainText("合力的作用线");
  await input.fill("１－９");
  await expect(page.locator(".finder-list mark").first()).toHaveText("1-9");
  await expect(pane).toContainText("水平梁");
  await page.locator(".finder-clear").click();
  await expect(pane).toHaveCount(0);
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("");
  await input.fill("力矩");
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(page.locator(".lesson-heading").nth(1)).toBeFocused();
});

test("选字可复制、追加到已有笔记，标记跨刷新保留并能撤销",async({page},info)=>{
  await page.goto("./#read/statics/rigid-body");
  const open=page.locator(".lesson-notes summary");
  const notes=page.getByRole("textbox",{name:"小节笔记"});
  await open.click();
  await notes.fill("旧笔记");
  await open.click();
  const tools=page.locator(".selection-tools");
  const select=async()=>{
    const p=page.locator(".lesson-pages > p").first();
    await p.evaluate(el=>{
      el.scrollIntoView({block:"center",behavior:"instant"});
      const sel=window.getSelection()!;
      sel.setBaseAndExtent(el.firstChild!,0,el.firstChild!,7);
    });
    await expect(tools).toBeInViewport();
  };
  await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{value:{
    writeText:async (text:string)=>{document.body.dataset.copied=text;},
  }}));
  await select();
  await tools.getByText("复制").click();
  await expect(page.locator("body")).toHaveAttribute("data-copied","机械零件受力时");
  await select();
  if(info.project.use.hasTouch) await tools.getByText("记笔记").tap();
  else {
    await page.keyboard.press("Tab");
    await expect(tools.getByText("记笔记")).toBeFocused();
    await page.keyboard.press("Enter");
  }
  await page.getByRole("textbox",{name:"摘录笔记"}).fill("先检查假设");
  await tools.getByText("保存到笔记").click();
  await select();
  await tools.getByText("标记").click();
  await expect(page.locator(".reading-marks summary")).toContainText("1");
  await page.reload();
  await page.locator(".reading-marks summary").click();
  await expect.poll(()=>page.evaluate(()=>String(Array.from(CSS.highlights.get("study-mark")!)[0]))).toBe("机械零件受力时");
  await open.click();
  await expect(notes).toHaveValue("旧笔记\n「机械零件受力时」\n先检查假设");
  await notes.selectText();
  await expect(tools).toHaveCount(0);
  await page.getByRole("button",{name:"删除标记"}).click();
  await expect(page.locator(".reading-marks")).toHaveCount(0);
  await expect(notes).toHaveValue(/先检查假设/);
});

for (const { id: chapter } of chapters) {
  test("快测错因图解与每个错误选项分别对应 · "+chapter,async({page})=>{
    await page.goto("./#cram/"+chapter);
    const catalog=await (await page.request.get("catalog.json")).json();
    const file=catalog.chapters.find((c:{id:string})=>c.id===chapter).file;
    const {sections}=await (await page.request.get(file)).json();
    const quiz=page.getByRole("dialog",{name:"本章快测"});
    await page.locator(".quick-start").click();
    const reasons=new Set<string>();
    for (const offset of [1,2]) {
      for (const {learning:{check}} of sections) {
        await expect(quiz.getByRole("heading")).toHaveText(check.question);
        const wrong=(check.correct+offset)%check.options.length;
        await quiz.locator(".check-options button").nth(wrong).click();
        await expect(quiz.locator(".round-feedback")).toContainText(check.explanation);
        const diagram=quiz.locator(".mistake-diagram");
        await expect(diagram.getByRole("img")).toBeInViewport();
        const reason=await diagram.locator("figcaption").innerText();
        expect(reason).toBeTruthy();
        expect(reasons.has(reason)).toBe(false);
        reasons.add(reason);
        await quiz.locator(".round-actions button").click();
      }
      await quiz.getByRole("button",{name:"只练错题"}).click();
    }
    await quiz.locator(".check-options button").nth(sections[0].learning.check.correct).click();
    await expect(quiz.locator(".round-feedback")).toContainText("答对了");
    await expect(quiz.locator(".mistake-diagram")).toHaveCount(0);
  });
}
