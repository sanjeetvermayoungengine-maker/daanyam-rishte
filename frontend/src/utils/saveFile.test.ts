// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { getOpenInBrowserUrl, getSaveWay, isInAppBrowser } from "./saveFile";

const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const chromeOnIphone = safari.replace("Version/17.5", "CriOS/126.0.0.0");
const insideIphoneApp = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
const chrome = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";
const insideAndroidApp = "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.0.0 Mobile Safari/537.36";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("tells a real browser from one inside an app", () => {
  expect([safari, chromeOnIphone, chrome].map(isInAppBrowser)).toEqual([false, false, false]);
  expect([insideIphoneApp, insideAndroidApp, `${chrome} WhatsApp/2.24`].map(isInAppBrowser)).toEqual([true, true, true]);
});

it("downloads in a browser, and inside an app uses the share sheet or sends the family out", () => {
  const visit = (userAgent: string, canShare: boolean) => {
    vi.stubGlobal("navigator", { userAgent, share: canShare ? () => undefined : undefined, canShare: () => canShare });
    return getSaveWay("application/pdf");
  };
  expect(visit(chrome, true)).toBe("download");
  expect(visit(insideIphoneApp, true)).toBe("share");
  expect(visit(insideAndroidApp, false)).toBe("open_browser");
});

it("opens the same page in the phone's own browser", () => {
  const open = (agent: string) => getOpenInBrowserUrl("/preview", agent, "https://rishte.daanyam.in");
  expect(open(insideAndroidApp)).toMatch(/^intent:\/\/rishte\.daanyam\.in\/preview#Intent;scheme=https;/);
  expect(open(insideIphoneApp)).toBe("x-safari-https://rishte.daanyam.in/preview");
});
