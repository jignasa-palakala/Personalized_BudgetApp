// constants/colors.ts

export interface AppColors {
  // Base
  background: string;
  card: string;
  text: string;
  textSecondary: string;

  // Brand
  primary: string;
  secondary: string;

  // UI
  border: string;
  icon: string;
  divider: string;

  // Status
  error: string;
  errorBackground: string;
  success: string;
  successBackground: string;
  warning: string;
  notification: string;

  // Inputs
  inputBackground: string;
  inputText: string;
  inputPlaceholder: string;
};

/* ================= LIGHT THEME — SAGE GREEN ================= */

export const lightColors: AppColors = {
  // Base
  background: "#E4E8DA",
  card: "#F7F8F2",
  text: "#1F2B1E",
  textSecondary: "#6B705C",

  // Brand
  primary: "#556B2F",
  secondary: "#A3B18A",

  // UI
  border: "#C7CEBA",
  icon: "#4A5A32",
  divider: "#D6DBC9",

  // Status
  error: "#DC3545",
  errorBackground: "#FEE2E2",
  success: "#6B9E3F",
  successBackground: "#E6F3D8",
  warning: "#D4A017",
  notification: "#E76F51",

  // Inputs
  inputBackground: "#ECEFE5",
  inputText: "#1F2B1E",
  inputPlaceholder: "#8D927E",
};

/* ================= DARK THEME — DEEP OCEAN ================= */

export const darkColors: AppColors = {
  // Base
  background: "#082F49",        // Much darker ocean
  card: "#0C4A6E",              // Darker ocean blue
  text: "#F0F9FF",              // Lighter text for contrast
  textSecondary: "#BAE6FD",     // Brighter secondary

  // Brand
  primary: "#0EA5E9",           // Brighter blue
  secondary: "#06B6D4",         // Brighter teal

  // UI
  border: "#0369A1",            // Darker border
  icon: "#38BDF8",              // Brighter icons
  divider: "#0284C7",           // Darker divider

  // Status
  error: "#F87171",
  errorBackground: "rgba(127, 29, 29, 0.8)",
  success: "#34D399",
  successBackground: "rgba(16, 185, 129, 0.2)",
  warning: "#FCD34D",
  notification: "#FB923C",

  // Inputs
  inputBackground: "#0C4A6E",
  inputText: "#F0F9FF",
  inputPlaceholder: "#BAE6FD",
};

export type ThemeColors = AppColors;
