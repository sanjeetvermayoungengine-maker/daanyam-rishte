/**
 * Entry point used by scripts/prerender.mjs to server-render the homepage and content routes.
 *
 * IMPORTANT: this file must only import standalone content components.
 * It must NOT pull in App.tsx, AuthProvider, the Redux store, or any module
 * that touches `window`, `document`, or `import.meta.env.VITE_API_URL` at
 * import time — those will throw in a Node environment.
 */

import * as React from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server.js";
import { LandingPage } from "../pages/LandingPage";
import { AboutPage } from "../pages/AboutPage";
import { ContactPage } from "../pages/ContactPage";
import { PrivacyPage } from "../pages/PrivacyPage";
import { ContentRoutes } from "./ContentRoutes";

/** Pages that sit in the app shell in App.tsx, so nothing shifts when the app takes over. */
const SHELL_PAGES: Record<string, () => React.ReactElement> = {
  "/": LandingPage,
  "/about": AboutPage,
  "/contact": ContactPage,
  "/privacy": PrivacyPage,
};

export function renderContentRoute(pathname: string): string {
  const ShellPage = SHELL_PAGES[pathname];
  const page = ShellPage ? (
    <div className="app-shell">
      <main>
        <ShellPage />
      </main>
    </div>
  ) : (
    <ContentRoutes />
  );

  return renderToString(<StaticRouter location={pathname}>{page}</StaticRouter>);
}
