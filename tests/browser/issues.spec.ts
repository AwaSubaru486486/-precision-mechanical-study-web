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
