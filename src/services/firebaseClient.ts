import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const requiredConfig = [
  firebaseConfig.apiKey,
  firebaseConfig.authDomain,
  firebaseConfig.projectId,
  firebaseConfig.appId,
];

export const isFirebaseConfigured = requiredConfig.every(Boolean);

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
}

let servicesPromise: Promise<FirebaseServices | null> | undefined;

export const loadFirebaseServices = (): Promise<FirebaseServices | null> => {
  if (!isFirebaseConfigured) return Promise.resolve(null);
  if (!servicesPromise) {
    servicesPromise = Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
      import('firebase/firestore'),
    ]).then(([appSdk, authSdk, firestoreSdk]) => {
      const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(firebaseConfig);
      return {
        app,
        auth: authSdk.getAuth(app),
        firestore: firestoreSdk.getFirestore(app),
      };
    });
  }
  return servicesPromise;
};

export interface DatabaseStatus {
  isConfigured: boolean;
  provider: 'localStorage (Démo locale)' | 'Firebase (à configurer)' | 'Firebase (configuré)';
  message: string;
}

export const checkDatabaseStatus = (): DatabaseStatus => {
  if (isFirebaseConfigured) {
    return {
      isConfigured: true,
      provider: 'Firebase (configuré)',
      message: 'Firebase est configuré : les données du tableau de bord sont synchronisées avec Firestore.',
    };
  }

  return {
    isConfigured: false,
    provider: 'Firebase (à configurer)',
      message: 'Ajoutez les clés Firebase dans .env.local pour connecter Authentication et Firestore.',
  };
};
