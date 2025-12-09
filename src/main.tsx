import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Global error overlay to help diagnose white-screen issues in development.
function showErrorOverlay(message: string) {
  try {
    const existing = document.getElementById("dev-error-overlay");
    if (existing) {
      existing.textContent = message;
      existing.style.display = "block";
      return;
    }

    const el = document.createElement("div");
    el.id = "dev-error-overlay";
    el.style.position = "fixed";
    el.style.zIndex = "9999";
    el.style.left = "0";
    el.style.top = "0";
    el.style.right = "0";
    el.style.background = "rgba(0,0,0,0.85)";
    el.style.color = "white";
    el.style.padding = "16px";
    el.style.fontFamily = "monospace";
    el.style.whiteSpace = "pre-wrap";
    el.style.maxHeight = "50vh";
    el.style.overflow = "auto";
    el.textContent = message;
    document.body.appendChild(el);
  } catch (e) {
    // ignore
  }
}

window.addEventListener("error", (ev) => {
  console.error("Global error:", ev.error || ev.message);
  showErrorOverlay(`Error: ${ev.error?.message || ev.message}`);
});

window.addEventListener("unhandledrejection", (ev) => {
  console.error("Unhandled Rejection:", ev.reason);
  showErrorOverlay(
    `Unhandled Rejection: ${ev.reason?.message || String(ev.reason)}`
  );
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
