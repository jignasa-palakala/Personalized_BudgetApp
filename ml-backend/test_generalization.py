import urllib.request
import json

url = "http://127.0.0.1:8000/predict"

test_cases = [
    # Generalisation tests (unseen inputs)
    "buying a new pen",               # Expect: shopping
    "cab to office",                  # Expect: travel
    "popcorn at cinema",              # Expect: entertainment
    "paying house help",              # Expect: rent/others
    "received interest",              # Expect: income
    "salary credited",                # Expect: income
    "shopping at dmart",              # Expect: shopping
    "purchased new shoes",            # Expect: shopping
    "paid electricity bill",          # Expect: utilities
    "doctor consultation fee",        # Expect: health
    "bought vegetables",              # Expect: food
    "unknown expense description"     # Expect: others/shopping
]

with open("test_generalization_results.txt", "w") as f:
    f.write(f"{'Input':<30} | {'Predicted':<15} | {'Confidence':<10}\n")
    f.write("-" * 65 + "\n")

    for text in test_cases:
        payload = {"text": text}
        data = json.dumps(payload).encode('utf-8')
        req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'})

        try:
            with urllib.request.urlopen(req) as response:
                if response.status == 200:
                    result = json.loads(response.read().decode('utf-8'))
                    line = f"{text:<30} | {result['category']:<15} | {result['confidence']:.4f}\n"
                    f.write(line)
                    print(line.strip())
                else:
                    f.write(f"{text:<30} | Error: {response.status}\n")
        except Exception as e:
            f.write(f"{text:<30} | Failed: {e}\n")
