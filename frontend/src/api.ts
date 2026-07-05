import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;
export const API = `${BASE}/api`;

const TOKEN_KEY = "sc_token";

const storage = {
  getItem: async (key: string) => {
    if (Platform.OS === "web") return globalThis.localStorage?.getItem(key) ?? null;
    return SecureStore.getItemAsync(key);
  },
  setItem: async (key: string, value: string) => {
    if (Platform.OS === "web") { globalThis.localStorage?.setItem(key, value); return; }
    await SecureStore.setItemAsync(key, value);
  },
  deleteItem: async (key: string) => {
    if (Platform.OS === "web") { globalThis.localStorage?.removeItem(key); return; }
    await SecureStore.deleteItemAsync(key);
  },
};

export const tokenStore = {
  get: () => storage.getItem(TOKEN_KEY),
  set: (v: string) => storage.setItem(TOKEN_KEY, v),
  clear: () => storage.deleteItem(TOKEN_KEY),
};

async function request<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = await tokenStore.get();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { ...opts, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(data?.detail || `Request failed: ${res.status}`);
  }
  return data as T;
}

export const api = {
  sendOtp: (phone: string) =>
    request("/auth/send-otp", { method: "POST", body: JSON.stringify({ phone }) }),
  verifyOtp: (phone: string, code: string, role: "customer" | "provider", name?: string) =>
    request("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ phone, code, role, name }),
    }),
  me: () => request("/auth/me"),
  updateMe: (data: any) => request("/auth/me", { method: "PUT", body: JSON.stringify(data) }),

  categories: () => request("/categories"),
  services: (categoryId?: string) =>
    request(`/services${categoryId ? `?category_id=${categoryId}` : ""}`),
  service: (id: string) => request(`/services/${id}`),
  offers: () => request("/offers"),

  providers: (categoryId?: string) =>
    request(`/providers${categoryId ? `?category_id=${categoryId}` : ""}`),
  provider: (id: string) => request(`/providers/${id}`),

  createBooking: (data: any) =>
    request("/bookings", { method: "POST", body: JSON.stringify(data) }),
  myBookings: () => request("/bookings/mine"),
  availableJobs: () => request("/bookings/available"),
  booking: (id: string) => request(`/bookings/${id}`),
  updateBookingStatus: (id: string, status: string) =>
    request(`/bookings/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }),

  createReview: (data: any) =>
    request("/reviews", { method: "POST", body: JSON.stringify(data) }),
  providerReviews: (providerId: string) => request(`/reviews/provider/${providerId}`),

  adminStats: () => request("/admin/stats"),
};
