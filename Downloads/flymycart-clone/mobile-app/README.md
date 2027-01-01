# Globe Courier mobile app (React Native + Expo)

A separate Android and iPhone front end. It uses the **same backend and database** as the website
(`https://flymycart-api.vercel.app`). It does not change any website or backend code.

## Run it on your phone
1. Install **Node.js LTS** on your computer and **Expo Go** on your phone.
2. In this folder run `npm install`, then `npx expo start`.
3. Android: scan the QR code in Expo Go. iPhone: scan it with the Camera app.
   Use the same Wi-Fi. If it does not connect, run `npx expo start --tunnel`.

Bookings and orders you make are saved in the real database.

## Change the name and contact details
- `src/brand.ts`: name, WhatsApp number, phone, email, branches, picture address, demo notice.
- `app.json`: app name, `bundleIdentifier` and `package`. Choose the last two before the first store upload.
- `assets/`: app icon.

To use another backend, copy `.env.example` to `.env` and edit it.

## Make an installable Android file (APK)
```
npm install -g eas-cli
eas login
eas build -p android --profile preview
```
For the stores use `eas build -p android --profile production` or `-p ios`.

## Before publishing
- Blog articles live in `src/blog.json`. Pages published in Admin > SEO pages appear in the blog by themselves.
- Replace the placeholder Terms and Privacy text (`src/screens/account.tsx`).
- Add account deletion. The backend has no endpoint for it yet, and both app stores require it.
- Prices are estimates from `backend/app/rates.py`, not live carrier rates.
- There is no online payment. The team confirms payment after the order.
- Offer codes are shown, but the backend does not save a code on a booking.
