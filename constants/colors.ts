export const lightColors = {
  primary: '#4F46E5',
  background: '#FFFFFF',
  card: '#F9FAFB',
  text: '#111827',
  border: '#E5E7EB',
  notification: '#EF4444',
  error: '#DC2626',
  success: '#10B981',
  inputBackground: '#F3F4F6',
  inputText: '#111827',
  inputPlaceholder: '#9CA3AF',
  errorBackground: 'rgba(254, 226, 226, 0.8)', // light red with transparency
};

export const darkColors = {
  primary: '#6366F1',
  background: '#121212',
  card: '#1E1E1E',
  text: '#F3F4F6',
  border: '#374151',
  notification: '#EF4444',
  error: '#F87171',
  success: '#34D399',
  inputBackground: '#1F2937',
  inputText: '#F9FAFB',
  inputPlaceholder: '#9CA3AF',
  errorBackground: 'rgba(127, 29, 29, 0.8)', // dark red with transparency
};

export type ThemeColors = typeof lightColors;
