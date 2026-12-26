/**
 * Browsers inside other apps, such as WhatsApp's, often ignore a download
 * without saying so. There we use the share sheet, or send the family to their
 * own browser.
 */
export type SaveWay = "download" | "share" | "open_browser";

const isApple = (agent: string) => /iPhone|iPad|iPod/.test(agent);

export function isInAppBrowser(agent = navigator.userAgent): boolean {
  if (/WhatsApp|FBAN|FBAV|FB_IAB|Instagram|Telegram|; wv\)/i.test(agent)) return true;
  // On iPhone and iPad every real browser names Safari; a page inside an app does not.
  return isApple(agent) && /AppleWebKit/.test(agent) && !/Safari\//.test(agent);
}

export function canShareFile(file: File): boolean {
  try {
    return typeof navigator.share === "function" && navigator.canShare?.({ files: [file] }) === true;
  } catch {
    return false;
  }
}

/** Decided before a file is made, so that nobody waits for one they cannot keep. */
export function getSaveWay(type: string): SaveWay {
  if (!isInAppBrowser()) return "download";
  return canShareFile(new File(["x"], "x.pdf", { type })) ? "share" : "open_browser";
}

export function downloadUrl(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
}

/** Opens a page of this site in the phone's own browser, from inside another app. */
export function getOpenInBrowserUrl(path: string, agent = navigator.userAgent, origin = window.location.origin): string {
  const { protocol, host, href } = new URL(path, origin);
  const scheme = protocol.replace(":", "");
  if (/Android/i.test(agent)) {
    return `intent://${host}${path}#Intent;scheme=${scheme};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
  }
  return isApple(agent) ? `x-safari-${href}` : href;
}
