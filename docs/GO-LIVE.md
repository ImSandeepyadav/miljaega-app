# MilJaega app — going from mocks to live Firebase

The app ships **mock-first**: `src/config/index.ts` has `USE_MOCKS = true`, so the
entire UI runs against an in-memory backend (`src/api/mock.ts`) with no Firebase.
Everything below is what to change to talk to the real backend
(`../miljaega` — Firebase project `miljaega-dev`, functions region `asia-south1`).

## 1. Flip the flag
`src/config/index.ts`:
```ts
export const USE_MOCKS = false;      // use real Firebase
export const USE_EMULATOR = true;    // true = local emulator suite, false = deployed
```
That is the only code change. The api/ layer swaps `mock.ts` for `live.ts`; every
screen keeps importing `{ api }` from `src/api` unchanged.

## 2. Native Firebase config files (required for real Firebase)
These come from the Firebase console for project **miljaega-dev** and are tied to
the app id **com.miljaega** (Android) / **com.miljaega** bundle id (iOS). They are
NOT in this repo — `android/app/google-services.json` here is a **placeholder with
dummy values** so the build wires up; replace it before hitting real Firebase.

- **Android:** download `google-services.json`, replace `android/app/google-services.json`.
- **iOS:** download `GoogleService-Info.plist`, add it to `ios/MilJaega/` and to the
  Xcode target; add Firebase init to `AppDelegate` and the Firebase pods (run
  `cd ios && pod install`). iOS Firebase wiring is completed alongside Part 2.

Keep real config files out of version control (add them to `.gitignore`).

## 3. Local emulator (recommended for dev)
The backend emulator suite is defined in `../miljaega/firebase.json`
(auth 9099, firestore 8080, functions 5001, storage 9199). Start it:
```bash
cd ../miljaega/functions && npm run serve
npm run seed:emulator     # in another shell — seeds categories + priceBands
```
With `USE_EMULATOR = true`, the app points at the host machine
(Android emulator → `10.0.2.2`; iOS simulator → change `EMULATOR.host` to `localhost`).

## 4. Deployed backend
Set `USE_EMULATOR = false`. Ensure the functions + rules are deployed
(`../miljaega/README.md`) and the real `google-services.json` targets `miljaega-dev`.

## 5. Razorpay (Part 4)
`react-native-razorpay` is installed in Part 4 (customer pay screen A7). The client
only needs the `keyId` + `razorpayOrderId` returned by `selectReplyAndCreatePayment`;
the platform commission is never sent to the client.
