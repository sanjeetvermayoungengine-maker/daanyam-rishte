import { expect, test } from "@playwright/test";

/** On a phone, Back and the main button stay on screen and never cover the last field. */
test.use({ viewport: { width: 390, height: 844 } });

const steps = ["personal", "photos", "family", "horoscope", "template", "review"];

for (const step of steps) {
  test(`${step}: the main button is always in reach`, async ({ page }) => {
    await page.goto(`/biodata/${step}`);
    const bar = page.locator(".form-bar");
    await expect(bar.getByRole("button", { name: "Back" })).toBeInViewport({ ratio: 1 });
    await expect(bar.locator(".button--primary")).toBeInViewport({ ratio: 1 });

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(bar.locator(".button--primary")).toBeInViewport({ ratio: 1 });
    const lastControl = page.locator("main :is(input, select, button, a):visible:not(.form-bar *)").last();
    const [control, top] = [await lastControl.boundingBox(), (await bar.boundingBox())!.y];
    expect(control!.y + control!.height).toBeLessThanOrEqual(top);
  });
}

test("Next shows what is missing, and the next step starts at its top", async ({ page }) => {
  await page.goto("/biodata/family");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.locator("[name=fatherName]")).toBeFocused();
  await expect(page.locator("[name=fatherName]")).toBeInViewport({ ratio: 1 });

  await page.goto("/biodata/photos");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.getByRole("button", { name: /Next|Skip/ }).click();
  await expect(page).toHaveURL(/family/);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
