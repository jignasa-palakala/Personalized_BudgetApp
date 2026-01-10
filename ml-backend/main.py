from fastapi import FastAPI
from pydantic import BaseModel
import joblib

# ✅ THIS LINE IS WHAT UVICORN NEEDS
app = FastAPI()

# Load the ML model
global model, vectorizer
print("Loading model from disk...")
model = joblib.load("category_model.pkl")
vectorizer = joblib.load("vectorizer.pkl")
print("Model loaded successfully.")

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
