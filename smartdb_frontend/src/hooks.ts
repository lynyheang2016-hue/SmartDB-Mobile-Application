import { useCallback, useEffect, useRef, useState } from "react";
import { api, type Period } from "./api";
import { POLL_MS } from "./config";
import type { SystemMode } from "./types";
console.log("[DEBUG] hooks.ts loaded");

/**
 * Calls `load` now, then again every `intervalMs`, and keeps the newest result.
 * - data:  the last successful answer (kept even if a later call fails)
 * - error: set when the LAST call failed, cleared by the next success
 * - loading: true only until the very first answer or failure arrives
 */
export function usePolling<T>(load: () => Promise<T>, intervalMs: number, deps: unknown[] = []) {
  const loadRef = useRef(load);
  loadRef.current = load; // always call the newest version of `load`
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0); // bump to force an immediate refresh

  useEffect(() => {
    console.log("[POLLING] useEffect started");
    let alive = true; // becomes false when the screen goes away, so we never update a dead screen
    const run = async () => {
        console.log("[POLLING] Request started");
      try {
        const result = await loadRef.current();
        console.log("[POLLING] New API data:", result);
        if (!alive) return;
        setData(result);
        setError(null);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "error");
      } finally {
        if (alive) setLoading(false);
      }
    };
    run();
    const id = setInterval(run, intervalMs);
    return () => { alive = false; clearInterval(id); };
  }, [intervalMs, tick, ...deps]);

  const refresh = useCallback(() => setTick((n) => n + 1), []);
  return { data, error, loading, refresh };
}

/** Home screen data, plus the single `mode` word the existing UI already understands. */
export function useHome() {
  const { data, error, loading, refresh } = usePolling(api.home, POLL_MS);
  const mode: SystemMode = !data
    ? loading ? "loading" : "error"   // nothing received yet
    : error ? "stale"                 // we have old data but the backend stopped answering
    : data.mode;                      // normal / warning / critical / stale / offline from the backend
  return { home: data, mode, error, refresh };
}

export const useAlerts = () => usePolling(api.alerts, POLL_MS);
export const useThermal = () => usePolling(api.thermalLatest, POLL_MS);
export const useHistory = (period: Period) => usePolling(() => api.history(period), 30_000, [period]);