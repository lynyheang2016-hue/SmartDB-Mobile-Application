import type { ApiAlert, AlertType } from "./api";
import type { IconName, Language } from "./types";

/** 12 -> "១២" in Khmer mode, like the Figma copy does. */
export const digits = (v: string | number, lang: Language) =>
  lang === "kh" ? String(v).replace(/\d/g, (d) => "០១២៣៤៥៦៧៨៩"[Number(d)]) : String(v);

/** "5 min ago" / "៥ នាទីមុន" */
export function timeAgo(iso: string | null | undefined, lang: Language): string {
  if (!iso) return lang === "kh" ? "មិនទាន់មាន" : "never";
  const sec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 10) return lang === "kh" ? "ទើបតែឥឡូវ" : "just now";
  const [n, en, kh] =
    sec < 60 ? [sec, "s", "វិនាទី"] : sec < 3600 ? [Math.floor(sec / 60), "min", "នាទី"]
    : sec < 86400 ? [Math.floor(sec / 3600), "h", "ម៉ោង"] : [Math.floor(sec / 86400), "d", "ថ្ងៃ"];
  return lang === "kh" ? `${digits(n, "kh")} ${kh}មុន` : `${n} ${en} ago`;
}

const two = (n: number) => String(n).padStart(2, "0");

/** 04/12/2026 10:42 */
export function dateTime(iso: string, lang: Language): string {
  const d = new Date(iso);
  return digits(`${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`, lang);
}

/** Chart labels: "10:00" for a day chart, "04/12" for week and month. */
export function bucketLabel(iso: string, period: "day" | "week" | "month", lang: Language): string {
  const d = new Date(iso);
  return digits(period === "day" ? `${two(d.getHours())}:00` : `${two(d.getDate())}/${two(d.getMonth() + 1)}`, lang);
}

/* ───────── The backend sends an alert TYPE; the words live here (English + Khmer) ───────── */
const TEXT: Record<AlertType, { title: { en: string; kh: string }; summary: { en: string; kh: string }; icon: IconName }> = {
  temperature: {
    title: { en: "Temperature increased", kh: "សីតុណ្ហភាពបានកើនឡើង" },
    summary: { en: "The hottest point seen by the thermal camera is above its normal range.", kh: "ចំណុចក្តៅបំផុតដែលកាមេរ៉ាកម្ដៅមើលឃើញខ្ពស់ជាងកម្រិតធម្មតា។" },
    icon: "thermometer",
  },
  current: {
    title: { en: "Unusual current event", kh: "ហេតុការណ៍ចរន្តមិនធម្មតា" },
    summary: { en: "The measured current is higher than the normal level.", kh: "ចរន្តដែលវាស់បានខ្ពស់ជាងកម្រិតធម្មតា។" },
    icon: "bolt",
  },
  thermal_hotspot: {
    title: { en: "Hotspot detected", kh: "រកឃើញចំណុចកម្ដៅ" },
    summary: { en: "The AI found a hotspot in the thermal image.", kh: "AI បានរកឃើញចំណុចកម្ដៅក្នុងរូបភាពកម្ដៅ។" },
    icon: "thermometer",
  },
  current_anomaly: {
    title: { en: "Unusual current event", kh: "ហេតុការណ៍ចរន្តមិនធម្មតា" },
    summary: { en: "The device reported an unusual current pattern.", kh: "ឧបករណ៍រាយការណ៍ពីលំនាំចរន្តមិនធម្មតា។" },
    icon: "activity",
  },
  connection_lost: {
    title: { en: "Smart DB is offline", kh: "Smart DB ក្រៅបណ្ដាញ" },
    summary: { en: "Smart DB stopped sending readings.", kh: "Smart DB បានឈប់ផ្ញើទិន្នន័យ។" },
    icon: "wifi",
  },
  connection_restored: {
    title: { en: "Connection restored", kh: "បានភ្ជាប់ឡើងវិញ" },
    summary: { en: "Smart DB is sending readings again.", kh: "Smart DB បានចាប់ផ្ដើមផ្ញើទិន្នន័យម្ដងទៀត។" },
    icon: "wifi",
  },
};

export const alertTitle = (a: ApiAlert, lang: Language) => TEXT[a.type].title[lang];
export const alertSummary = (a: ApiAlert, lang: Language) => TEXT[a.type].summary[lang];
export const alertIcon = (a: ApiAlert): IconName => TEXT[a.type].icon;

/** "48.2 °C" or "hotspot · 62 °C"; empty text when the alert carries no number. */
export function alertReading(a: ApiAlert, lang: Language): string {
  const value = a.value !== null ? `${digits(+a.value.toFixed(1), lang)} ${a.unit ?? ""}`.trim() : "";
  return a.type === "thermal_hotspot" && a.label ? [a.label, value].filter(Boolean).join(" · ") : value;
}

const PLACES: Record<string, { en: string; kh: string }> = {
  "Main distribution box": { en: "Main distribution box", kh: "ប្រអប់ចែកចាយអគ្គិសនីមេ" },
  "Smart DB gateway": { en: "Smart DB gateway", kh: "ច្រកតភ្ជាប់ Smart DB" },
  "Main circuit": { en: "Main circuit", kh: "សៀគ្វីមេ" },
};
export const locationText = (loc: string, lang: Language) => PLACES[loc]?.[lang] ?? loc;