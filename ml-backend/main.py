from fastapi import FastAPI
from pydantic import BaseModel
import joblib

# ✅ THIS LINE IS WHAT UVICORN NEEDS
app = FastAPI()

# Load model artifacts
model = joblib.load("category_model.pkl")
vectorizer = joblib.load("vectorizer.pkl")

class PredictRequest(BaseModel):
    text: str

@app.post("/predict")
def predict(req: PredictRequest):
    vec = vectorizer.transform([req.text])
    probs = model.predict_proba(vec)[0]

    category = model.classes_[probs.argmax()]
    confidence = float(probs.max())

    return {
        "category": category,
        "confidence": confidence
    }
