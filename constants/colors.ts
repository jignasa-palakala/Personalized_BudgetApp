// constants/colors.ts

export type AppColors = {
  background: string;
  card: string;
  text: string;
  textSecondary: string;
  primary: string;
  border: string;

  // Status colors
  error: string;
  errorBackground: string;
  success: string;
  notification: string;

  // Inputs
  inputBackground: string;
  inputText: string;
  inputPlaceholder: string;
};

/* ================= LIGHT THEME — TROPICAL PUNCH ================= */

export const lightColors: AppColors = {
  // Base
  background: "#FFF5F7",        // Tropical Punch base
  card: "#FFFFFF",
  text: "#1F2937",
  textSecondary: "#6B7280",

  // Brand
  primary: "#FF4D6D",           // Tropical Punch accent

  // UI
  border: "#FBCFE8",

  // Status
  error: "#DC2626",
  errorBackground: "rgba(254, 226, 226, 0.8)",
  success: "#10B981",
  notification: "#EF4444",

  // Inputs
  inputBackground: "#FFFFFF",
  inputText: "#1F2937",
  inputPlaceholder: "#9CA3AF",
};

/* ================= DARK THEME — COBALT SKY ================= */

export const darkColors: AppColors = {
  // Base
  background: "#0A1A2F",        // Cobalt Sky base
  card: "#112240",
  text: "#E5E7EB",
  textSecondary: "#9CA3AF",

  // Brand
  primary: "#3B82F6",           // Cobalt accent

  // UI
  border: "#1E3A8A",

  // Status
  error: "#F87171",
  errorBackground: "rgba(127, 29, 29, 0.8)",
  success: "#34D399",
  notification: "#EF4444",

  // Inputs
  inputBackground: "#1E293B",
  inputText: "#F9FAFB",
  inputPlaceholder: "#9CA3AF",
};

export type ThemeColors = AppColors;
