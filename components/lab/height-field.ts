export const terrainDefaults = { height: 0.94, frequency: 2.05 } as const;

export function heightField(x: number, z: number, frequency: number) {
  const phase = x * frequency + 0.65 * Math.sin(z * 1.18);
  const wave =
    Math.cos(phase) * 0.59 +
    Math.sin(z * 1.78 + x * 0.4) * 0.3 +
    Math.cos(z * 2.7 - x * 1.43) * 0.17;
  const falloff = Math.pow(Math.max(0, (1 - (x / 3.36) ** 4) * (1 - (z / 2.16) ** 4)), 0.45);
  return wave * falloff;
}
