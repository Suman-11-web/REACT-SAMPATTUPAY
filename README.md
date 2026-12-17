# SampattuPay Store — React 18 + Vite Embedded UPI Checkout Starter Kit

A premium, ready-to-run **React 18 + Vite** storefront and embedded UPI checkout starter kit powered by **SampattuPay (`payment.js`)**.

Drop in your `VITE_SAMPATTUPAY_API_KEY` via `.env`, run `npm run dev`, and launch a zero-MDR UPI checkout experience with live status polling, a Verified Trust Badge, 1-click Order Bumps, and Mobile UPI Deep Links.

---

## Features Included

- **Embedded `payment.js` Modal Checkout (`src/hooks/useSampattuPay.js`)**: Dynamically loads SampattuPay's drop-in `payment.js` SDK, tracks readiness, and launches `PaymentGateway.pay(...)` with `onPaid`, `onStay`, and `onCancel` handlers.
- **Live Status Polling (`src/hooks/useOrderStatusPolling.js` + `LiveStatusPoller`)**: Polls your backend status endpoint (`VITE_ORDER_STATUS_API_TEMPLATE`) every 2.5 seconds with a visual 4-stage live progress tracker (`Order Created → UPI QR Live → UTR Checking → Confirmed`).
- **SampattuPay Verified Trust Badge (`VerifiedTrustBadge`)**: Animated security shield with Zero-MDR UPI, 256-bit TLS, and HMAC-SHA256 verification guarantees.
- **1-Click Order Bump UI (`OrderBumpCard`)**: High-converting checkout add-ons (Priority Express Dispatch + Accidental Shield, Premium Gift Box) that dynamically recalculate payable totals before opening `payment.js`.
- **Mobile UPI Deep Links (`MobileUpiDeepLinks`)**: Generates NPCI-compliant `upi://pay` links plus app-specific launchers for **PhonePe, Google Pay, Paytm, BHIM, CRED, and Any UPI App**, with 1-click Copy UPI ID & Copy `upi://` URI buttons.
- **Complete Storefront Experience**: 7 demo products (including the **₹1 Live UPI Test Pass**), live search, category pills, slide-over Cart Drawer, promo codes (`PAYLOOM10`, `WELCOME200`, `FREESHIP`), Light/Dark theme toggle, Printable Verified Receipt, Order History, and a **Live SDK Inspector** tab.

---

## Quickstart

```bash
npm install
cp .env.example .env
# Paste your VITE_SAMPATTUPAY_API_KEY in .env
npm run dev
```

Open `http://localhost:5173`.

---

## Build & Run Tests

```bash
npm test         # Runs Node built-in unit tests for UPI deep links & checkout math
npm run build    # Produces optimized production bundle in dist/
npm run preview  # Previews the production build locally
```

---

## Environment Variables (`.env`)

| Variable | Description |
|---|---|
| `VITE_SAMPATTUPAY_API_KEY` | Your SampattuPay public gateway key (`pk_test_...` or `pk_live_...`) |
| `VITE_SAMPATTUPAY_SDK_URL` | Drop-in SDK URL (default: `https://payloom.pythonanywhere.com/payment.js`) |
| `VITE_MERCHANT_UPI_ID` | Merchant VPA for Mobile 1-Tap UPI Deep Links (e.g. `merchant@upi`) |
| `VITE_MERCHANT_NAME` | Merchant display name shown in mobile UPI apps |
| `VITE_ORDER_STATUS_API_TEMPLATE` | Optional backend polling URL (e.g. `http://localhost:3000/api/orders/{orderId}/status`) |
| `VITE_STORE_NAME` | Storefront title displayed in header & checkout modal |
