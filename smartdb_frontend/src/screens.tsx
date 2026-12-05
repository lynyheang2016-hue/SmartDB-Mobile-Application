import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Line, Polyline } from "react-native-svg";
import type { ApiAlert, HomeData, ThermalFrame } from "./api";
import { API_URL, LIMITS } from "./config";
import { alertIcon, alertReading, alertSummary, alertTitle, bucketLabel, dateTime, locationText, timeAgo } from "./format";
import { HeatMap } from "./HeatMap";
import { useHistory } from "./hooks";
import { card, colors, heroTones, tones } from "./theme";
import type { IconName, Period, Screen as ScreenName, SystemMode, Tone } from "./types";
import { AlertRow, Icon, IconBox, LangToggle, Screen, ScoreRing, SectionHeader, StatusPill, Txt, cardList, modeContent, toneForSeverity, useApp } from "./ui";

/* ───────── small shared pieces ───────── */
const Note = ({ children }: { children: React.ReactNode }) => (
  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 18 }}>
    <Icon name="info" size={15} color={colors.muted} />
    <Txt style={{ fontSize: 10, color: colors.muted, flexShrink: 1 }}>{children}</Txt>
  </View>
);

const Primary = ({ icon, label, onPress }: { icon?: IconName; label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} style={st.primary}>
    {icon && <Icon name={icon} color="#fff" />}
    <Txt w={700} style={{ fontSize: 13, color: "#fff" }}>{label}</Txt>
  </Pressable>
);

const Notice = ({ tone, icon, title, body, action }: { tone: "warning" | "danger"; icon: IconName; title: string; body: string; action?: React.ReactNode }) => (
  <View style={[st.notice, { backgroundColor: tones[tone].bg }]}>
    <Icon name={icon} color={tones[tone].fg} />
    <View style={{ flex: 1 }}>
      <Txt w={700} style={{ fontSize: 11, color: tones[tone].fg, marginBottom: 2 }}>{title}</Txt>
      <Txt style={{ fontSize: 11, color: colors.muted }}>{body}</Txt>
    </View>
    {action}
  </View>
);

const Empty = ({ title, body }: { title: string; body: string }) => (
  <View style={st.empty}>
    <View style={st.emptyIcon}><Icon name="check" size={18} color={colors.green} /></View>
    <View style={{ flex: 1 }}><Txt w={700} style={{ fontSize: 12 }}>{title}</Txt><Txt style={{ fontSize: 10, color: colors.muted, marginTop: 3 }}>{body}</Txt></View>
  </View>
);

/** Colour a reading green / amber / red against the same limits the backend uses. */
function level(v: number | null | undefined, lim: { warn: number; crit: number }, t: (k: string) => string) {
  if (v == null) return null;
  return v >= lim.crit ? { text: t("critical"), color: colors.red } : v >= lim.warn ? { text: t("warning"), color: colors.amber } : { text: t("normal"), color: colors.green };
}

const scoreTone = (label: string): Tone => (label === "good" ? "success" : label === "fair" ? "warning" : "danger");

/* ───────────────────────── Home ───────────────────────── */
export function Home({ home, mode, preview, thermal, retry, navigate, openAlert, openScore }: {
  home: HomeData | null; mode: SystemMode; preview: boolean; thermal: ThermalFrame | null; retry: () => void;
  navigate: (s: ScreenName) => void; openAlert: (id: string) => void; openScore: () => void;
}) {
  const { t, language } = useApp();
  const status = modeContent(mode, t);
  const unavailable = !home || mode === "offline" || mode === "error";
  const hero = heroTones[status.tone];
  const fg = tones[status.tone].fg;
  const m = home?.metrics;
  const lastSeen = home?.device.lastSeen ?? null;
  const statusDesc = mode === "stale" && lastSeen ? `${t("Updated: ")} ${timeAgo(lastSeen, language)}` : status.desc;

  const devStatus = home?.device.status;
  const pillTone: Tone = !home ? "neutral" : devStatus === "online" ? "success" : devStatus === "stale" ? "warning" : "neutral";
  const pillText = !home ? t("Unavailable") : devStatus === "online" ? t("Connected") : devStatus === "stale" ? t("Stale") : t("Offline");

  const ai = home?.ai;
  const aiNote = !ai ? { text: t("AI is Not Running"), color: colors.muted }
    : ai.status === "unavailable" ? { text: t("AI is Unavailable"), color: colors.amber }
    : ai.hits > 0 ? { text: t("AI is Hotspot"), color: colors.red } : { text: t("AI is Clear"), color: colors.green };
  const aiValue = !ai || ai.status === "unavailable" ? "—" : ai.hits > 0 && ai.topConfidence != null ? String(Math.round(ai.topConfidence * 100)) : "OK";
  const aiUnit = ai && ai.status === "ok" && ai.hits > 0 ? "%" : "";

  const curLevel = level(m?.current, LIMITS.current, t);
  const tempLevel = level(m?.maxTempC, LIMITS.temp, t);
  const cards: { key: string; title: string; icon: IconName; value: string; unit: string; note: string; color: string }[] = [
    { key: "current", title: t("Current Sensor"), icon: "activity", value: m?.current != null ? m.current.toFixed(1) : "—", unit: "A", note: curLevel?.text ?? t("No Reading"), color: curLevel?.color ?? colors.muted },
    { key: "temp", title: t("Thermal Camera"), icon: "thermometer", value: m?.maxTempC != null ? m.maxTempC.toFixed(1) : "—", unit: "°C", note: tempLevel?.text ?? t("No Reading"), color: tempLevel?.color ?? colors.muted },
    { key: "power", title: t("Power"), icon: "plug", value: m?.power != null ? m.power.toFixed(2) : "—", unit: "kW", note: t("Estimated"), color: colors.muted },
    { key: "ai", title: t("Thermal AI"), icon: "sensor", value: aiValue, unit: aiUnit, note: aiNote.text, color: aiNote.color },
  ];

  return (
    <Screen title={t("Good Morning, Happy House!")} subtitle={t("SmartDB")}>
      {preview && <Notice tone="warning" icon="info" title={t("Prototype State")} body={t("Preview Banner")} />}
      <Pressable onPress={openScore}>
        <LinearGradient colors={hero.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[st.hero, { borderColor: hero.border }]}>
          <View style={st.heroIcon}><Icon name={status.icon} size={26} color={fg} /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt w={700} style={{ fontSize: 10, color: fg, letterSpacing: 1, marginBottom: 4 }}>{t("Home Status")}</Txt>
            <Txt w={700} style={{ fontSize: 20 }}>{t(mode)}</Txt>
          </View>
          <Icon name="chevron" color={colors.muted} />
        </LinearGradient>
      </Pressable>

      <View style={st.updatedRow}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5, flexShrink: 1 }}>
          <Icon name="clock" size={15} color={mode === "stale" ? colors.amber : colors.muted} />
          <Txt style={{ fontSize: 11, color: mode === "stale" ? colors.amber : colors.muted }}>{lastSeen ? `${t("Updated Prefix")} ${timeAgo(lastSeen, language)}` : t("No Update Yet")}</Txt>
        </View>
        <StatusPill tone={pillTone}>{pillText}</StatusPill>
      </View>

      <SectionHeader title={t("Live Measurements")} action={t("History")} onAction={() => navigate("history")} />
      <View style={st.grid}>
        {mode === "loading"
          ? [1, 2, 3, 4].map((i) => (
              <View key={i} style={[st.metric, { gap: 12 }]}>
                <View style={[st.skel, { width: "58%", height: 26 }]} /><View style={[st.skel, { width: "45%", height: 24 }]} /><View style={[st.skel, { width: "68%", height: 10 }]} />
              </View>
            ))
          : cards.map((c) => (
              <View key={c.key} style={[st.metric, unavailable && { backgroundColor: "#f8f9fa" }]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View style={st.metricIcon}><Icon name={c.icon} size={18} color={colors.blue} /></View>
                  <Txt w={600} style={{ fontSize: 12, color: colors.muted, flexShrink: 1 }}>{c.title}</Txt>
                </View>
                <Txt w={700} style={{ fontSize: 25, marginTop: 13 }}>
                  {unavailable ? "—" : c.value}
                  {c.unit && !unavailable ? <Txt w={600} style={{ fontSize: 12, color: colors.muted }}> {c.unit}</Txt> : null}
                </Txt>
                <Txt w={700} style={{ fontSize: 10, marginTop: 9, color: unavailable ? colors.muted : c.color }}>{unavailable ? t("No Reading") : c.note}</Txt>
              </View>
            ))}
      </View>

      {mode === "stale" && <Notice tone="warning" icon="clock" title={t("Stale")} body={t("Outdated Reading")} />}
      {mode === "error" && (
        <Notice tone="danger" icon="alert" title={t("Could Not Refresh")} body={t("Check Connection")}
          action={<Pressable onPress={retry} accessibilityLabel={t("Retry")} style={st.retryBtn}><Icon name="refresh" size={18} color={colors.red} /></Pressable>} />
      )}

      <SectionHeader title={t("Thermal View")} />
      <View style={[card, { padding: 12 }]}>
        {thermal ? <HeatMap frame={thermal} /> : <Txt style={{ fontSize: 12, color: colors.muted, textAlign: "center", paddingVertical: 24 }}>{t("Thermal Empty")}</Txt>}
      </View>

      <SectionHeader title={t("Safety Score")} />
      {home ? (
        <Pressable onPress={openScore} style={[card, st.scoreCard]}>
          <ScoreRing value={home.score.value} />
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <StatusPill tone={scoreTone(home.score.label)}>{home.score.label === "good" ? t("Score Good") : home.score.label === "fair" ? t("Score Fair") : t("Score Attention")}</StatusPill>
            <Txt w={700} style={{ fontSize: 13, marginTop: 3 }}>{home.score.label === "good" ? t("Score Title") : home.score.label === "fair" ? t("Score Title Fair") : t("Score Title Attention")}</Txt>
            <Txt style={{ fontSize: 11, color: colors.muted }}>{t("Score Short")}</Txt>
          </View>
          <Icon name="chevron" color={colors.muted} />
        </Pressable>
      ) : <Txt style={{ fontSize: 12, color: colors.muted }}>{t("No Reading")}</Txt>}

      <SectionHeader title={t("Latest Alerts")} action={t("View All")} onAction={() => navigate("alerts")} />
      {home && home.latestAlerts.length > 0
        ? <View style={cardList}>{home.latestAlerts.slice(0, 2).map((a) => <AlertRow key={a.id} item={a} compact onPress={() => openAlert(a.id)} />)}</View>
        : <Empty title={t("No More Alerts")} body={t("No More Alerts Description")} />}
      <Note>{t("Power Estimate Note")}</Note>
    </Screen>
  );
}

/* ───────────────────────── Alerts ───────────────────────── */
export function Alerts({ alerts, selected, setSelected, onReview }: {
  alerts: ApiAlert[] | null; selected: string | null; setSelected: (id: string | null) => void; onReview: (id: string) => Promise<void>;
}) {
  const { t, language } = useApp();
  const [filter, setFilter] = useState<"all" | "critical" | "warning">("all");
  const [busy, setBusy] = useState(false);
  const item = alerts?.find((a) => a.id === selected);

  if (item) {
    const tone = toneForSeverity(item.severity);
    const reading = alertReading(item, language);
    const facts: [string, string][] = [
      [t("Location"), locationText(item.location, language)],
      [t("Recorded Reading"), reading || "—"],
      [t("Current Status"), item.reviewed ? t("Reviewed") : t("Needs Review")],
    ];
    const review = async () => {
      setBusy(true);
      try { await onReview(item.id); setSelected(null); } finally { setBusy(false); }
    };
    return (
      <Screen title={t("Alert Details")} back={() => setSelected(null)}>
        <View style={[st.detailHero, { backgroundColor: tones[tone].bg }]}>
          <View style={st.detailIcon}><Icon name={alertIcon(item)} size={28} color={tones[tone].fg} /></View>
          <StatusPill tone={tone}>{t(item.severity)}</StatusPill>
          <Txt w={700} style={{ fontSize: 20, marginTop: 12, marginBottom: 4, textAlign: "center" }}>{alertTitle(item, language)}</Txt>
          <Txt style={{ fontSize: 11, color: colors.muted }}>{dateTime(item.createdAt, language)}</Txt>
        </View>
        <View style={[card, { marginTop: 13, padding: 19 }]}>
          <Txt w={700} style={{ fontSize: 14, marginBottom: 8 }}>{t("What Happened")}</Txt>
          <Txt style={{ fontSize: 12, color: colors.muted, lineHeight: 19 }}>{alertSummary(item, language)}</Txt>
          <View style={{ marginTop: 17, borderTopWidth: 1, borderTopColor: colors.line }}>
            {facts.map(([label, value], i) => (
              <View key={label} style={{ paddingVertical: 12, gap: 3, borderBottomWidth: i < facts.length - 1 ? 1 : 0, borderBottomColor: colors.line }}>
                <Txt style={{ fontSize: 9, color: colors.muted, letterSpacing: 0.6 }}>{label.toUpperCase()}</Txt>
                <Txt w={700} style={{ fontSize: 12 }}>{value}</Txt>
              </View>
            ))}
          </View>
        </View>
        <View style={st.guidance}>
          <Icon name="info" color={colors.blue} />
          <View style={{ flex: 1 }}>
            <Txt w={700} style={{ fontSize: 14, marginBottom: 8 }}>{t("Suggested Step")}</Txt>
            <Txt style={{ fontSize: 12, color: colors.muted, lineHeight: 19 }}>{t("Guidance")}</Txt>
          </View>
        </View>
        <Txt style={{ fontSize: 10, color: colors.muted, textAlign: "center", lineHeight: 15, paddingHorizontal: 8, marginVertical: 14 }}>{t("Safety Disclaimer")}</Txt>
        {!item.reviewed && <Primary icon="check" label={t("Mark Reviewed")} onPress={busy ? () => {} : review} />}
      </Screen>
    );
  }

  const visible = (alerts ?? []).filter((a) => filter === "all" || a.severity === filter);
  return (
    <Screen title={t("Alerts")} >
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 19 }}>
        {(["all", "critical", "warning"] as const).map((f) => (
          <Pressable key={f} onPress={() => setFilter(f)} style={[st.chip, filter === f && { backgroundColor: colors.blue, borderColor: colors.blue }]}>
            <Txt w={700} style={{ fontSize: 11, color: filter === f ? "#fff" : colors.muted }}>{t(f)}</Txt>
          </Pressable>
        ))}
      </View>
      {visible.length ? (
        <>
          <View style={cardList}>{visible.map((a) => <AlertRow key={a.id} item={a} onPress={() => setSelected(a.id)} />)}</View>
          <Empty title={t("No More Alerts")} body={t("No More Alerts Desc")} />
        </>
      ) : <Empty title={t("Empty Alerts")} body={t("Empty Alerts Desc")} />}
    </Screen>
  );
}

/* ───────────────────────── History ───────────────────────── */
function Sparkline({ values }: { values: number[] }) {
  if (values.length === 0) return <View style={{ height: 58, marginTop: 10 }} />;
  const data = values.length === 1 ? [values[0], values[0]] : values; // a single point still draws a flat line
  const min = Math.min(...data), max = Math.max(...data), range = max - min || 1;
  const pts = data.map((v, i) => `${4 + i * (132 / (data.length - 1))},${50 - ((v - min) / range) * 36}`).join(" ");
  return (
    <Svg width="100%" height={58} viewBox="0 0 140 56" preserveAspectRatio="none" style={{ marginTop: 10 }}>
      <Line x1="4" y1="50" x2="136" y2="50" stroke="#e8edf2" strokeWidth={1} strokeDasharray="3 4" />
      <Polyline points={pts} fill="none" stroke={colors.blue} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const HISTORY_CARDS: { key: "current" | "temperature" | "power"; titleKey: string; icon: IconName; unit: string; digits: number }[] = [
  { key: "current", titleKey: "current", icon: "activity", unit: "A", digits: 1 },
  { key: "temperature", titleKey: "hottestPoint", icon: "thermometer", unit: "°C", digits: 1 },
  { key: "power", titleKey: "power", icon: "plug", unit: "kW", digits: 2 },
];

export function History({ period, setPeriod, alerts, openAlert }: {
  period: Period; setPeriod: (p: Period) => void; alerts: ApiAlert[] | null; openAlert: (id: string) => void;
}) {
  const { t, language } = useApp();
  const { data, error, loading } = useHistory(period); // asks the backend only while this screen is open
  const labels = data?.bucketStarts ?? [];

  return (
    <Screen title={t("History")} >
      <View style={st.segmented}>
        {(["day", "week", "month"] as Period[]).map((p) => (
          <Pressable key={p} onPress={() => setPeriod(p)} style={[st.segBtn, period === p && st.segActive]}>
            <Txt w={700} style={{ fontSize: 11, color: period === p ? colors.navy : colors.muted }}>{t(p)}</Txt>
          </Pressable>
        ))}
      </View>
      {error && !data && <Notice tone="danger" icon="alert" title={t("Could Not Refresh")} body={t("Check Connection")} />}
      <View style={st.grid}>
        {HISTORY_CARDS.map((c) => {
          const values = data?.readings[c.key] ?? [];
          const last = values.length ? values[values.length - 1] : null;
          return (
            <View key={c.key} style={[card, st.histCard]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
                <View style={[st.metricIcon, { width: 28, height: 28 }]}><Icon name={c.icon} size={17} color={colors.blue} /></View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt numberOfLines={1} style={{ fontSize: 9, color: colors.muted }}>{t(c.titleKey)}</Txt>
                  <Txt w={700} style={{ fontSize: 15, marginTop: 2 }}>{last !== null ? last.toFixed(c.digits) : "—"} <Txt w={600} style={{ fontSize: 8, color: colors.muted }}>{c.unit}</Txt></Txt>
                </View>
              </View>
              <Sparkline values={values} />
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 2 }}>
                <Txt style={{ fontSize: 8, color: colors.muted }}>{labels.length && values.length ? bucketLabel(labels[0], period, language) : loading ? "" : t("noData")}</Txt>
                <Txt style={{ fontSize: 8, color: colors.muted }}>{labels.length && values.length ? bucketLabel(labels[labels.length - 1], period, language) : ""}</Txt>
              </View>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", gap: 6, marginTop: 13, marginHorizontal: 3 }}>
        <Icon name="info" size={15} color={colors.blue} />
        <Txt style={{ flex: 1, fontSize: 9, color: colors.muted, lineHeight: 13 }}>{t("Chart Note")}</Txt>
      </View>
      <SectionHeader title={t("Past Events")} />
      {alerts && alerts.length > 0
        ? <View style={cardList}>{alerts.map((a) => <AlertRow key={a.id} item={a} onPress={() => openAlert(a.id)} />)}</View>
        : <Empty title={t("No More Alerts")} body={t("No More Alerts Desc")} />}
    </Screen>
  );
}

/* ───────────────────────── Device ───────────────────────── */
export function Device({ home, refresh }: { home: HomeData | null; refresh: () => void }) {
  const { t, language } = useApp();
  const devStatus = home?.device.status ?? "offline";
  const online = devStatus === "online";
  const stale = devStatus === "stale";
  const m = home?.metrics;
  const lastSeen = home?.device.lastSeen ?? null;
  const sensors: { key: string; title: string; icon: IconName; value: string }[] = [
    { key: "current", title: t("Current Sensor"), icon: "activity", value: m?.current != null ? `${m.current.toFixed(1)} A` : "—" },
    { key: "thermal", title: t("Thermal Camera"), icon: "thermometer", value: m?.maxTempC != null ? `${m.maxTempC.toFixed(1)} °C` : "—" },
  ];

  return (
    <Screen title={t("Device")} subtitle={t("SmartDB")}>
      <View style={[card, { padding: 17, flexDirection: "row", alignItems: "center", gap: 13 }]}>
        <View style={st.deviceVisual}>
          <Icon name="device" size={50} />
          <View style={[st.onlineDot, { backgroundColor: online ? colors.green : "#8b949f" }]} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
          <StatusPill tone={online ? "success" : stale ? "warning" : "neutral"}>{online ? t("online") : stale ? t("stale") : t("offline")}</StatusPill>
          <Txt w={700} style={{ fontSize: 14 }}>{home?.device.name ?? "Smart DB"}</Txt>
          <Txt style={{ fontSize: 9, color: colors.muted }}>{t("Device ID")}: {home?.device.id ?? "—"}</Txt>
        </View>
      </View>

      {!online && <Notice tone={stale ? "warning" : "danger"} icon={stale ? "clock" : "wifi"} title={stale ? t("stale") : t("offline")} body={stale ? t("staleWarning") : t("offlineWarning")} />}

      <View style={[card, { marginTop: 12, padding: 14, flexDirection: "row", gap: 8, alignItems: "center" }]}>
        <View style={[st.metricIcon, { width: 32, height: 32 }]}><Icon name="clock" size={16} color={colors.blue} /></View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 9, color: colors.muted }}>{t("Last Communication")}</Txt>
          <Txt w={700} style={{ fontSize: 11, marginTop: 2 }}>{lastSeen ? `${timeAgo(lastSeen, language)} · ${dateTime(lastSeen, language)}` : t("No Update Yet")}</Txt>
        </View>
      </View>

      <SectionHeader title={t("sensors")} />
      <View style={cardList}>
        {sensors.map((s) => (
          <View key={s.key} style={st.row}>
            <IconBox icon={s.icon} tone="info" />
            <View style={{ flex: 1 }}><Txt w={700} style={{ fontSize: 13 }}>{s.title}</Txt></View>
            <View style={{ alignItems: "flex-end" }}>
              <Txt w={700} style={{ fontSize: 12 }}>{online ? s.value : "—"}</Txt>
              <Txt style={{ fontSize: 9, color: online ? colors.green : colors.muted }}>{online ? t("Normal") : t("Unavailable")}</Txt>
            </View>
          </View>
        ))}
      </View>

      <View style={[card, { marginTop: 13, padding: 14, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 17 }]}>
        <IconBox icon="activity" tone={online ? "success" : "neutral"} />
        <View style={{ flex: 1 }}>
          <Txt w={700} style={{ fontSize: 12 }}>{t("Monitoring")}</Txt>
          <Txt style={{ fontSize: 9, color: colors.muted }}>{online ? t("statusNormalDesc") : t("statusOfflineDesc")}</Txt>
        </View>
        <StatusPill tone={online ? "success" : "neutral"}>{online ? t("active") : t("unavailable")}</StatusPill>
      </View>

      <Pressable onPress={refresh} style={[st.secondary, { marginTop: 13 }]}>
        <Icon name="refresh" color={colors.blue} />
        <Txt w={700} style={{ fontSize: 13, color: colors.blue }}>{t("refresh")}</Txt>
      </Pressable>
    </Screen>
  );
}

/* ───────────────────────── Settings ───────────────────────── */
export function Settings({ home, previewMode, setPreviewMode }: {
  home: HomeData | null; previewMode: SystemMode | null; setPreviewMode: (m: SystemMode | null) => void;
}) {
  const { t, language } = useApp();
  const [help, setHelp] = useState(false);
  const Label = ({ k }: { k: string }) => <Txt w={700} style={{ fontSize: 10, color: colors.muted, letterSpacing: 1, marginTop: 22, marginBottom: 9, marginHorizontal: 2 }}>{t(k).toUpperCase()}</Txt>;
  const options: (SystemMode | null)[] = [null, "normal", "warning", "critical", "stale", "loading", "error"];

  return (
    <Screen title={t("Settings")} >
      <Label k="language" />
      <View style={cardList}>
        <View style={st.settingRow}>
          <IconBox icon="language" tone="info" />
          <View style={{ flex: 1 }}><Txt w={700} style={{ fontSize: 12 }}>{t("language")}</Txt><Txt style={{ fontSize: 10, color: colors.muted, marginTop: 4 }}>{language === "en" ? t("english") : t("khmer")}</Txt></View>
          <LangToggle />
        </View>
      </View>

      <Label k="connectionCard" />
      <View style={cardList}>
        <View style={st.settingRow}>
          <IconBox icon="wifi" tone={home?.device.status === "online" ? "success" : "neutral"} />
          <View style={{ flex: 1 }}>
            <Txt w={700} style={{ fontSize: 12 }}>{t("Backend Address")}</Txt>
            <Txt style={{ fontSize: 10, color: colors.muted, marginTop: 4 }}>{API_URL}</Txt>
            <Txt style={{ fontSize: 10, color: colors.muted, marginTop: 2 }}>{t("Last Communication")}: {home?.device.lastSeen ? timeAgo(home.device.lastSeen, language) : t("No Update Yet")}</Txt>
          </View>
        </View>
      </View>

      <Label k="measurementUnits" />
      <View style={cardList}>
        <View style={st.settingRow}>
          <IconBox icon="activity" tone="neutral" />
          <View style={{ flex: 1 }}><Txt w={700} style={{ fontSize: 12 }}>{t("Measurement Units")}</Txt><Txt style={{ fontSize: 10, color: colors.muted, marginTop: 4 }}>{t("Standard Units")}</Txt></View>
          <StatusPill tone="neutral">SI</StatusPill>
        </View>
      </View>

      <Label k="Device State" />
      <View style={[card, { padding: 16 }]}>
        <View style={{ flexDirection: "row", gap: 11 }}>
          <Icon name="trend" color={colors.blue} />
          <View style={{ flex: 1 }}><Txt w={700} style={{ fontSize: 12 }}>{t("Device State")}</Txt><Txt style={{ fontSize: 10, color: colors.muted, marginTop: 4 }}></Txt></View>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 10 }}>
          {options.map((v) => {
            const active = previewMode === v;
            return (
              <Pressable key={v ?? "live"} onPress={() => setPreviewMode(v)} style={[st.stateBtn, active && { borderColor: colors.blue, backgroundColor: colors.blueSoft }]}>
                <View style={{ width: 7, height: 5, borderRadius: 4, backgroundColor: v ? tones[modeContent(v, t).tone].fg : colors.green }} />
                <Txt w={700} style={{ fontSize: 10, color: active ? colors.blue : colors.muted }}>{v ? t(v) : t("Live")}</Txt>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable onPress={() => setHelp((h) => !h)} style={[card, { marginTop: 14, padding: 13, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 17 }]}>
        <IconBox icon="help" tone="neutral" />
        <View style={{ flex: 1 }}><Txt w={700} style={{ fontSize: 12 }}>{t("Help Safety")}</Txt><Txt style={{ fontSize: 10, color: colors.muted, marginTop: 4 }}>{t("Help Description")}</Txt></View>
        <Icon name="chevron" color={colors.muted} />
      </Pressable>
      {help && (
        <View style={[st.guidance, { marginTop: 12, borderRadius: 18 }]}>
          <Icon name="info" color={colors.blue} />
          <View style={{ flex: 1 }}><Txt w={700} style={{ fontSize: 12 }}>{t("helpSafety")}</Txt><Txt style={{ fontSize: 10, color: colors.muted, lineHeight: 15, marginTop: 4 }}>{t("Help Body")}</Txt></View>
        </View>
      )}
      <Txt style={{ marginTop: 18, fontSize: 9, color: colors.muted, textAlign: "center" }}>{t("App Version")}</Txt>
    </Screen>
  );
}

/* ───────────────────────── Score sheet ───────────────────────── */
export function ScoreSheet({ visible, score, close }: { visible: boolean; score: HomeData["score"] | null; close: () => void }) {
  const { t } = useApp();
  const value = score?.value ?? 0;
  const label = score?.label ?? "attention";
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={st.backdrop} onPress={close}>
        <Pressable style={st.sheet} onPress={() => {}}>
          <View style={st.handle} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 15 }}>
            <ScoreRing value={value} />
            <View style={{ flex: 1, gap: 7 }}>
              <StatusPill tone={scoreTone(label)}>{label === "good" ? t("scoreGood") : label === "fair" ? t("scoreFair") : t("scoreAttention")}</StatusPill>
              <Txt w={700} style={{ fontSize: 19 }}>{t("Score Explanation")}</Txt>
            </View>
          </View>
          <Txt style={{ fontSize: 12, color: colors.muted, lineHeight: 19, marginVertical: 16 }}>{t("Score Body")}</Txt>
          <View style={[st.guidance, { marginTop: 0, marginBottom: 15, borderRadius: 14, padding: 13 }]}>
            <Icon name="info" color={colors.blue} />
            <Txt style={{ flex: 1, fontSize: 9, color: colors.muted, lineHeight: 13 }}>{t("Score Caution")}</Txt>
          </View>
          <Primary label={t("gotIt")} onPress={close} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/* ───────────────────────── Styles ───────────────────────── */
const st = StyleSheet.create({
  hero: { minHeight: 112, padding: 20, borderRadius: 24, borderWidth: 1, flexDirection: "row", alignItems: "center", gap: 14 },
  heroIcon: { width: 52, height: 52, borderRadius: 17, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  updatedRow: { paddingTop: 12, paddingBottom: 5, paddingHorizontal: 2, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metric: { ...card, flexBasis: "47%", flexGrow: 1, minHeight: 135, padding: 15, borderRadius: 19 },
  metricIcon: { width: 30, height: 30, borderRadius: 9, backgroundColor: colors.blueSoft, alignItems: "center", justifyContent: "center" },
  skel: { borderRadius: 8, backgroundColor: "#edf0f4" },
  notice: { marginTop: 10, padding: 12, borderRadius: 14, flexDirection: "row", alignItems: "center", gap: 10 },
  retryBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  scoreCard: { padding: 16, borderRadius: 20, flexDirection: "row", alignItems: "center", gap: 13 },
  chip: { minWidth: 64, minHeight: 36, paddingHorizontal: 15, borderRadius: 999, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  empty: { marginTop: 14, padding: 16, borderRadius: 17, backgroundColor: colors.greenSoft, flexDirection: "row", alignItems: "center", gap: 11 },
  emptyIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  detailHero: { paddingVertical: 28, paddingHorizontal: 20, borderRadius: 22, alignItems: "center" },
  detailIcon: { width: 58, height: 58, marginBottom: 12, borderRadius: 18, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  guidance: { marginTop: 13, padding: 16, borderRadius: 17, backgroundColor: colors.blueSoft, flexDirection: "row", gap: 12 },
  primary: { minHeight: 48, borderRadius: 15, backgroundColor: colors.blue, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  secondary: { minHeight: 48, borderRadius: 15, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  segmented: { marginBottom: 15, padding: 4, borderRadius: 14, backgroundColor: colors.track, flexDirection: "row" },
  segBtn: { flex: 1, minHeight: 38, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  segActive: { backgroundColor: colors.surface, shadowColor: "#13243a", shadowOpacity: 0.08, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  histCard: { flexBasis: "47%", flexGrow: 1, minWidth: 0, padding: 14, borderRadius: 18, overflow: "hidden" },
  deviceVisual: { width: 62, height: 72, borderRadius: 18, backgroundColor: "#f1f4f7", alignItems: "center", justifyContent: "center" },
  onlineDot: { position: "absolute", right: 9, bottom: 9, width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: "#fff" },
  row: { minHeight: 76, paddingVertical: 13, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  settingRow: { minHeight: 78, paddingVertical: 12, paddingHorizontal: 13, flexDirection: "row", alignItems: "center", gap: 10 },
  stateBtn: { minHeight: 35, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: "#fff", flexDirection: "row", alignItems: "center", gap: 6 },
  backdrop: { flex: 1, backgroundColor: "rgba(10,25,43,.5)", justifyContent: "flex-end" },
  sheet: { paddingTop: 9, paddingHorizontal: 20, paddingBottom: 34, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.surface },
  handle: { width: 42, height: 4, borderRadius: 2, backgroundColor: "#d5dbe1", alignSelf: "center", marginBottom: 18 },
});