"""SafariAI backend — Flask API + Africa's Talking SMS proxy."""
import os, json
from dotenv import load_dotenv
load_dotenv()
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

FRONTEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'frontend'))

app = Flask(__name__)
CORS(app)

# Africa's Talking config (keep secret — never expose to frontend)
AT_USERNAME = os.getenv('AT_USERNAME', 'sandbox')
AT_API_KEY = os.getenv('AT_API_KEY', '')
AT_SENDER_ID = os.getenv('AT_SENDER_ID', '')

BOOKINGS_FILE = os.path.join(os.path.dirname(__file__), '..', 'database', 'bookings.json')

def send_sms(phone, message):
    """Send SMS via Africa's Talking API."""
    import requests
    url = 'https://api.africastalking.com/version1/messaging'
    headers = {
        'ApiKey': AT_API_KEY,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
    }
    payload = {
        'username': AT_USERNAME,
        'to': phone,
        'message': message
    }
    if AT_SENDER_ID:
        payload['from'] = AT_SENDER_ID
    try:
        r = requests.post(url, headers=headers, data=payload, timeout=15)
        return r.status_code, r.json()
    except Exception as e:
        return 500, {'error': str(e)}

@app.route('/')
def index():
    return send_from_directory(FRONTEND_DIR, 'index.html')

@app.route('/<path:filename>')
def static_files(filename):
    return send_from_directory(FRONTEND_DIR, filename)

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'service': 'SafariAI'})

@app.route('/api/book', methods=['POST'])
def book():
    data = request.get_json(force=True)
    required = ['name', 'phone', 'safariName', 'startDate']
    for f in required:
        if not data.get(f):
            return jsonify({'error': f'missing {f}'}), 400

    # Persist booking
    os.makedirs(os.path.dirname(BOOKINGS_FILE), exist_ok=True)
    bookings = []
    if os.path.exists(BOOKINGS_FILE):
        with open(BOOKINGS_FILE) as fh:
            bookings = json.load(fh)
    bookings.append(data)
    with open(BOOKINGS_FILE, 'w') as fh:
        json.dump(bookings, fh, indent=2)

    # Send SMS confirmation
    msg = (f"Hi {data['name']}, your SafariAI booking is confirmed!\n"
           f"Safari: {data['safariName']}\n"
           f"Start: {data['startDate']}\n"
           f"Participants: {data.get('participants', 1)}\n"
           f"Thank you for choosing Tanzania tourism. Karibu!")
    code, resp = send_sms(data['phone'], msg)

    return jsonify({'ok': True, 'sms_status': code, 'sms_response': resp, 'booking': data}), 201

try:
    import anthropic
    HAS_ANTHROPIC = True
except ImportError:
    HAS_ANTHROPIC = False

AI_SYSTEM = ("You are SafariAI, a friendly Tanzania tourism assistant replying by SMS. "
             "Keep replies under 160 characters, concise, warm, use Swahili greetings occasionally. "
             "Help users browse/book safaris (Serengeti, Ngorongoro, Kilimanjaro, Zanzibar, Tarangire). "
             "If asked to book, ask for name, dates, participants. Never exceed 160 chars.")

def ai_reply(text):
    # Try Ollama (local, free) first
    try:
        import requests
        r = requests.post('http://localhost:11434/api/generate',
                          json={'model': 'qwen2.5-coder:3b', 'prompt': AI_SYSTEM + '\n\nUser: ' + text + '\nAssistant:', 'stream': False},
                          timeout=30)
        if r.ok:
            reply = r.json().get('response', '').strip()[:160]
            if reply:
                return reply
    except Exception as e:
        print('Ollama unavailable:', e)
    # Try Anthropic if key present
    api_key = os.getenv('ANTHROPIC_API_KEY', '')
    if HAS_ANTHROPIC and api_key:
        try:
            client = anthropic.Anthropic(api_key=api_key)
            msg = client.messages.create(
                model='claude-haiku-4-5-20251001',
                max_tokens=80,
                system=AI_SYSTEM,
                messages=[{'role': 'user', 'content': text}]
            )
            return msg.content[0].text.strip()[:160]
        except Exception as e:
            print('AI error:', e)
    t = text.lower()
    if any(w in t for w in ['hi', 'hello', 'habari', 'jambo']):
        return "Karibu SafariAI! Text BOOK for packages, or ask about Serengeti, Ngorongoro, Kilimanjaro, Zanzibar."
    if 'book' in t:
        return "Packages: 1)Serengeti 5d $1850 2)Ngorongoro 3d $950 3)Kilimanjaro 7d $2400. Reply number+dates to book."
    if 'help' in t:
        return "SafariAI TZ tourism. Text BOOK to browse. Web: https://7968-197-186-15-136.ngrok-free.app"
    return "Thanks! Ask about safaris or text BOOK. Karibu Tanzania!"

@app.route('/api/sms/incoming', methods=['POST'])
def sms_incoming():
    """Africa's Talking incoming SMS callback (shortcode 42018) — AI-powered replies."""
    data = request.form.to_dict() or (request.get_json(silent=True) or {})
    print('Incoming SMS:', data)
    phone = data.get('from') or data.get('phoneNumber') or data.get('msisdn')
    text = (data.get('text') or data.get('message') or '').strip()
    reply = ai_reply(text)
    print('Reply:', reply)
    if phone:
        send_sms(phone, reply)
    return jsonify({'ok': True}), 200

@app.route('/api/sms/delivery', methods=['POST'])
def sms_delivery():
    """Africa's Talking SMS delivery report callback."""
    data = request.form.to_dict() or (request.get_json(silent=True) or {})
    print('SMS delivery report:', data)
    return jsonify({'ok': True}), 200

@app.route('/api/bookings', methods=['GET'])
def list_bookings():
    if not os.path.exists(BOOKINGS_FILE):
        return jsonify([])
    with open(BOOKINGS_FILE) as fh:
        return jsonify(json.load(fh))

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)