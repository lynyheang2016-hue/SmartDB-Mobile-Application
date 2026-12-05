import React, { useMemo, useState } from "react";
import { Pressable, StatusBar, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { useFonts, DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold } from "@expo-google-fonts/dm-sans";
import { NotoSansKhmer_400Regular, NotoSansKhmer_500Medium, NotoSansKhmer_600SemiBold, NotoSansKhmer_700Bold } from "@expo-google-fonts/noto-sans-khmer";
import { api } from "./src/api";
import { copy as baseCopy } from "./src/data";
import { extraCopy } from "./src/extraCopy";
import { useAlerts, useHome, useThermal } from "./src/hooks";
import { Alerts, Device, History, Home, ScoreSheet, Settings } from "./src/screens";
import { colors } from "./src/theme";
import type { IconName, Language, Period, Screen, SystemMode, Translator } from "./src/types";
import { AppCtx, Icon, Txt, useApp } from "./src/ui";

const copy = { ...baseCopy, ...extraCopy }; // the Figma text plus the new strings

const NAV: { key: Screen; icon: IconName }[] = [
  { key: "home", icon: "home" }, { key: "alerts", icon: "alert" }, { key: "history", icon: "history" },
  { key: "device", icon: "device" }, { key: "settings", icon: "settings" },
];

function NavLabel({ k, active }: { k: string; active: boolean }) {
  const { t } = useApp();
  return <Txt w={700} style={{ fontSize: 9, color: active ? colors.blue : "#7b8795" }}>{t(k)}</Txt>;
}

function BottomNav({ screen, navigate, badge }: { screen: Screen; navigate: (s: Screen) => void; badge: number }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", paddingTop: 8, paddingHorizontal: 8, paddingBottom: Math.max(9, insets.bottom), backgroundColor: "rgba(255,255,255,.97)", borderTopWidth: 1, borderTopColor: colors.line }}>
      {NAV.map(({ key, icon }) => {
        const active = screen === key;
        return (
          <Pressable key={key} onPress={() => navigate(key)} style={{ flex: 1, minHeight: 55, borderRadius: 13, alignItems: "center", justifyContent: "center", gap: 4, backgroundColor: active ? colors.blueSoft : "transparent" }}>
            <Icon name={icon} color={active ? colors.blue : "#7b8795"} />
            <NavLabel k={key} active={active} />
            {key === "alerts" && badge > 0 && (
              <View style={{ position: "absolute", top: 6, right: 12, minWidth: 16, height: 16, paddingHorizontal: 3, borderRadius: 8, borderWidth: 2, borderColor: "#fff", backgroundColor: colors.red, alignItems: "center", justifyContent: "center" }}>
                <Txt w={700} style={{ fontSize: 8, color: "#fff" }}>{badge > 9 ? "9+" : badge}</Txt>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

function Root() {
  const insets = useSafeAreaInsets();
  const [screen, setScreen] = useState<Screen>("home");
  const [language, setLanguage] = useState<Language>("en");
  const [period, setPeriod] = useState<Period>("day");
  const [selectedAlert, setSelectedAlert] = useState<string | null>(null);
  const [scoreOpen, setScoreOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<SystemMode | null>(null); // demo-only override from Settings

  // Live data from the backend, refreshed every few seconds
  const { home, mode: liveMode, refresh: refreshHome } = useHome();
  const alertsQ = useAlerts();
  const thermalQ = useThermal();
  const mode = previewMode ?? liveMode;

  const t: Translator = (key) => copy[key]?.[language] ?? key;
  const ctx = useMemo(() => ({ language, setLanguage, t }), [language]);

  const navigate = (next: Screen) => { setScreen(next); if (next !== "alerts") setSelectedAlert(null); };
  const openAlert = (id: string) => { setSelectedAlert(id); setScreen("alerts"); };
  const reviewAlert = async (id: string) => {
    await api.reviewAlert(id);
    alertsQ.refresh();
    refreshHome();
  };

  return (
    <AppCtx.Provider value={ctx}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <StatusBar barStyle="dark-content" />
        <View style={{ flex: 1, paddingTop: insets.top }}>
          {screen === "home" && <Home home={home} mode={mode} preview={previewMode !== null} thermal={thermalQ.data} retry={refreshHome} navigate={navigate} openAlert={openAlert} openScore={() => setScoreOpen(true)} />}
          {screen === "alerts" && <Alerts alerts={alertsQ.data} selected={selectedAlert} setSelected={setSelectedAlert} onReview={reviewAlert} />}
          {screen === "history" && <History period={period} setPeriod={setPeriod} alerts={alertsQ.data} openAlert={openAlert} />}
          {screen === "device" && <Device home={home} refresh={refreshHome} />}
          {screen === "settings" && <Settings home={home} previewMode={previewMode} setPreviewMode={setPreviewMode} />}
        </View>
        <BottomNav screen={screen} navigate={navigate} badge={home?.unreviewedCount ?? 0} />
        <ScoreSheet visible={scoreOpen} score={home?.score ?? null} close={() => setScoreOpen(false)} />
      </View>
    </AppCtx.Provider>
  );
}

export default function App() {
  const [loaded] = useFonts({
    DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold,
    NotoSansKhmer_400Regular, NotoSansKhmer_500Medium, NotoSansKhmer_600SemiBold, NotoSansKhmer_700Bold,
  });
  if (!loaded) return null;
  return <SafeAreaProvider><Root /></SafeAreaProvider>;
}