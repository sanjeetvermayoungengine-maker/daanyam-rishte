import axios from "axios";
import { supabase } from "./supabase";

const defaultApiUrl = "https://daanyam.in";
const parsedTimeout = Number(import.meta.env.VITE_API_TIMEOUT);
const apiTimeoutMs = Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 30_000;

/** A biodata with photos can be a few megabytes, on a slow phone connection. */
export const PHOTO_UPLOAD_TIMEOUT_MS = 180_000;

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? defaultApiUrl,
  timeout: apiTimeoutMs,
});

function isAuthRoute(url: string | undefined): boolean {
  return typeof url === "string" && (url.includes("/auth/send-otp") || url.includes("/auth/verify-otp"));
}

api.interceptors.request.use(async (config) => {
  if (!supabase || isAuthRoute(config.url)) {
    return config;
  }

  const { data } = await supabase.auth.getSession();
  const accessToken = data.session?.access_token;
  if (accessToken) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});
