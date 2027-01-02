# RatnaSagar V2 — Frontend ↔ Firebase Backend Handoff

Connected to existing Firebase project **`ratnasagar-mangoes`**, Cloud Functions region **`asia-south1`** (no backend redeployed, no new Firebase project created).

---

## 1. Environment Variables (Required on Vercel / Local `.env`)

`.env` is safely gitignored (`.gitignore` updated). Configure these exact keys on Vercel or in local `.env` (template: `.env.example`):

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=ratnasagar-mangoes.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=ratnasagar-mangoes
VITE_FIREBASE_STORAGE_BUCKET=ratnasagar-mangoes.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=235075618330
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_EMULATOR=false
```

No `VITE_RAZORPAY_KEY_ID` is needed — `createPendingOrder` returns `razorpayKeyId` dynamically.

---

## 2. Required Firestore Composite Index Update

Confirmed live during browser testing on `/orders` and `/profile`. Add this entry to `Backend/firestore.indexes.json` and deploy indexes:

```json
{
  "collectionGroup": "orders",
  "queryScope": "COLLECTION",
  "fields": [
    { "fieldPath": "userId", "order": "ASCENDING" },
    { "fieldPath": "createdAt", "order": "DESCENDING" }
  ]
}
```

Existing index already in `Backend/firestore.indexes.json`:
- `orders`: `payment.status ASC`, `reservation.expiresAt ASC`

*(A safe client-side fallback runs automatically until the index finishes building.)*

---

## 3. Connected Cloud Functions (`asia-south1` — All 18 Callables)

**Customer (`src/services/firestore/customerApi.js`):**
- `getCheckoutQuote`
- `createPendingOrder`
- `verifyRazorpayPayment`
- `verifyRazorpayPaymentFailure`

**Admin (`src/services/firestore/adminApi.js`):**
- `saveLocation`, `saveServiceArea`, `setLocationShippingFee`
- `saveLocationCatalogItem`, `updateLocationItemPricing`
- `initializeInventory`, `addInventoryStock`, `setInventoryStock`, `updateInventorySettings`
- `previewBulkLocationData`, `applyBulkLocationData`
- `updateOrderStatus`, `cancelOrder`, `recordManualRefund`

*(Scheduled job `reconcilePendingRazorpayOrders` is intentionally not exposed in the UI.)*

---

## 4. Storage & Direct Firestore Rules Notes

- **Product images:** Uploaded via `uploadBytesResumable` to `products/{productId}/{filename}` and stored as paths in `products/{productId}.imagePaths` array; rendered via `getDownloadURL()` with local image fallback.
- **Confirmed deployed rules gaps (kept non-breaking in UI):**
  - `orders/{orderId}` has `allow write: if false` → post-delivery customer feedback writes are disabled in live mode.
  - `adminSettings/{id}` is read-only for admins; no callable currently updates it.
  - `adminLogs` and `enquiries` are not in deployed `firestore.rules` (denied by default rule).
  - `shippingRules/{loc}/rules/flat` is admin-only read; customers receive authoritative shipping solely through `getCheckoutQuote`.

---

## 5. Seed Checklist Before Testing Live Razorpay Checkout

Live `ratnasagar-mangoes` currently returns `0` active docs for `locations`, `serviceAreas`, and `products`. Sign in at `#/admin/login` with a verified **`admin: true`** account and seed:
1. **Locations (`#/admin/locations`):** Create active location (e.g. `Pune`), flat shipping fee (`₹` → paise), and serviceable pincode (e.g. `411004`).
2. **Catalogue (`#/admin/catalogue`):** Create global product (`alphonso`) + variety (`Medium`) + upload image to Storage.
3. **Prices (`#/admin/pricing`):** Create `locationCatalog` item (inactive) → set actual/discounted prices in ₹ → click **Active**.
4. **Inventory (`#/admin/inventory`):** Initialize SKU → **Add Stock** (whole dozens).
5. **Customer checkout (`#/shop` → `#/checkout`):** Select seeded pincode → add item → authoritative `getCheckoutQuote` → `createPendingOrder` → real **Razorpay Checkout** opens!

---

## 6. Deployment Notes for Vercel / GitHub Pages

- Add production domain(s) under **Firebase Console → Authentication → Settings → Authorized domains** for Google Sign-In.
- App uses **`HashRouter`** (`#/shop`, `#/admin`), so deep links work cleanly on both Vercel and GitHub Pages without extra rewrite rules.
- Build command: `npm run build` (outputs to `docs/`).
