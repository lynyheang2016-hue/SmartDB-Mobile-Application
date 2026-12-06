
import { useCallback, useEffect, useRef, useState } from "react";
import { api, type Period } from "./api";
import type { SystemMode } from "./types";

const HOME_POLL_MS = 15_000;
const ALERTS_POLL_MS = 60_000;
const THERMAL_POLL_MS = 15_000;
const HISTORY_POLL_MS = 300_000;

export function usePolling<T>(
  load: () => Promise<T>,
  intervalMs: number,
  deps: unknown[] = []
) {
  const loadRef = useRef(load);
  loadRef.current = load;

  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const run = async () => {
      try {
        const result = await loadRef.current();

        if (!alive) return;

        setData(result);
        setError(null);
      } catch (e) {
        if (!alive) return;

        setError(e instanceof Error ? e.message : "error");
      } finally {
        if (alive) {
          setLoading(false);

          // Schedule the next request only after this one finishes.
          timeout = setTimeout(run, intervalMs);
        }
      }
    };

    void run();

    return () => {
      alive = false;
      if (timeout) clearTimeout(timeout);
    };
  }, [intervalMs, tick, ...deps]);

  const refresh = useCallback(() => {
    setTick((n) => n + 1);
  }, []);

  return { data, error, loading, refresh };
}

export function useHome() {
  const { data, error, loading, refresh } =
    usePolling(api.home, HOME_POLL_MS);

  const mode: SystemMode = !data
    ? loading ? "loading" : "error"
    : error ? "stale"
    : data.mode;

  return { home: data, mode, error, refresh };
}

export const useAlerts = () =>
  usePolling(api.alerts, ALERTS_POLL_MS);

export const useThermal = () =>
  usePolling(api.thermalLatest, THERMAL_POLL_MS);

export const useHistory = (period: Period) =>
  usePolling(() => api.history(period), HISTORY_POLL_MS, [period]);
