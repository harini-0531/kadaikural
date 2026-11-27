# KadaiKural – Voice Assistant for Small Shop Owners

KadaiKural is a small voice-first shop management prototype. A shopkeeper can speak or type a sale, review the detected products and quantities, confirm it, and see sales and inventory update.

## Features

- Voice input using the browser Web Speech API where supported
- English (India) and Tamil language selection
- Manual text-entry fallback
- Product and quantity matching for the demo catalogue
- Editable review screen before saving a sale
- Sale total calculation and stock deduction
- Low-stock indicators, daily summary, and recent sales
- Local browser storage for demo data
- Docker Compose setup; no API keys or `.env` file required

## Run with Docker

Requirements: Docker Desktop or Docker Engine with the Compose plugin.

From this folder, run:

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000).

To stop the app, press `Ctrl+C`, then run:

```bash
docker compose down
```

## Run without Docker for development

You can open the folder in VS Code and use the Live Server extension, or run a simple static server from this folder:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## Demo voice command

Try this sample in English:

> I sold 2 rice packets and 1 oil bottle.

The initial sample prices are ₹50 per rice packet, ₹120 per oil bottle, ₹30 per milk packet, and ₹45 per sugar packet. These are demo values and can be changed in `script.js`.

The prototype supports common English quantity words and basic Tamil product names and number words. Recognition quality and language availability depend on the browser and its speech service. If voice recognition is unavailable, type the same sentence into the text field.

## Important notes

- Speech recognition support varies by browser. Use an up-to-date Chrome or Edge browser and allow microphone permission.
- Some browser speech-recognition implementations send audio to a remote recognition service. Do not use real customer or sensitive information in this demo.
- Sales and stock are stored in the browser's local storage on the device used for the demo. They are not synchronised across devices.
- This is a prototype, not a production accounting or inventory system.
- No secret keys or environment variables are required.

## Project structure

```text
KadaiKural/
├── index.html
├── style.css
├── script.js
├── Dockerfile
├── docker-compose.yml
└── README.md
```
