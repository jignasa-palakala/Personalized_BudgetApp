interface AppColors {
  // Base
  background: string;
  card: string;
  text: string;
  textSecondary: string;

  // Brand
  primary: string;
  secondary: string;
  accent: string;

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
}

/* ================= LIGHT THEME — TROPICAL PUNCH ================= */

export const lightColors: AppColors = {
  // Base
  background: "#FFF8F3",        // Warm cream background
  card: "#FFFFFF",              // White cards
  text: "#2D1B69",              // Deep purple for contrast
  textSecondary: "#6B5B95",     // Muted purple

  // Brand
  primary: "#FF6B6B",           // Coral red
  secondary: "#4ECDC4",         // Mint green
  accent: "#FF6B6B",            // Matching primary

  // UI
  border: "#FFE5D9",           // Light coral border
  icon: "#FF6B6B",             // Coral red icons
  divider: "#F0F0F0", 

  // Status
  error: "#E74C3C",            // Red
  errorBackground: "#FFEBEE",  // Light red background
  success: "#27AE60",          // Green
  successBackground: "#E8F5E9", // Light green background
  warning: "#F39C12",          // Orange
  notification: "#FF6B6B",     // Matching primary

  // Inputs
  inputBackground: "#FFFFFF",   // White input background
  inputText: "#2D1B69",        // Deep purple text
  inputPlaceholder: "#6B5B95",  // Purple placeholder
};

/* ================= DARK THEME — DEEP OCEAN ================= */

export const darkColors: AppColors = {
  // Base
  background: "#0A1929",        // Deeper ocean blue
  card: "#1E3A5F",              // Dark ocean card
  text: "#E8F4FD",              // Brighter text for contrast
  textSecondary: "#B8E6FF",     // Light blue secondary

  // Brand
  primary: "#0EA5E9",           // Bright ocean blue
  secondary: "#06B6D4",         // Teal accent
  accent: "#38BDF8",            // Sky blue

  // UI
  border: "#0F4C75",            // Dark ocean border
  icon: "#38BDF8",              // Sky blue icons
  divider: "#1E3A5F",           // Dark ocean divider

  // Status
  error: "#F87171",
  errorBackground: "rgba(127, 29, 29, 0.8)",
  success: "#34D399",
  successBackground: "rgba(16, 185, 129, 0.2)",
  warning: "#FCD34D",
  notification: "#FB923C",

  // Inputs
  inputBackground: "#1E3A5F",      // Dark ocean input
  inputText: "#E8F4FD",            // Bright text
  inputPlaceholder: "#B8E6FF",      // Light blue placeholder
};

export type ThemeColors = AppColors;