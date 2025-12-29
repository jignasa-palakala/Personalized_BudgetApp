export type Category =
  | "food"
  | "groceries"
  | "shopping"
  | "travel"
  | "rent"
  | "entertainment"
  | "health"
  | "utilities"
  | "other";

/**
 * IMPORTANT RULES:
 * - NO generic words like "order", "payment" in food
 * - Brand names decide category
 * - Shopping brands MUST beat food
 */

export const CATEGORY_KEYWORDS: Record<Category, string[]> = {
  shopping: [
    "myntra",
    "amazon",
    "flipkart",
    "ajio",
    "nykaa",
    "meesho",
    "zudio",
    "westside",
    "pantaloons",
    "lifestyle",
    "decathlon",
    "hm",
    "h&m",
    "clothes",
    "shopping",
    "shoes",
    "dress",
    "electronics",
  ],

  food: [
    "zomato",
    "swiggy",
    "ubereats",
    "restaurant",
    "cafe",
    "pizza",
    "burger",
    "coffee",
    "lunch",
    "dinner",
    "breakfast",
  ],

  travel: [
    "uber",
    "ola",
    "rapido",
    "bus",
    "train",
    "flight",
    "metro",
    "taxi",
  ],

  entertainment: [
    "netflix",
    "spotify",
    "prime",
    "movie",
    "cinema",
    "hotstar",
    "youtube",
  ],

  health: [
    "hospital",
    "doctor",
    "clinic",
    "pharmacy",
    "medical",
    "medicine",
  ],

  utilities: [
    "electricity",
    "water",
    "wifi",
    "internet",
    "gas",
    "bill",
  ],

  rent: [
    "rent",
    "hostel",
    "pg",
    "apartment",
  ],

  groceries: [
    "grocery",
    "supermarket",
    "dmart",
    "bigbasket",
    "grofers",
    "spencers",
    "more",
    "reliance fresh",
    "big bazaar",
    "d-mart",
    "vegetables",
    "fruits",
    "milk",
    "bread",
    "eggs",
    "dairy",
  ],

  other: [],
};
