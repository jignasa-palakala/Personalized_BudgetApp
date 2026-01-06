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

/* ================= LIGHT THEME — WARM PEACH ================= */

export const lightColors: AppColors = {
  // Base
  background: "#FFF2EB",        // Very light peachy tint
  card: "#FFFFFF",              // White cards
  text: "#3E2723",              // Dark brown for contrast
  textSecondary: "#8D6E63",     // Muted brown
  // Brand
  primary: "#9BABB8",           // Updated to #9BABB8 for headers/tabs
  secondary: "#FFD6BA",         // Light peach
  accent: "#9BABB8",            // Matching primary for consistency
  // UI
  border: "#9BABB8",           // Updated border to match
  icon: "#9BABB8",             // Updated icon color
  divider: "#E0E0E0", 

  // Status
  error: "#E57373",            // Soft red
  errorBackground: "#FFEBEE",  // Light red background
  success: "#81C784",          // Soft green
  successBackground: "#E8F5E9", // Light green background
  warning: "#FFB74D",          // Amber
  notification: "#FF8A65",     // Matching primary

  // Inputs
  inputBackground: "#FFFFFF",   // White input background
  inputText: "#3E2723",        // Dark text
  inputPlaceholder: "#BCAAA4",  // Light brown placeholder
};

/* ================= DARK THEME — DEEP OCEAN ================= */

export const darkColors: AppColors = {
  // Base
  background: "#082F49",
  card: "#0C4A6E",
  text: "#F0F9FF",
  textSecondary: "#BAE6FD",

  // Brand
  primary: "#0EA5E9",
  secondary: "#06B6D4",
  accent: "#38BDF8",           // Added accent for consistency

  // UI
  border: "#0369A1",
  icon: "#38BDF8",
  divider: "#0284C7",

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