/**
 * Live Firebase accessors (modular API, @react-native-firebase v25).
 * Only reached when USE_MOCKS === false. Kept lazy so mock builds never touch
 * native Firebase. Emulator wiring is applied once, guarded by USE_EMULATOR.
 */
import { getApp } from '@react-native-firebase/app';
import {
  getAuth,
  connectAuthEmulator,
  type Auth,
} from '@react-native-firebase/auth';
import {
  getFirestore,
  connectFirestoreEmulator,
} from '@react-native-firebase/firestore';
import {
  getFunctions,
  connectFunctionsEmulator,
  httpsCallable,
} from '@react-native-firebase/functions';
import { getStorage, connectStorageEmulator } from '@react-native-firebase/storage';
import { FIREBASE, USE_EMULATOR, EMULATOR } from '../config';

let wired = false;

export function app() {
  return getApp();
}

export function authRef(): Auth {
  wire();
  return getAuth();
}

export function firestoreRef() {
  wire();
  return getFirestore();
}

export function functionsRef() {
  wire();
  // Functions are deployed to asia-south1 (see backend setGlobalOptions).
  return getFunctions(getApp(), FIREBASE.functionsRegion);
}

export function storageRef() {
  wire();
  return getStorage();
}

/** Typed callable helper. */
export function callable<TIn extends object, TOut>(name: string) {
  const fn = httpsCallable<TIn, TOut>(functionsRef(), name);
  return async (data: TIn): Promise<TOut> => {
    const res = await fn(data);
    return res.data;
  };
}

/** Connect to the local emulator suite exactly once (dev only). */
function wire() {
  if (wired || !USE_EMULATOR) {
    wired = true;
    return;
  }
  wired = true;
  const { host } = EMULATOR;
  connectAuthEmulator(getAuth(), `http://${host}:${EMULATOR.authPort}`);
  connectFirestoreEmulator(getFirestore(), host, EMULATOR.firestorePort);
  connectFunctionsEmulator(
    getFunctions(getApp(), FIREBASE.functionsRegion),
    host,
    EMULATOR.functionsPort,
  );
  connectStorageEmulator(getStorage(), host, EMULATOR.storagePort);
}
