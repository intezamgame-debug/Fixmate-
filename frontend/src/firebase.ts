import { Platform } from "react-native";
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  initializeAuth,
  browserLocalPersistence,
  // @ts-ignore - RN persistence is exported at runtime
  getReactNativePersistence,
  type Auth,
} from "firebase/auth";
import { initializeFirestore, getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY!,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID!,
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let _auth: Auth;
try {
  if (Platform.OS === "web") {
    _auth = initializeAuth(app, { persistence: browserLocalPersistence });
  } else {
    _auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  }
} catch {
  // If already initialized (Fast Refresh), fall back
  _auth = getAuth(app);
}

export const auth = _auth;

// Firestore: auto-detect long polling so WebChannel network issues don't break the app
let _db;
try {
  _db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
} catch {
  _db = getFirestore(app);
}
export const db = _db;

export const storage = getStorage(app);
