import { Platform } from 'react-native';

type MLResult = {
  category: string;
  confidence: number;
  keywords?: string[];
  error?: string;
};

// Determine the correct URL based on the platform
const getMLBaseUrl = () => {
  if (__DEV__) {
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:8000';  // Android emulator
    } else if (Platform.OS === 'ios' || Platform.OS === 'web') {
      return 'http://localhost:8000';
    }
  }
  // For production, use your deployed ML service
  return 'https://your-ml-service.com';
};

const ML_BASE_URL = getMLBaseUrl();
const PREDICT_ENDPOINT = `${ML_BASE_URL}/predict`;
const HEALTH_ENDPOINT = `${ML_BASE_URL}/health`;

let isMLServerAvailable: boolean | null = null;

/**
 * Check if the ML server is available
 */
export const checkMLServer = async (): Promise<boolean> => {
  if (isMLServerAvailable !== null) {
    return isMLServerAvailable;
  }

  try {
    // Using Promise.race to implement a timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout

    const response = await fetch(HEALTH_ENDPOINT, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    const data = await response.json();
    isMLServerAvailable = data.status === 'ok' && data.model_loaded === true;
    return isMLServerAvailable;
  } catch (error) {
    console.warn('ML server not available:', error);
    isMLServerAvailable = false;
    return false;
  }
};

/**
 * Categorize transaction text using ML
 */
export const mlCategorize = async (
  text: string,
  amount?: number
): Promise<MLResult | null> => {
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return null;
  }

  // Calculate rule-based result as fallback
  const ruleBasedResult = ruleBasedCategorize(text, amount);

  // Try ML-based categorization first
  try {
    const isAvailable = await checkMLServer();

    // If server is not available, return rule-based result
    if (!isAvailable) {
      console.log('ML server unavailable, using rule-based');
      return ruleBasedResult;
    }

    const response = await fetch(PREDICT_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        text: text.trim(),
        amount: amount || undefined,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    // If ML result is high confidence, use it. 
    // If low confidence (< 0.6) and we have a very high confidence rule match (> 0.9), potentially stick to rule?
    // For now, let's prioritize ML if it has reasonable confidence (> 0.4) to respect the training data.
    if ((result.confidence || 0) < 0.4 && ruleBasedResult.confidence > 0.8) {
      return ruleBasedResult;
    }

    return {
      category: result.category || 'other',
      confidence: result.confidence || 0,
      keywords: result.keywords,
      error: result.error,
    };
  } catch (error) {
    console.error('ML categorization error:', error);
    return ruleBasedResult;
  }
};

/**
 * Rule-based categorization as fallback
 */
const ruleBasedCategorize = (
  text: string,
  amount?: number
): { category: string; confidence: number } => {
  const textLower = text.toLowerCase();

  // Common patterns for categorization
  const patterns: Array<[RegExp, string, number]> = [
    // Food
    [/\b(eat|ate|dinner|lunch|breakfast|restaurant|cafe|food|pizza|burger|meal|dine|snack|dinner|brunch)\b/i, 'food', 0.9],
    [/\b(starbucks|mcdonalds|kfc|subway|dominos|pizzahut|burgerking|zomato|swiggy|ubereats)\b/i, 'food', 0.95],

    // Shopping
    [/\b(shop|buy|bought|purchase|order|amazon|flipkart|myntra|ajio|zara|h&m|clothes|dress|shirt|jeans)\b/i, 'shopping', 0.9],
    [/\b(mall|store|outlet|sale|discount|deal|offer|fashion|apparel|accessories|electronics|gadget)\b/i, 'shopping', 0.85],

    // Groceries
    [/\b(grocery|supermarket|bigbasket|dmart|reliance|more|spar|hypermarket|vegetable|fruit|milk|bread|egg)\b/i, 'groceries', 0.9],

    // Travel
    [/\b(travel|trip|flight|hotel|booking|airbnb|train|bus|metro|cab|uber|ola|rental|vacation)\b/i, 'travel', 0.9],

    // Entertainment
    [/\b(movie|netflix|amazon prime|hotstar|theatre|cinema|concert|show|event|game|gaming)\b/i, 'entertainment', 0.9],

    // Health
    [/\b(doctor|hospital|clinic|pharmacy|medicine|drug|medical|checkup|test|lab|dentist)\b/i, 'health', 0.9],

    // Utilities
    [/\b(electricity|water|gas|internet|mobile|phone|broadband|wifi|cable|dth|recharge|bill)\b/i, 'utilities', 0.9],

    // Rent
    [/\b(rent|house rent|room rent|pg|hostel|lease|landlord|tenant|security deposit)\b/i, 'rent', 0.95],

    // Education
    [/\b(school|college|university|tuition|fees|course|class|udemy|coursera|books|stationary|fee)\b/i, 'education', 0.9],
  ];

  // Check for matches
  for (const [pattern, category, confidence] of patterns) {
    if (pattern.test(textLower)) {
      return { category, confidence };
    }
  }

  // Amount-based heuristics
  if (amount !== undefined) {
    if (amount > 0 && amount < 2000 && textLower.includes('food')) {
      return { category: 'food', confidence: 0.8 };
    }
    if (amount > 5000 && (textLower.includes('shop') || textLower.includes('buy'))) {
      return { category: 'shopping', confidence: 0.85 };
    }
  }

  // Default to other
  return { category: 'other', confidence: 0.5 };
};
