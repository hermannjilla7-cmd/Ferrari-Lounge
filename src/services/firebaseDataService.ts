import { isFirebaseConfigured, loadFirebaseServices } from './firebaseClient';

const listCollections: Record<string, { collection: string; publicField?: string; publicReadAll?: boolean }> = {
  ferrari_lounge_menu_v2: { collection: 'menuItems', publicField: 'isActive' },
  ferrari_lounge_themes_v2: { collection: 'tableThemes', publicField: 'isAvailable' },
  ferrari_lounge_vehicles_v2: { collection: 'vehicles', publicField: 'isAvailable' },
  ferrari_lounge_apartments_v2: { collection: 'apartments', publicField: 'isAvailable' },
  ferrari_lounge_services_v2: { collection: 'services', publicReadAll: true },
  ferrari_lounge_auto_services_v2: { collection: 'automotiveServices', publicField: 'isActive' },
  ferrari_lounge_events_v2: { collection: 'events', publicField: 'isActive' },
  ferrari_lounge_gallery_v2: { collection: 'gallery', publicReadAll: true },
  ferrari_lounge_reviews_v2: { collection: 'reviews', publicField: 'isApproved' },
  ferrari_lounge_reservations_v2: { collection: 'reservations' },
  ferrari_lounge_orders_v2: { collection: 'orders' },
  ferrari_lounge_rental_requests_v2: { collection: 'rentalRequests' },
  ferrari_lounge_apartment_requests_v2: { collection: 'apartmentRequests' },
  ferrari_lounge_assistance_requests_v2: { collection: 'assistanceRequests' },
  ferrari_lounge_messages_v2: { collection: 'messages' },
};

const singleDocuments: Record<string, { collection: string; id: string }> = {
  ferrari_lounge_establishment_v2: { collection: 'establishment', id: 'current' },
  ferrari_lounge_daily_special_v2: { collection: 'dailySpecial', id: 'current' },
};

let writeQueue = Promise.resolve();

export const syncStorageValueToFirebase = (key: string, serializedValue: string): Promise<void> => {
  if (!isFirebaseConfigured) return Promise.resolve();

  writeQueue = writeQueue.then(async () => {
    const services = await loadFirebaseServices();
    if (!services) return;
    const { doc, setDoc, writeBatch } = await import('firebase/firestore');
    const database = services.firestore;
    const listConfig = listCollections[key];
    if (listConfig) {
      const records: Array<Record<string, unknown>> = JSON.parse(serializedValue);
      const batch = writeBatch(database);

      records.forEach((record) => {
        if (record.id) {
          batch.set(doc(database, listConfig.collection, String(record.id)), record);
        }
      });
      await batch.commit();
      return;
    }

    const singleConfig = singleDocuments[key];
    if (singleConfig) {
      await setDoc(
        doc(database, singleConfig.collection, singleConfig.id),
        JSON.parse(serializedValue)
      );
    }
  }).catch((error: unknown) => {
    console.error('Firebase data sync failed:', error);
  });

  return writeQueue;
};

export const deleteFirebaseRecord = async (collectionName: string, id: string): Promise<void> => {
  if (!isFirebaseConfigured) return;
  const services = await loadFirebaseServices();
  if (!services) return;
  const { deleteDoc, doc } = await import('firebase/firestore');
  await deleteDoc(doc(services.firestore, collectionName, id));
};

export const loadFirebaseDataIntoLocalCache = async (isAdmin: boolean): Promise<void> => {
  if (!isFirebaseConfigured) return;
  const services = await loadFirebaseServices();
  if (!services) return;
  const { collection, getDocs, query, where } = await import('firebase/firestore');
  const database = services.firestore;

  await Promise.all(
    Object.entries(listCollections).map(async ([storageKey, config]) => {
      if (!isAdmin && !config.publicField && !config.publicReadAll) return;
      const recordsQuery = isAdmin || config.publicReadAll
        ? collection(database, config.collection)
        : query(collection(database, config.collection), where(config.publicField!, '==', true));
      const snapshot = await getDocs(recordsQuery);
      if (snapshot.empty) {
        const localValue = localStorage.getItem(storageKey);
        if (isAdmin && localValue && JSON.parse(localValue).length > 0) {
          await syncStorageValueToFirebase(storageKey, localValue);
        }
      } else {
        localStorage.setItem(storageKey, JSON.stringify(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))));
      }
    })
  );

  await Promise.all(
    Object.entries(singleDocuments).map(async ([storageKey, config]) => {
      if (!isAdmin && config.collection === 'dailySpecial') {
        const snapshot = await getDocs(query(collection(database, config.collection), where('isActive', '==', true)));
        if (!snapshot.empty) localStorage.setItem(storageKey, JSON.stringify(snapshot.docs[0].data()));
        else if (isAdmin) {
          const localValue = localStorage.getItem(storageKey);
          if (localValue) await syncStorageValueToFirebase(storageKey, localValue);
        }
        return;
      }
      const snapshot = await getDocs(collection(database, config.collection));
      const document = snapshot.docs.find((item) => item.id === config.id);
      if (document) localStorage.setItem(storageKey, JSON.stringify(document.data()));
      else if (isAdmin) {
        const localValue = localStorage.getItem(storageKey);
        if (localValue) await syncStorageValueToFirebase(storageKey, localValue);
      }
    })
  );

  window.dispatchEvent(new CustomEvent('ferrari_data_updated'));
};

let activeRealtimeUnsubscribers: Array<() => void> = [];
let realtimeSubscriptionId = 0;

/** Keep the local cache used by the existing screens synchronized with Firestore. */
export const subscribeFirebaseDataToLocalCache = async (isAdmin: boolean): Promise<() => void> => {
  const subscriptionId = ++realtimeSubscriptionId;
  activeRealtimeUnsubscribers.forEach((unsubscribe) => unsubscribe());
  activeRealtimeUnsubscribers = [];
  if (!isFirebaseConfigured) return () => undefined;
  // Preserve the existing first-run cache migration before switching to live updates.
  await loadFirebaseDataIntoLocalCache(isAdmin);
  if (subscriptionId !== realtimeSubscriptionId) return () => undefined;
  const services = await loadFirebaseServices();
  if (!services || subscriptionId !== realtimeSubscriptionId) return () => undefined;
  const { collection, doc, onSnapshot, query, where } = await import('firebase/firestore');
  const db = services.firestore;
  const publish = () => window.dispatchEvent(new CustomEvent('ferrari_data_updated'));
  const onError = (error: Error) => console.error('Firestore real-time sync failed:', error);

  Object.entries(listCollections).forEach(([storageKey, config]) => {
    if (!isAdmin && !config.publicField && !config.publicReadAll) return;
    const collectionRef = collection(db, config.collection);
    const recordsQuery = isAdmin || config.publicReadAll
      ? collectionRef
      : query(collectionRef, where(config.publicField!, '==', true));
    activeRealtimeUnsubscribers.push(onSnapshot(recordsQuery, (snapshot) => {
      localStorage.setItem(storageKey, JSON.stringify(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))));
      publish();
    }, onError));
  });

  Object.entries(singleDocuments).forEach(([storageKey, config]) => {
    const documentRef = doc(db, config.collection, config.id);
    if (!isAdmin && config.collection === 'dailySpecial') {
      const activeQuery = query(collection(db, config.collection), where('isActive', '==', true));
      activeRealtimeUnsubscribers.push(onSnapshot(activeQuery, (snapshot) => {
        if (!snapshot.empty) localStorage.setItem(storageKey, JSON.stringify({ ...snapshot.docs[0].data(), id: snapshot.docs[0].id }));
        publish();
      }, onError));
      return;
    }
    activeRealtimeUnsubscribers.push(onSnapshot(documentRef, (snapshot) => {
      if (snapshot.exists()) localStorage.setItem(storageKey, JSON.stringify({ ...snapshot.data(), id: snapshot.id }));
      publish();
    }, onError));
  });

  const unsubscribe = () => {
    if (subscriptionId !== realtimeSubscriptionId) return;
    realtimeSubscriptionId += 1;
    activeRealtimeUnsubscribers.forEach((stop) => stop());
    activeRealtimeUnsubscribers = [];
  };
  return unsubscribe;
};

export const encodeImageForFirestore = async (file: File): Promise<string> => {
  if (!file.type.startsWith('image/')) throw new Error('Choisissez un fichier image.');
  if (file.size > 180 * 1024) throw new Error('L’image doit peser moins de 180 Ko pour être enregistrée dans Firestore. Une URL est préférable pour les images plus lourdes.');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Lecture de l’image impossible.'));
    reader.onerror = () => reject(new Error('Lecture de l’image impossible.'));
    reader.readAsDataURL(file);
  });
};

export const createPublicFirestoreRequest = async <T extends Record<string, unknown>>(
  collectionName: string,
  payload: T,
): Promise<T & { id: string; createdAt: string }> => {
  if (!isFirebaseConfigured) throw new Error('Les demandes en ligne ne sont pas disponibles : Firebase n’est pas configuré.');
  const services = await loadFirebaseServices();
  if (!services) throw new Error('Connexion à Firebase impossible. Réessayez plus tard.');
  const { addDoc, collection } = await import('firebase/firestore');
  const createdAt = new Date().toISOString();
  const data = { ...payload, status: payload.status ?? 'pending', createdAt } as T & { createdAt: string };
  const reference = await addDoc(collection(services.firestore, collectionName), data);
  return { ...data, id: reference.id };
};

export const cachePublicFirestoreRecord = (storageKey: string, record: Record<string, unknown> & { id: string }) => {
  const current: Array<{ id: string }> = JSON.parse(localStorage.getItem(storageKey) || '[]');
  localStorage.setItem(storageKey, JSON.stringify([record, ...current.filter((item) => item.id !== record.id)]));
  window.dispatchEvent(new CustomEvent('ferrari_data_updated'));
};
