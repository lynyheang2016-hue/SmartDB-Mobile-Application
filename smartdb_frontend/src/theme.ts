import type { Tone } from "./types";

export const colors = {
  navy: "#13243a", muted: "#6e7b8b", blue: "#2267db", blueSoft: "#eaf2ff",
  surface: "#ffffff", bg: "#f5f7fa", line: "#e3e8ef",
  green: "#18865b", greenSoft: "#e8f7f0", amber: "#b76b06", amberSoft: "#fff4df",
  red: "#c23d45", redSoft: "#ffebec", neutral: "#66717e", neutralSoft: "#edf0f3", track: "#e8edf3",
};

export const tones: Record<Tone, { fg: string; bg: string }> = {
  success: { fg: colors.green, bg: colors.greenSoft },
  warning: { fg: colors.amber, bg: colors.amberSoft },
  danger: { fg: colors.red, bg: colors.redSoft },
  info: { fg: colors.blue, bg: colors.blueSoft },
  neutral: { fg: colors.neutral, bg: colors.neutralSoft },
};

export const heroTones: Record<Tone, { colors: [string, string]; border: string }> = {
  success: { colors: ["#e9f8f1", "#f7fcfa"], border: "#ccebdc" },
  warning: { colors: ["#fff3da", "#fffaf0"], border: "#f4dcae" },
  danger: { colors: ["#ffe9ea", "#fff7f7"], border: "#f4cbce" },
  info: { colors: ["#e9f2ff", "#f7faff"], border: "#cbdcff" },
  neutral: { colors: ["#edf0f3", "#fafbfc"], border: "#d9dfe6" },
};

export const card = {
  backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 19,
  shadowColor: "#13243a", shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1,
} as const;