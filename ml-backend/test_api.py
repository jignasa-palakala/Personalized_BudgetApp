import urllib.request
import json

url = "http://127.0.0.1:8000/predict"

test_cases = [
    "salary credited",
    "monthly salary",
    "freelance payment",
    "groceries from walmart",
    "flight to mumbai",
    "netflix subscription",
    "gym membership",
    "money transfer to friend",
    "unknown expense"
]

print(f"{'Input':<30} | {'Predicted':<15} | {'Confidence':<10}")
print("-" * 65)

for text in test_cases:
    payload = {"text": text}
    data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'})

    try:
        with urllib.request.urlopen(req) as response:
            if response.status == 200:
                result = json.loads(response.read().decode('utf-8'))
                print(f"{text:<30} | {result['category']:<15} | {result['confidence']:.4f}")
            else:
                print(f"{text:<30} | Error: {response.status}")
    except Exception as e:
        print(f"{text:<30} | Failed: {e}")
