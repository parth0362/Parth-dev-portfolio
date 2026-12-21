export const themeKey = "portfolio-theme";
export const systemThemeQuery = "(prefers-color-scheme: light)";
export const themeColors = { dark: "#09090d", light: "#f3f2ee" } as const;
const studioPreviews = {
  dark: "/studio-preview.webp",
  light: "/studio-preview-daylight.webp",
} as const;
export const themes = ["dark", "light", "system"] as const;
export type Theme = (typeof themes)[number];
export type ResolvedTheme = keyof typeof themeColors;

export const themeNames = { dark: "Dark", light: "Light", system: "System" } as const;
export const studioNames = { dark: "Midnight Studio", light: "Daylight Studio" } as const;

// This runs in the document head on every full load, before the first paint.
export const themeBootstrap = `(() => {
  let preference = "dark";
  try {
    const stored = localStorage.getItem(${JSON.stringify(themeKey)});
    if (stored === "light" || stored === "system") preference = stored;
  } catch {}
  const resolved = preference === "system"
    ? (matchMedia(${JSON.stringify(systemThemeQuery)}).matches ? "light" : "dark")
    : preference;
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.themePreference = preference;
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    "content", ${JSON.stringify(themeColors)}[resolved]
  );
  if (location.pathname === "/") {
    const preview = document.createElement("link");
    preview.rel = "preload";
    preview.as = "image";
    preview.href = ${JSON.stringify(studioPreviews)}[resolved];
    document.head.append(preview);
  }
})();`;
