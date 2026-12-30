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

## Worker registration fee

New workers accept the terms, enter their OTP and choose a simulated UPI or card payment. No payment credentials are collected.
The backend sets the amount through `REGISTRATION_FEE_INR` (default ₹399).
The mock receipt is saved with the worker profile. No money moves and no subscription is activated.
Keep `MOCK_PAYMENTS=true` for this flow. With mock payments disabled, new registrations are unavailable until a live checkout is integrated. Existing workers can still sign in.

## Worker job preferences

The jobs page and signed-in home page show workers their selected categories and matching jobs in their preferred locations. Workers can edit both selections in their profile. A district without a selected taluka covers the entire district. Workers with no categories or no locations selected see no jobs. Subscription requirements for full details and requests still apply.
