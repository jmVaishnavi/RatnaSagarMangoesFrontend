# RatnaSagar Mangoes — Production Launch Checklist

## 1. Admin Console Access
- **Public footer link removed** so regular customers never see `/admin`.
- **Code-split via `React.lazy()`** in `src/App.jsx`: customers do NOT download any admin JS bundles until `/#/admin` is explicitly visited.
- **Admin URL:**
  - Local dev: `http://localhost:5173/RatnaSagarMangoesFrontend/#/admin`
  - GitHub Pages: `https://jmvaishnavi.github.io/RatnaSagarMangoesFrontend/#/admin`
  - Recommended: bookmark this URL on the owner's device.

## 2. Deploy Storefront + Admin Build to GitHub Pages
```powershell
cd d:\yaji-react
npm run build
git add .
git commit -m "Production release: lazy-split admin console, remove footer link, add Firestore rules"
git push origin main
```
Ensure **GitHub Repo → Settings → Pages → Source** is set to **Branch: `main`**, **Folder: `/docs`**.

## 3. Connect Firebase Backend (When Ready)
1. Install SDK: `npm install firebase`
2. Copy `.env.example` → `.env` and fill in your Firebase project keys (`VITE_FIREBASE_*`).
3. Uncomment the `FIREBASE_CONNECT` blocks in `src/services/firebaseService.js`.
4. Deploy the locked security rules included in **`firestore.rules`**:
   ```powershell
   firebase deploy --only firestore:rules
   ```
5. Grant the owner account the `{ admin: true }` custom claim via Firebase Admin SDK so ONLY the owner can change mango prices, discounts, delivery statuses, and read enquiries.
   - Once Firebase keys are configured, `AdminLoginPage.jsx` automatically clears the prefilled demo email and hides the local preview credential box.

## 4. Connect Online Payment Gateway (Razorpay)
Replace the simulated payment step in `src/pages/Checkout.jsx` with your live Razorpay Checkout handler and verify payment signatures on a Cloud Function / backend before setting `paymentStatus: 'paid'`.

## 5. Optional Future Scale: Separate Subdomain
Because all admin code is already cleanly isolated in `src/admin/`, you can later split it out to its own app hosted on `https://admin.ratnasagarmangoes.in` pointing to the same Firebase project.
