import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type User,
} from 'firebase/auth';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { isFirebaseConfigured, loadFirebaseServices } from './firebaseClient';

export interface CustomerIdentity {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  loyaltyOptIn: boolean;
}

const toCustomerIdentity = async (user: User): Promise<CustomerIdentity> => {
  const services = await loadFirebaseServices();
  if (!services) throw new Error('Firebase n’est pas encore configuré.');
  let loyaltyOptIn = false;
  try {
    const profile = await getDoc(doc(services.firestore, 'customers', user.uid));
    loyaltyOptIn = profile.exists() && profile.data().loyaltyOptIn === true;
  } catch (error) {
    console.warn('Customer loyalty profile could not be read:', error);
  }
  return {
    uid: user.uid,
    email: user.email || '',
    displayName: user.displayName || '',
    photoURL: user.photoURL,
    loyaltyOptIn,
  };
};

const requireFirebase = async () => {
  if (!isFirebaseConfigured) throw new Error('La connexion client n’est pas encore configurée.');
  const services = await loadFirebaseServices();
  if (!services) throw new Error('Connexion à Firebase impossible. Réessayez plus tard.');
  return services;
};

export const registerCustomerWithEmail = async (name: string, email: string, password: string) => {
  const services = await requireFirebase();
  const credential = await createUserWithEmailAndPassword(services.auth, email.trim(), password);
  await updateProfile(credential.user, { displayName: name.trim() });
  return toCustomerIdentity(credential.user);
};

export const signInCustomerWithEmail = async (email: string, password: string) => {
  const services = await requireFirebase();
  const credential = await signInWithEmailAndPassword(services.auth, email.trim(), password);
  return toCustomerIdentity(credential.user);
};

export const signInCustomerWithGoogle = async () => {
  const services = await requireFirebase();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(services.auth, provider);
  return toCustomerIdentity(credential.user);
};

export const saveCustomerLoyaltyProfile = async (identity: CustomerIdentity) => {
  const services = await requireFirebase();
  if (!identity.email) throw new Error('Une adresse e-mail vérifiée est nécessaire pour rejoindre le programme.');
  const reference = doc(services.firestore, 'customers', identity.uid);
  const existing = await getDoc(reference);
  const provider = services.auth.currentUser?.providerData.some((item) => item.providerId === GoogleAuthProvider.PROVIDER_ID)
    ? GoogleAuthProvider.PROVIDER_ID
    : EmailAuthProvider.PROVIDER_ID;

  await setDoc(reference, {
    uid: identity.uid,
    email: identity.email,
    displayName: identity.displayName,
    photoURL: identity.photoURL,
    loyaltyOptIn: true,
    provider,
    createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { ...identity, loyaltyOptIn: true };
};

export const withdrawCustomerLoyaltyProfile = async (uid: string) => {
  const services = await requireFirebase();
  await deleteDoc(doc(services.firestore, 'customers', uid));
};

export const getSignedInCustomer = async (user: User): Promise<CustomerIdentity> => toCustomerIdentity(user);

export const signOutCustomer = async () => {
  const services = await requireFirebase();
  const { signOut } = await import('firebase/auth');
  await signOut(services.auth);
};
