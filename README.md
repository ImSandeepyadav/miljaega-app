# MilJaega — Mobile app (React Native CLI)

Customer (A0–A17) + Shop (B1–B9) in one React Native 0.85 / TypeScript codebase
(new architecture). Backend + contract live in [`../miljaega`](../miljaega);
the frozen copy of the contract this app is built against is
[`docs/API-CONTRACT.md`](docs/API-CONTRACT.md).

## Architecture
```
src/
  config/        USE_MOCKS flag, Firebase project + emulator settings
  theme/         teal design tokens (colors, typography, spacing) — no hardcoded colors
  api/           typed api layer:
                   contract.ts  the MilJaegaApi interface (screens use only this)
                   types.ts     client mirror of backend Firestore shapes
                   mock.ts      in-memory backend (USE_MOCKS=true)
                   live.ts      real Firebase (Auth/Firestore/Functions/Storage)
                   firebase.ts  modular Firebase accessors + emulator wiring
                   index.ts     picks mock vs live from config
  store/         zustand session store, MMKV persistence
  navigation/    Root / Auth / Customer(tabs+stack) / Shop(tabs+stack)
  screens/       auth · customer · shop  (Step-0 placeholders per screen code)
  components/    shared UI (design system fills in from Part 1)
```

## Mock-first
`src/config/index.ts` → `USE_MOCKS = true`. The whole app runs with no backend.
Flipping to real Firebase is one flag change plus native config files —
see [`docs/GO-LIVE.md`](docs/GO-LIVE.md).

## Develop
```bash
npm start                 # Metro
npm run android           # build + run on Android device/emulator
npm run ios               # build + run on iOS simulator (after: cd ios && pod install)
```

## Verify (per-part gate)
```bash
npm run typecheck         # tsc --noEmit
npm run lint              # eslint
cd android && ./gradlew :app:assembleDebug   # Android debug build
```

## Build parts
0. ✅ Scaffold, theme tokens, typed api layer + mocks, navigation skeleton.
1. Design system + shared components.
2. Auth (Phone Auth + createProfile).
3. Customer: search → request → replies.
4. Customer: pay → track → confirm (Razorpay).
5. Customer: orders, profile/garage, notifications.
6. Shop app (dark-teal chrome).

Admin console (C1–C6) is a separate Next.js web app.
