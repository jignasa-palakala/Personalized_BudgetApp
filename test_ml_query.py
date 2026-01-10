import urllib.request
import json
import sys

try:
    url = 'http://127.0.0.1:8000/predict'
    data = {'text': 'school fees', 'amount': 5000}
    json_data = json.dumps(data).encode('utf-8')
    
    req = urllib.request.Request(url, data=json_data, headers={'Content-Type': 'application/json'})
    
    with urllib.request.urlopen(req) as response:
        result = response.read().decode('utf-8')
        print(f"Status: {response.status}")
        print(f"Response: {result}")
        
except Exception as e:
    print(f"Error: {e}")
