"use client";

import { useSyncExternalStore } from "react";
import {
  systemThemeQuery,
  themeColors,
  themeKey,
  type ResolvedTheme,
  type Theme,
} from "@/lib/theme";

const serverTheme = { preference: "dark", resolved: "dark" } as const;
const subscribers = new Set<() => void>();
let snapshot: { preference: Theme; resolved: ResolvedTheme } = serverTheme;

function getTheme() {
  const { theme, themePreference } = document.documentElement.dataset;
  const preference =
    themePreference === "light" || themePreference === "system" ? themePreference : "dark";
  const resolved = theme === "light" ? "light" : "dark";
  if (snapshot.preference !== preference || snapshot.resolved !== resolved) {
    snapshot = { preference, resolved };
  }
  return snapshot;
}

function applyTheme(preference: Theme) {
  const root = document.documentElement;
  const resolved =
    preference === "system"
      ? matchMedia(systemThemeQuery).matches
        ? "light"
        : "dark"
      : preference;

  if (getTheme().resolved !== resolved) root.dataset.themeChanged = "";
  root.dataset.theme = resolved;
  root.dataset.themePreference = preference;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", themeColors[resolved]);
  subscribers.forEach((notify) => notify());
}

function followSystem() {
  if (getTheme().preference === "system") applyTheme("system");
}

function syncStorage(event: StorageEvent) {
  if (event.key !== themeKey && event.key !== null) return;
  try {
    if (event.storageArea !== localStorage) return;
  } catch {
    return;
  }
  applyTheme(event.newValue === "light" || event.newValue === "system" ? event.newValue : "dark");
}

let system: MediaQueryList;

function subscribe(notify: () => void) {
  if (!subscribers.size) {
    system = matchMedia(systemThemeQuery);
    system.addEventListener("change", followSystem);
    window.addEventListener("storage", syncStorage);
    followSystem();
  }
  subscribers.add(notify);
  return () => {
    subscribers.delete(notify);
    if (!subscribers.size) {
      system.removeEventListener("change", followSystem);
      window.removeEventListener("storage", syncStorage);
    }
  };
}

function setPreference(preference: Theme) {
  applyTheme(preference);
  try {
    localStorage.setItem(themeKey, preference);
  } catch {
    // The current document still retains the selection.
  }
}

export function useTheme() {
  const current = useSyncExternalStore(subscribe, getTheme, () => serverTheme);
  return { ...current, setPreference };
}
