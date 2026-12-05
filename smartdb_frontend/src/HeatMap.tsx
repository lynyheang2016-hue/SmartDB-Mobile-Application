import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Rect } from "react-native-svg";
import type { ThermalFrame } from "./api";
import { timeAgo } from "./format";
import { heatColor, legendColors } from "./palette";
import { colors } from "./theme";
import { Txt, useApp } from "./ui";

/** Draws the camera's 32 x 24 grid: one coloured square per pixel, a ring around the hottest one. */
export function HeatMap({ frame }: { frame: ThermalFrame }) {
  const { language, t } = useApp();
  const { width, height, pixels, minC, maxC, hotspot } = frame;
  const span = maxC - minC || 1;

  return (
    <View>
      <View style={{ aspectRatio: width / height, borderRadius: 12, overflow: "hidden", backgroundColor: "#000" }}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
          {pixels.map((v, i) => (
            <Rect key={i} x={i % width} y={Math.floor(i / width)} width={1.03} height={1.03} fill={heatColor((v - minC) / span)} />
          ))}
          <Circle cx={hotspot.x + 0.5} cy={hotspot.y + 0.5} r={1.7} fill="none" stroke="#ffffff" strokeWidth={0.3} />
        </Svg>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 }}>
        <Txt w={700} style={{ fontSize: 11, color: colors.muted }}>{minC.toFixed(0)} °C</Txt>
        <LinearGradient colors={legendColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, height: 8, borderRadius: 4 }} />
        <Txt w={700} style={{ fontSize: 11, color: colors.muted }}>{maxC.toFixed(0)} °C</Txt>
      </View>
      <Txt style={{ fontSize: 10, color: colors.muted, marginTop: 6 }}>{t("updatedPrefix")} {timeAgo(frame.updatedAt, language)}</Txt>
    </View>
  );
}