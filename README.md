# SafariAI 🦁

Offline-first Tanzanian safari booking app with SMS confirmation via Africa's Talking.

## Run locally

### Backend
```bash
cd backend
pip install -r requirements.txt
python app.py   # http://localhost:5000
```

### Frontend
Serve the `frontend/` folder (e.g. `python -m http.server 8000` inside it), then open http://localhost:8000.

### ngrok (for SMS delivery callbacks)
```bash
ngrok http 5000
```
Paste the resulting URL + `/api/sms/delivery` into Africa's Talking callback settings.

## SMS (Africa's Talking)
Credentials live in `backend/.env` (gitignored). Sandbox only delivers to registered test numbers.