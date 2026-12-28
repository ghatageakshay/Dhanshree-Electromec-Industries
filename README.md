# Dhanashree Electromech Industry — Job Portal (Phase 1)

Mobile-first web application, subscription job portal, WhatsApp alerts, and admin panel for **Dhanashree Electromech Industry (धनश्री इलेक्ट्रॉमेक इंडस्ट्री)**, Government Contractor.

## Client Logo Setup
Place the client-supplied logo file at:
`frontend/public/logo.png`

## Quick Start (Phase 1)

### 1. Backend
```bash
cd backend
cp .env.example .env
# Update MONGODB_URI in .env if using MongoDB Atlas
npm install
npm run seed
npm run dev
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### 3. Tests & Build
```bash
cd backend
npm test

cd ../frontend
npm run build
```
