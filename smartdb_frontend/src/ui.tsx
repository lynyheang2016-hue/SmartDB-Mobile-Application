import React, { createContext, useContext } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextProps, View } from "react-native";
import Svg, { Circle, G, Path, Polyline, Rect } from "react-native-svg";
import { card, colors, tones } from "./theme";
import type { IconName, Language, SystemMode, Tone, Translator } from "./types";
import type { ApiAlert } from "./api";
import { alertIcon, alertReading, alertTitle, timeAgo } from "./format";

/* ───────── Language context ───────── */
type Ctx = { language: Language; setLanguage: (l: Language) => void; t: Translator };
export const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

/* ───────── Text (picks DM Sans / Noto Sans Khmer per weight) ───────── */
const WEIGHT = {
  400: "Regular",
  500: "Medium",
  600: "SemiBold",
  700: "Bold",
} as const;

export function Txt({
  w = 400,
  style,
  ...rest
}: TextProps & { w?: 400 | 500 | 600 | 700 }) {
  const { language } = useApp();

  const isKhmer = language === "kh";

  const family = `${
    isKhmer ? "NotoSansKhmer" : "DMSans"
  }_${w}${WEIGHT[w]}`;

  const flat = StyleSheet.flatten(style) || {};

  const fontSize = flat.fontSize ?? 14;

  return (
    <Text
      {...rest}
      style={[
        { fontFamily: family, color: colors.navy },
        style,
        isKhmer
          ? {
              letterSpacing: 0,
              lineHeight: Math.max(
                flat.lineHeight ?? 0,
                Math.ceil(fontSize * 1.6)
              ),
            }
          : null,
      ]}
    />
  );
}


/* ───────── Icons (same paths as the web prototype) ───────── */
export function Icon({ name, size = 20, color = colors.navy }: { name: IconName; size?: number; color?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    home: <><Path d="m3 10 9-7 9 7" /><Path d="M5 9v11h14V9" /><Path d="M9 20v-6h6v6" /></>,
    alert: <><Path d="M10.3 3.7 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z" /><Path d="M12 9v4M12 17h.01" /></>,
    history: <Path d="M3 18h18M5 15l4-5 4 3 6-8M16 5h3v3" />,
    device: <><Rect x="5" y="3" width="14" height="18" rx="3" /><Path d="M9 7h6M9 11h6M9 15h3" /><Circle cx="16" cy="16" r="1" /></>,
    settings: <><Circle cx="12" cy="12" r="3" /><Path d="M19 14.5a1.7 1.7 0 0 0 .3 1.9l.2.2-2.9 2.9-.2-.2a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.4h-4v-.4a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.2.2-2.9-2.9.2-.2a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H2v-4h.4A1.7 1.7 0 0 0 4 8.5a1.7 1.7 0 0 0-.3-1.9l-.2-.2 2.9-2.9.2.2a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6V2h4v.4a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.2-.2 2.9 2.9-.2.2a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.4v4h-.4a1.7 1.7 0 0 0-1.6 1Z" /></>,
    bell: <Path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />,
    bolt: <Path d="m13 2-8 12h7l-1 8 8-12h-7l1-8Z" />,
    thermometer: <><Path d="M14 14.8V5a4 4 0 0 0-8 0v9.8a6 6 0 1 0 8 0Z" /><Path d="M10 9v8" /></>,
    activity: <Polyline points="3 12 7 12 9 6 13 18 15 12 21 12" />,
    plug: <Path d="M9 2v6M15 2v6M7 8h10v3a5 5 0 0 1-10 0V8ZM12 16v6" />,
    wifi: <Path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01" />,
    chevron: <Path d="m9 18 6-6-6-6" />,
    back: <Path d="m15 18-6-6 6-6M9 12h10" />,
    check: <Path d="m5 12 4 4L19 6" />,
    info: <><Circle cx="12" cy="12" r="9" /><Path d="M12 11v5M12 8h.01" /></>,
    clock: <><Circle cx="12" cy="12" r="9" /><Path d="M12 7v5l3 2" /></>,
    trend: <Path d="m3 17 6-6 4 4 8-8M16 7h5v5" />,
    sensor: <><Circle cx="12" cy="12" r="2" /><Path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4" /></>,
    refresh: <Path d="M20 7v5h-5M4 17v-5h5M6.1 8a7 7 0 0 1 11.3-2L20 12M4 12l2.6 6a7 7 0 0 0 11.3-2" />,
    calendar: <><Rect x="3" y="5" width="18" height="16" rx="2" /><Path d="M16 3v4M8 3v4M3 10h18" /></>,
    help: <><Circle cx="12" cy="12" r="9" /><Path d="M9.7 9a2.4 2.4 0 1 1 3.6 2.1c-.8.5-1.3.9-1.3 1.9M12 17h.01" /></>,
    language: <><Circle cx="12" cy="12" r="9" /><Path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
        {paths[name]}
      </G>
    </Svg>
  );
}

/* ───────── Small building blocks ───────── */
export function LangToggle() {
  const { language, setLanguage } = useApp();
  return (
    <View style={s.langToggle}>
      {(["kh", "en"] as Language[]).map((l) => (
        <Pressable key={l} onPress={() => setLanguage(l)} style={[s.langBtn, language === l && s.langBtnActive]}>
          <Txt w={700} style={{ fontSize: 10, color: language === l ? "#fff" : colors.muted }}>{l.toUpperCase()}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

export function Screen({ title, subtitle, back, children }: { title: string; subtitle?: string; back?: () => void; children: React.ReactNode }) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 110 }} showsVerticalScrollIndicator={false}>
      <View style={s.header}>
        {back && (
          <Pressable onPress={back} accessibilityLabel="Back" style={s.iconBtn}><Icon name="back" /></Pressable>
        )}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt w={700} style={{ fontSize: 25, letterSpacing: -0.5 }}>{title}</Txt>
          {subtitle ? <Txt style={{ fontSize: 14, color: colors.muted, marginTop: 4 }}>{subtitle}</Txt> : null}
        </View>
        <LangToggle />
      </View>
      <View style={{ paddingHorizontal: 18, paddingTop: 6 }}>{children}</View>
    </ScrollView>
  );
}

export function StatusPill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  const c = tones[tone];
  return (
    <View style={[s.pill, { backgroundColor: c.bg }]}>
      <View style={[s.pillDot, { backgroundColor: c.fg }]} />
      <Txt w={700} style={{ fontSize: 10, color: c.fg }}>{children}</Txt>
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.sectionHeader}>
      <Txt w={700} style={{ fontSize: 17 }}>{title}</Txt>
      {action ? (
        <Pressable onPress={onAction} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 7, paddingLeft: 12 }}>
          <Txt w={700} style={{ fontSize: 12, color: colors.blue }}>{action}</Txt>
          <Icon name="chevron" size={16} color={colors.blue} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function IconBox({ icon, tone, size = 40 }: { icon: IconName; tone: Tone; size?: number }) {
  const c = tones[tone];
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: "center", justifyContent: "center", backgroundColor: c.bg }}>
      <Icon name={icon} color={c.fg} size={size * 0.5} />
    </View>
  );
}

export function Toggle({ checked, onPress, label }: { checked: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="switch" accessibilityState={{ checked }} accessibilityLabel={label}
      style={{ width: 46, height: 28, borderRadius: 14, padding: 3, backgroundColor: checked ? colors.blue : "#cfd6de", alignItems: checked ? "flex-end" : "flex-start" }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff" }} />
    </Pressable>
  );
}

export function ScoreRing({ value, size = 68 }: { value: number; size?: number }) {
  const C = 201.06; // circumference of the r=32 circle
  const v = Math.max(0, Math.min(100, value));
  const color = v >= 80 ? colors.green : v >= 50 ? colors.amber : colors.red;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 80 80" style={{ transform: [{ rotate: "-90deg" }] }}>
        <Circle cx="40" cy="40" r="32" fill="none" stroke="#e7ecef" strokeWidth={7} />
        <Circle cx="40" cy="40" r="32" fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeDasharray={`${C}`} strokeDashoffset={C * (1 - v / 100)} />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
        <Txt w={700} style={{ fontSize: 20 }}>{Math.round(v)}</Txt>
        <Txt style={{ fontSize: 8, color: colors.muted, marginTop: -2 }}>/100</Txt>
      </View>
    </View>
  );
}

export const toneForSeverity = (sev: "critical" | "warning" | "info"): Tone => (sev === "critical" ? "danger" : sev === "warning" ? "warning" : "info");

export function AlertRow({ item, compact, onPress }: { item: ApiAlert; compact?: boolean; onPress: () => void }) {
  const { language, t } = useApp();
  const tone = toneForSeverity(item.severity);
  const reading = alertReading(item, language);
  return (
    <Pressable onPress={onPress} style={s.listRow}>
      <IconBox icon={alertIcon(item)} tone={item.reviewed ? "neutral" : tone} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Txt w={700} numberOfLines={1} style={{ flex: 1, fontSize: 13 }}>{alertTitle(item, language)}</Txt>
          {!compact && (item.reviewed ? <StatusPill tone="neutral">{t("reviewed")}</StatusPill> : <StatusPill tone={tone}>{t(item.severity)}</StatusPill>)}
        </View>
        <Txt numberOfLines={1} style={{ fontSize: 10, color: colors.muted, marginTop: 4 }}>{timeAgo(item.createdAt, language)}{reading ? ` · ${reading}` : ""}</Txt>
      </View>
      <Icon name="chevron" size={18} color={colors.muted} />
    </Pressable>
  );
}

export function modeContent(mode: SystemMode, t: Translator) {
  const map: Record<SystemMode, { title: string; desc: string; tone: Tone; icon: IconName }> = {
    normal: { title: t("statusNormalTitle"), desc: t("statusNormalDesc"), tone: "success", icon: "check" },
    warning: { title: t("statusWarningTitle"), desc: t("statusWarningDesc"), tone: "warning", icon: "alert" },
    critical: { title: t("statusCriticalTitle"), desc: t("statusCriticalDesc"), tone: "danger", icon: "alert" },
    offline: { title: t("statusOfflineTitle"), desc: t("statusOfflineDesc"), tone: "neutral", icon: "wifi" },
    stale: { title: t("statusStaleTitle"), desc: t("statusStaleDesc"), tone: "warning", icon: "clock" },
    loading: { title: t("statusLoadingTitle"), desc: t("statusLoadingDesc"), tone: "info", icon: "refresh" },
    error: { title: t("statusErrorTitle"), desc: t("statusErrorDesc"), tone: "danger", icon: "alert" },
  };
  return map[mode];
}

export const cardList = { ...card, overflow: "hidden" as const };

export const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 24, paddingHorizontal: 20, paddingBottom: 14, minHeight: 87 },
  iconBtn: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  langToggle: { flexDirection: "row", padding: 3, borderWidth: 1, borderColor: colors.line, borderRadius: 12, backgroundColor: colors.track },
  langBtn: { minWidth: 36, minHeight: 34, paddingHorizontal: 8, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  langBtnActive: { backgroundColor: colors.blue },
  pill: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 999 },
  pillDot: { width: 5, height: 5, borderRadius: 3 },
  sectionHeader: { marginTop: 22, marginBottom: 11, marginHorizontal: 2, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  listRow: { minHeight: 76, paddingVertical: 13, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line, backgroundColor: colors.surface },
});