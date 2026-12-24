import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { startAnalytics } from "./analytics/analytics";
import "./styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found");
}

startAnalytics();

createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
