import { API_URL, APP_KEY } from "./config";

/* ───────── Types: exactly what the backend sends back ───────── */
export type Severity = "info" | "warning" | "critical";
export type AlertType = "temperature" | "current" | "thermal_hotspot" | "current_anomaly" | "connection_lost" | "connection_restored";
export type BackendMode = "normal" | "warning" | "critical" | "stale" | "offline";

export interface ApiAlert {
  id: string; type: AlertType; severity: Severity; value: number | null; unit: string | null;
  label: string | null; location: string; reviewed: boolean; createdAt: string; // ISO date text
}

export interface HomeData {
  device: { id: string; name: string; status: "online" | "stale" | "offline"; lastSeen: string | null };
  mode: BackendMode;
  metrics: {
    current: number | null;
    power: number | null; powerIsEstimate: boolean; // no voltage sensor: power is current x assumed mains voltage
    maxTempC: number | null; hotspot: { x: number; y: number } | null; thermalAt: string | null;
  };
  ai: { status: "ok" | "unavailable"; topClass: string | null; topConfidence: number | null; hits: number; at: string | null } | null;
  score: { value: number; label: "good" | "fair" | "attention" };
  latestAlerts: ApiAlert[];
  unreviewedCount: number;
}

export interface ThermalFrame {
  width: number; height: number; pixels: number[]; minC: number; maxC: number; avgC: number;
  hotspot: { x: number; y: number }; updatedAt: string; ageSeconds: number;
}

export type Period = "day" | "week" | "month";
export interface HistoryData {
  period: Period; bucketStarts: string[];
  readings: { current: number[]; power: number[]; temperature: number[] };
}

/* ───────── One function that does every request ───────── */
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); } // status 0 = could not reach the backend at all
}

async function request<T>(path: string, method: "GET" | "POST" = "GET"): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000); // never wait forever
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { "x-app-key": APP_KEY, "content-type": "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) throw new ApiError(res.status, `HTTP ${res.status}`);
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, "Cannot reach the backend"); // wrong address, no Wi-Fi, server off, or timeout
  } finally {
    clearTimeout(timer);
  }
}

/* ───────── The functions the screens will call (one per backend endpoint) ───────── */
export const api = {
  home: () => request<HomeData>("/api/home"),
  alerts: () => request<{ alerts: ApiAlert[] }>("/api/alerts").then((r) => r.alerts),
  thermalLatest: () => request<ThermalFrame>("/api/thermal/latest"),
  history: (period: Period) => request<HistoryData>(`/api/history?period=${period}`),
  reviewAlert: (id: string) => request<{ ok: true }>(`/api/alerts/${id}/review`, "POST"),
};