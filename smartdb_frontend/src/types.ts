export type Screen = "home" | "alerts" | "history" | "device" | "settings";
export type Language = "en" | "kh";
export type Period = "day" | "week" | "month";
export type SystemMode = "normal" | "warning" | "critical" | "offline" | "stale" | "loading" | "error";
export type Tone = "success" | "warning" | "danger" | "info" | "neutral";
export type IconName = "home" | "alert" | "history" | "device" | "settings" | "bell" | "bolt" | "thermometer" | "activity" | "plug" | "wifi" | "chevron" | "back" | "check" | "info" | "clock" | "trend" | "sensor" | "refresh" | "calendar" | "help" | "language";
export type Translator = (key: string) => string;