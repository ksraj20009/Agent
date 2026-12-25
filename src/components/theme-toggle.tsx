"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

function subscribe(cb: () => void) {
  window.addEventListener("ag-theme-change", cb);
  return () => window.removeEventListener("ag-theme-change", cb);
}

function getThemeSnapshot(): "dark" | "light" {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function getServerSnapshot(): "dark" | "light" {
  return "dark";
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const theme = useSyncExternalStore(subscribe, getThemeSnapshot, getServerSnapshot);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("ag_theme", next);
    } catch {
      // ignore storage errors
    }
    if (next === "light") {
      document.documentElement.dataset.theme = "light";
    } else {
      delete document.documentElement.dataset.theme;
    }
    window.dispatchEvent(new Event("ag-theme-change"));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Switch to Light Mode" : "Switch to Obsidian Dark Mode"}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface text-ink-muted hover:text-ink hover:border-brand/60 transition cursor-pointer ${
        compact ? "w-9 h-9 min-h-[36px]" : "px-3 py-1.5 text-xs font-semibold"
      }`}
    >
      {theme === "dark" ? (
        <Sun className="w-4 h-4 text-brand shrink-0" />
      ) : (
        <Moon className="w-4 h-4 text-brand shrink-0" />
      )}
      {!compact && <span>{theme === "dark" ? "Light" : "Dark"}</span>}
    </button>
  );
}
