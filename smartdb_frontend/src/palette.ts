// "Ironbow"-style palette: cold = dark blue/purple, hot = yellow/white. Same colours as the backend's thermalService.ts.
export const STOPS: [number, [number, number, number]][] = [
  [0, [0, 0, 30]], [0.25, [80, 0, 130]], [0.5, [200, 30, 60]], [0.75, [250, 160, 20]], [1, [255, 255, 210]],
];

export function heatColor(t: number): string {
  const x = Math.min(1, Math.max(0, t));
  for (let i = 1; i < STOPS.length; i++) {
    const [t1, c1] = STOPS[i];
    if (x <= t1) {
      const [t0, c0] = STOPS[i - 1];
      const f = (x - t0) / (t1 - t0 || 1);
      const [r, g, b] = [0, 1, 2].map((k) => Math.round(c0[k] + (c1[k] - c0[k]) * f));
      return `rgb(${r},${g},${b})`;
    }
  }
  const [r, g, b] = STOPS[STOPS.length - 1][1];
  return `rgb(${r},${g},${b})`;
}

export const legendColors = STOPS.map(([, [r, g, b]]) => `rgb(${r},${g},${b})`) as unknown as readonly [string, string, ...string[]];