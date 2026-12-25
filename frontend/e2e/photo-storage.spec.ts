import { expect, test, type Page } from "@playwright/test";

/**
 * Real photos in a real browser: no login or API needed. Guards the bug where
 * photos filled localStorage and the Next button stopped working.
 */
const draftKey = "rishta:biodata-state";

const readDraft = (page: Page) =>
  page.evaluate((key) => {
    const draft = JSON.parse(localStorage.getItem(key) ?? "{}");
    return { step: draft.currentStep, urls: (draft.photos?.items ?? []).map((photo: { url: string }) => photo.url) as string[] };
  }, draftKey);

const longEdges = (page: Page) =>
  // The saved uncropped photos: the tiles show the square ones.
  page.evaluate(async (key) => {
    const draft = JSON.parse(localStorage.getItem(key) ?? "{}");
    return Promise.all(
      (draft.photos?.items ?? []).map(async ({ url }: { url: string }) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        return Math.max(image.naturalWidth, image.naturalHeight);
      })
    );
  }, draftKey);

const closeCropScreen = (page: Page) => page.getByRole("button", { name: "Close dialog" }).click();

/** Paints a busy picture, so it compresses about as badly as a camera photo. */
const paint = (page: Page, width: number, height: number, type: string, quality: number) =>
  page.evaluate(
    ([w, h, mime, q]) => {
      const canvas = document.createElement("canvas");
      canvas.width = w as number;
      canvas.height = h as number;
      const context = canvas.getContext("2d")!;
      for (let i = 0; i < 16000; i++) {
        context.fillStyle = `hsla(${Math.random() * 360},50%,${30 + Math.random() * 50}%,.35)`;
        context.beginPath();
        context.arc(Math.random() * canvas.width, Math.random() * canvas.height, 4 + Math.random() * 45, 0, 7);
        context.fill();
      }
      return canvas.toDataURL(mime as string, q as number);
    },
    [width, height, type, quality] as const
  );

test("four large photos are saved, no more, and Next works", async ({ page }) => {
  await page.goto("/biodata/photos");
  const url = await paint(page, 2250, 3000, "image/jpeg", 0.86);
  const buffer = Buffer.from(url.split(",")[1], "base64");
  await page
    .locator('input[type="file"]')
    .setInputFiles(Array.from({ length: 6 }, (_, i) => ({ name: `p${i}.jpg`, mimeType: "image/jpeg", buffer })));

  await expect(page.locator(".photo-tile")).toHaveCount(4, { timeout: 20_000 });
  expect(await longEdges(page)).toEqual(Array(4).fill(1080));
  expect((await readDraft(page)).urls).toHaveLength(4);

  await expect(page.getByRole("heading", { name: "Photo 1 of 4" })).toBeVisible();
  await closeCropScreen(page);
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/\/biodata\/family$/);
  expect((await readDraft(page)).step).toBe(3);
});

test("an old draft opens and its photos are shrunk once", async ({ page }) => {
  await page.goto("/about");
  const jpeg = await paint(page, 1536, 2048, "image/jpeg", 0.8);
  const png = await paint(page, 300, 400, "image/png", 1);
  await page.evaluate(
    ([key, jpegUrl, pngUrl]) => {
      const item = (id: string, url: string) => ({ id, url, name: id, uploadedAt: "2026-12-01T00:00:00.000Z" });
      localStorage.setItem(
        key,
        JSON.stringify({
          personalDetails: { fullName: "Asha Testwala" },
          photos: { items: [item("a", jpegUrl), item("b", pngUrl)], primaryPhotoId: "b" },
          family: {},
          horoscope: {}
        })
      );
    },
    [draftKey, jpeg, png] as const
  );

  await page.goto("/biodata/photos");
  await expect.poll(() => longEdges(page)).toEqual([1080, 400]);
  const first = await readDraft(page);
  expect(first.urls.every((url) => url.startsWith("data:image/jpeg"))).toBe(true);

  await page.reload();
  await page.waitForTimeout(1000);
  expect((await readDraft(page)).urls).toEqual(first.urls);
});

test("a full storage shows the message and does not break navigation", async ({ page }) => {
  await page.goto("/biodata/photos");
  // Fill what is left of the browser's space, down to the last kilobyte.
  await page.evaluate(() => {
    for (let size = 1 << 22, n = 0; size >= 256; ) {
      try {
        localStorage.setItem(`filler-${n}`, "x".repeat(size));
        n++;
      } catch {
        size /= 2;
      }
    }
  });
  const url = await paint(page, 1200, 1600, "image/jpeg", 0.8);
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: "p.jpg", mimeType: "image/jpeg", buffer: Buffer.from(url.split(",")[1], "base64") });

  await expect(page.getByRole("alert")).toContainText("storage is full. Remove a photo to save your changes.");
  await expect(page.getByText("Could not read this photo")).toHaveCount(0);

  await closeCropScreen(page);
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/\/biodata\/family$/);
  await expect(page.getByRole("alert")).toBeVisible();
});
