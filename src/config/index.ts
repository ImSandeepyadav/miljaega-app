/**
 * App configuration & the single mock/live switch.
 *
 * USE_MOCKS = true  -> the api/ layer serves typed in-memory data (no Firebase
 *                      network). Lets the UI run before/without a backend.
 * USE_MOCKS = false -> the api/ layer talks to real Firebase (Auth, Firestore,
 *                      Functions, Storage) in region `asia-south1`.
 *
 * Flipping to live is ONE change here (plus dropping in the native Firebase
 * config files — see docs/GO-LIVE.md).
 */
export const USE_MOCKS = true;

/** Firebase project + function region. Matches the backend (miljaega/.firebaserc). */
export const FIREBASE = {
  projectId: 'miljaega-dev',
  functionsRegion: 'asia-south1',
} as const;

/**
 * Point the app at the local Firebase emulator suite (miljaega/firebase.json).
 * Only honored when USE_MOCKS === false and USE_EMULATOR === true.
 * Android emulator reaches the host machine via 10.0.2.2.
 */
export const USE_EMULATOR = false;
export const EMULATOR = {
  host: '10.0.2.2', // iOS simulator: use 'localhost'
  authPort: 9099,
  firestorePort: 8080,
  functionsPort: 5001,
  storagePort: 9199,
} as const;

/** Business defaults mirrored from the contract (display only; server enforces). */
export const DEFAULTS = {
  platformFeePct: 6, // never shown to customers
  requestExpiryHours: 24,
  matchRadiusKm: 3,
  currency: 'INR',
} as const;

/**
 * Fallback area/geo used when the profile has none set. Real GPS capture is a
 * later enhancement; requests need a geo, so we default to the seeded live area.
 */
export const DEFAULT_LOCATION = {
  area: 'Sector 14, Gurugram',
  geo: { lat: 28.4595, lng: 77.0266 },
} as const;
