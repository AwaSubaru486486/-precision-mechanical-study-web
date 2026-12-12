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
