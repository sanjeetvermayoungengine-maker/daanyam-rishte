import { expect, test, type Page } from "@playwright/test";

/** A photo in four colours, so the colour at a point of the square says what was cut out. */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const upload = async (page: Page, count = 1) => {
  await page.goto("/biodata/photos");
  const url = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 3000, height: 4000 });
    const context = canvas.getContext("2d")!;
    ["#ff0000", "#00ff00", "#0000ff", "#ffff00"].forEach((colour, i) => {
      context.fillStyle = colour;
      context.fillRect(0, i * 1000, 3000, 1000);
    });
    return canvas.toDataURL("image/jpeg", 0.9);
  });
  const buffer = Buffer.from(url.split(",")[1], "base64");
  await page
    .locator('input[type="file"]')
    .setInputFiles(Array.from({ length: count }, (_, i) => ({ name: `p${i}.jpg`, mimeType: "image/jpeg", buffer })));
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator(".photo-cropper__square")).toBeVisible();
};

const saved = (page: Page) =>
  page.evaluate(async () => {
    const { items } = JSON.parse(localStorage.getItem("rishta:biodata-state")!).photos;
    const image = new Image();
    image.src = items[0].croppedUrl;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const colourAt = (y: number) =>
      [...context.getImageData(image.width / 2, y * (image.height - 1), 1, 1).data.slice(0, 3)]
        .map((channel) => (channel > 128 ? 1 : 0))
        .join("");
    return { crop: items[0].crop, url: items[0].url, size: [image.width, image.height], top: colourAt(0.02), bottom: colourAt(0.98) };
  });

const usePhoto = async (page: Page) => {
  await page.getByRole("button", { name: "Use this photo" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
};

test("the first square sits above the centre, and Adjust opens where it was left", async ({ page }) => {
  await upload(page);
  await expect(page.getByRole("button", { name: "Use this photo" })).toBeInViewport({ ratio: 1 });
  await usePhoto(page);
  const first = await saved(page);
  expect(first.size).toEqual([512, 512]);
  expect(first.crop.y).toBeCloseTo(6.25, 0);
  expect(first.top).toBe("100"); // Red, the top quarter.

  // Drag the photo down, so the square moves up to its edge.
  await page.getByRole("button", { name: "Adjust" }).click();
  const box = (await page.locator(".photo-cropper__square").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 20, { steps: 8 });
  await page.mouse.up();
  await usePhoto(page);
  const moved = await saved(page);
  expect(moved.crop.y).toBeCloseTo(0, 0);
  expect(moved.url).toBe(first.url); // The uncropped photo never changes.

  await page.reload();
  await page.getByRole("button", { name: "Adjust" }).click();
  await expect(page.locator(".photo-cropper__square")).toBeVisible();
  await usePhoto(page);
  expect((await saved(page)).crop.y).toBeCloseTo(moved.crop.y, 0);
});

test("works with only the keyboard", async ({ page }) => {
  await upload(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("slider", { name: "Zoom" })).toBeFocused();
  for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+Tab");
  for (let i = 0; i < 100; i++) await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const { crop } = await saved(page);
  expect(crop.width).toBeCloseTo(50, 0);
  expect(crop.y).toBeGreaterThan(20);
});

test("several photos are taken one after another", async ({ page }) => {
  await upload(page, 2);
  await expect(page.getByRole("heading", { name: "Photo 1 of 2" })).toBeVisible();
  await page.getByRole("button", { name: "Use this photo" }).click();
  await expect(page.getByRole("heading", { name: "Photo 2 of 2" })).toBeVisible();
  await usePhoto(page);
  await expect(page.locator(".photo-tile")).toHaveCount(2);
});
