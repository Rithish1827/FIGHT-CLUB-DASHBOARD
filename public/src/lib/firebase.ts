import { initializeApp } from "firebase/app";
import { getAuth, setPersistence, browserLocalPersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAnalytics } from "firebase/analytics";
import { getMessaging, isSupported } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyBdE4-6zJic4mgMTbh8FhqcUjazwuSt3UA",
  authDomain: "fight-club-dashboard.firebaseapp.com",
  projectId: "fight-club-dashboard",
  storageBucket: "fight-club-dashboard.firebasestorage.app",
  messagingSenderId: "29282084590",
  appId: "1:29282084590:web:111e36350f145117f7b5ff",
  measurementId: "G-B4JVQ6V6DF"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.error("Auth persistence error:", error);
});
export const db = getFirestore(app);
export const storage = getStorage(app);

export let messaging: any = null;
if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) {
      messaging = getMessaging(app);
    }
  });
}

export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
  import('firebase/auth').then(({ connectAuthEmulator }) => {
    connectAuthEmulator(auth, "http://127.0.0.1:9099");
  });
  import('firebase/firestore').then(({ connectFirestoreEmulator }) => {
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  });
  import('firebase/storage').then(({ connectStorageEmulator }) => {
    connectStorageEmulator(storage, '127.0.0.1', 9199);
  });
}
