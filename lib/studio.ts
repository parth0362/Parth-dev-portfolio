import type { ResolvedTheme } from "./theme";

export const lightingPresets = ["sunrise", "daylight", "golden", "midnight"] as const;
export type LightingPreset = (typeof lightingPresets)[number];
export const lightingNames: Record<LightingPreset, string> = {
  sunrise: "Sunrise",
  daylight: "Daylight",
  golden: "Golden Hour",
  midnight: "Midnight",
};
export const themeLighting: Record<ResolvedTheme, LightingPreset> = {
  dark: "midnight",
  light: "daylight",
};
