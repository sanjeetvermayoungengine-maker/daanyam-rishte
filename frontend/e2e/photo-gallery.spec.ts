import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const openShare = async (page: Page) => {
  const photo = (id: string, colour: string) => ({
    id,
    url: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="${colour}"/></svg>`)}`,
    name: id,
    uploadedAt: ""
  });
  await page.route("**/api/rishte/shares/test-token", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: {
        share: { shareType: "family", permissions: { viewBasic: true, viewPhotos: true }, expiryDate: "2099-01-01" },
        bioData: {
          personalDetails: { fullName: "Asha Testwala", dob: "1998-08-15" },
          photos: { items: [photo("a", "red"), photo("a-whole", "red"), photo("b", "green"), photo("c", "blue")], primaryPhotoId: "a", gallery: true },
          family: { siblings: [] },
          horoscope: { computedKundli: { status: "idle", error: null, result: null } },
          template: "traditional"
        }
      }
    })
  );
  await page.goto("/share/test-token");
};

test("a photo opens full screen, swipes, and closes back to where it was", async ({ page }) => {
  await openShare(page);
  await page.getByRole("button", { name: "Open photo 2 of 3" }).click();
  const viewer = page.getByRole("dialog", { name: "Photos" });
  await expect(viewer.getByText("2 of 3")).toBeVisible();
  await expect(viewer.getByRole("img", { name: "Photo 2 of 3" })).toBeInViewport({ ratio: 0.99 });
  expect(await viewer.boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 });

  // A real finger swipe, sent through the browser's own touch input.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 330, y: 400 }] });
  for (let x = 310; x > 60; x -= 20) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: 400 }] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(viewer.getByText("3 of 3")).toBeVisible();
  await expect(viewer.getByRole("button", { name: "Next" })).toBeDisabled();

  await page.keyboard.press("ArrowLeft");
  await expect(viewer.getByText("2 of 3")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(page.getByRole("button", { name: "Open photo 2 of 3" })).toBeFocused();
});
