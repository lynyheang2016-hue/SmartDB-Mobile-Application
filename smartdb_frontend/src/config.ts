
// Where the backend is and how the app proves who it is (demo mode).
// API_URL must be your LAPTOP's address on the SAME Wi-Fi/hotspot as the phone, NOT "localhost"
// (on a phone, "localhost" means the phone itself). Find it with:  ipconfig getifaddr en0   (Mac)
export const API_URL = "http://localhost:3000";

// Same value as APP_API_KEY in the backend's .env. Don't commit this file with the real key.
export const APP_KEY = process.env.APP_API_KEY;

// How often the app asks the backend for fresh data
export const POLL_MS = 5000;

// Same safety limits as the backend's config/thresholds.ts. Keep them in sync: the app only uses them to colour the cards.
export const LIMITS = {
  temp: { warn: 45, crit: 60 },    // °C
  current: { warn: 16, crit: 20 }, // A
};