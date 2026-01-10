import { Ionicons } from '@expo/vector-icons';

export const DEFAULT_CATEGORY_CONFIG: Record<
  string,
  { budget: number; icon: keyof typeof Ionicons.glyphMap; color: string }
> = {
  food: { budget: 2000, icon: 'restaurant', color: '#F6C453' },
  groceries: { budget: 2500, icon: 'basket', color: '#8BC34A' },
  shopping: { budget: 1500, icon: 'cart', color: '#EF4444' },
  rent: { budget: 3000, icon: 'home', color: '#22C55E' },
  healthcare: { budget: 500, icon: 'medkit', color: '#3B82F6' },
  travel: { budget: 1200, icon: 'airplane', color: '#38BDF8' },
  personal: { budget: 800, icon: 'person', color: '#EC4899' },
  education: { budget: 1000, icon: 'school', color: '#8B5CF6' },
  entertainment: { budget: 700, icon: 'game-controller', color: '#F97316' },
  utilities: { budget: 900, icon: 'flash', color: '#14B8A6' },
  others: { budget: 500, icon: 'cube', color: '#9CA3AF' },
};
