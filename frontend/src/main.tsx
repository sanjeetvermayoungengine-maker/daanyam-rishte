import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { startAnalytics } from "./analytics/analytics";
import { takeGoogleReturn } from "./auth/googleReturn";
import { store } from "./store";
import { resumeAfterGoogle } from "./store/onboardingSlice";
import "./styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found");
}

startAnalytics();

const googleReturn = takeGoogleReturn();
if (googleReturn) {
  store.dispatch(resumeAfterGoogle(googleReturn));
}

createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
