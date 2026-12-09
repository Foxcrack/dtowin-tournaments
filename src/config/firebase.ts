import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, browserLocalPersistence, setPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBHW2HsP2T6DOwLaOYloqZFerFmU_UA4kE',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'dtowin-tournament.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'dtowin-tournament',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'dtowin-tournament.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '991226820083',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:991226820083:web:6387773cf8c76a0f6ace86',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-R4Q5YKZXGY',
};

export const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.warn('No se pudo configurar persistencia local de Firebase Auth:', error);
});
