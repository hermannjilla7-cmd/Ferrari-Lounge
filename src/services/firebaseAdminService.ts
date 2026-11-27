import { isFirebaseConfigured, loadFirebaseServices } from './firebaseClient';

const ADMIN_EMAIL = 'hermannjilla7@gmail.com';

export interface FirebaseAdminIdentity {
  uid: string;
  email: string;
  displayName: string;
}

export const signInFirebaseAdmin = async (
  email: string,
  password: string
): Promise<FirebaseAdminIdentity | null> => {
  if (email.trim().toLowerCase() !== ADMIN_EMAIL) {
    throw new Error(`Utilisez le compte administrateur ${ADMIN_EMAIL}.`);
  }
  if (!isFirebaseConfigured) {
    throw new Error('Firebase n’est pas encore configuré.');
  }

  const [services, authSdk, firestoreSdk] = await Promise.all([
    loadFirebaseServices(),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  if (!services) throw new Error('Firebase n’est pas encore configuré.');
  const credential = await authSdk.signInWithEmailAndPassword(services.auth, email.trim(), password);
  const adminDocument = await firestoreSdk.getDoc(firestoreSdk.doc(services.firestore, 'admins', credential.user.uid));
  if (!adminDocument.exists() || adminDocument.data().role !== 'admin') {
    await authSdk.signOut(services.auth);
    return null;
  }

  return {
    uid: credential.user.uid,
    email: credential.user.email || email.trim(),
    displayName: adminDocument.data().displayName || credential.user.displayName || email.trim(),
  };
};

export const getCurrentFirebaseAdmin = async (): Promise<FirebaseAdminIdentity | null> => {
  if (!isFirebaseConfigured) return null;
  const [services, firestoreSdk] = await Promise.all([loadFirebaseServices(), import('firebase/firestore')]);
  const user = services?.auth.currentUser;
  if (!services || !user) return null;
  if (user.email?.toLowerCase() !== ADMIN_EMAIL) return null;
  const adminDocument = await firestoreSdk.getDoc(firestoreSdk.doc(services.firestore, 'admins', user.uid));
  if (!adminDocument.exists() || adminDocument.data().role !== 'admin') return null;

  return {
    uid: user.uid,
    email: user.email || '',
    displayName: adminDocument.data().displayName || user.displayName || user.email || 'Admin',
  };
};

export const signOutFirebaseAdmin = async (): Promise<void> => {
  const services = await loadFirebaseServices();
  if (services) {
    const authSdk = await import('firebase/auth');
    await authSdk.signOut(services.auth);
  }
};
