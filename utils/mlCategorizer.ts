type MLResult = {
  category: string;
  confidence: number;
};

const ML_URL = "http://10.0.2.2:8000/predict"; 
// Android emulator
// If physical phone: replace with your laptop IP (e.g. http://192.168.1.5:8000/predict)
// iOS simulator: http://localhost:8000/predict

export const mlCategorize = async (
  text: string
): Promise<MLResult | null> => {
  try {
    const res = await fetch(ML_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    if (!res.ok) return null;

    return await res.json();
  } catch {
    return null;
  }
};
