
export const CURRENCIES = [
    { label: "India (₹)", value: "₹", name: "INR" },
    { label: "USA ($)", value: "$", name: "USD" },
    { label: "Europe (€)", value: "€", name: "EUR" },
    { label: "UK (£)", value: "£", name: "GBP" },
    { label: "Japan (¥)", value: "¥", name: "JPY" },
];

export const EXCHANGE_RATES: Record<string, number> = {
    // Base: INR
    "INR": 1,
    "USD": 0.012, // 1 INR = ~0.012 USD
    "EUR": 0.011, // 1 INR = ~0.011 EUR
    "GBP": 0.0095, // 1 INR = ~0.0095 GBP
    "JPY": 1.75, // 1 INR = ~1.75 JPY
};

// Helper to get currency code from symbol
export const getCurrencyCode = (symbol: string): string => {
    const currency = CURRENCIES.find(c => c.value === symbol);
    return currency ? currency.name : "INR"; // Default to INR
};

export const convertAmount = (amount: number, fromSymbol: string, toSymbol: string): number => {
    if (fromSymbol === toSymbol) return amount;

    const fromCode = getCurrencyCode(fromSymbol);
    const toCode = getCurrencyCode(toSymbol);

    const rateFrom = EXCHANGE_RATES[fromCode] || 1;
    const rateTo = EXCHANGE_RATES[toCode] || 1;

    // Convert to Base (INR) then to Target
    // Amount in INR = Amount / Rate of From (since rates are relative to INR? No, wait)

    // Let's redefine rates relative to INR (Base = INR)
    // INR -> USD: amount * 0.012
    // USD -> INR: amount / 0.012

    // To convert From -> To:
    // Convert From -> Base (INR) -> To

    // If Base is INR:
    // Rate[INR] = 1
    // Rate[USD] = 0.012 (1 INR = 0.012 USD)

    // 100 USD to EUR?
    // 100 USD -> ? INR -> ? EUR
    // 100 USD = 100 / 0.012 INR = 8333 INR
    // 8333 INR = 8333 * 0.011 EUR = 91.6 EUR

    const amountInBase = amount / rateFrom;
    const amountInTarget = amountInBase * rateTo;

    return amountInTarget;
};
