import { CATEGORY_KEYWORDS, Category } from "@/constants/categories";

type Result = {
  category: Category;
  confidence: number;
};

/**
 * CATEGORY PRIORITY
 * Shopping must be checked BEFORE food
 */
const CATEGORY_PRIORITY: Category[] = [
  "shopping",
  "groceries",
  "food",
  "travel",
  "entertainment",
  "health",
  "utilities",
  "rent",
  "other",
];

export const smartCategorize = (text: string): Result => {
  const input = text.toLowerCase();

  let bestCategory: Category = "other";
  let bestScore = 0;

  for (const category of CATEGORY_PRIORITY) {
    const keywords = CATEGORY_KEYWORDS[category];

    let score = 0;
    for (const keyword of keywords) {
      if (input.includes(keyword)) {
        score++;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestCategory = category;
    }
  }

  return {
    category: bestCategory,
    confidence: Math.min(bestScore / 3, 1),
  };
};
