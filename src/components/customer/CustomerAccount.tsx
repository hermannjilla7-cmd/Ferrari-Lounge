import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import type { CarRentalRequest, DeliveryOrder } from '../../types';
import {
  getSignedInCustomer,
  registerCustomerWithEmail,
  saveCustomerLoyaltyProfile,
  signInCustomerWithEmail,
  signInCustomerWithGoogle,
  signOutCustomer,
  withdrawCustomerLoyaltyProfile,
  type CustomerIdentity,
} from '../../services/firebaseCustomerService';
import { isFirebaseConfigured, loadFirebaseServices } from '../../services/firebaseClient';
import './CustomerAccount.css';

interface CustomerAccountProps {
  onBackToSite: () => void;
  onAuthenticated?: () => void;
}

export const CustomerAccount: React.FC<CustomerAccountProps> = ({ onBackToSite, onAuthenticated }) => {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [identity, setIdentity] = useState<CustomerIdentity | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loyaltyConsent, setLoyaltyConsent] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [rentals, setRentals] = useState<CarRentalRequest[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void loadFirebaseServices().then(async (services) => {
      if (!services || !active) return;
      const { onAuthStateChanged } = await import('firebase/auth');
      if (!active) return;
      unsubscribe = onAuthStateChanged(services.auth, (user: User | null) => {
        if (!user) {
          setIdentity(null);
          return;
        }
        void getSignedInCustomer(user).then((customer) => {
          if (active) setIdentity(customer);
        }).catch((reason: unknown) => {
          if (active) setError(reason instanceof Error ? reason.message : 'Impossible de charger le compte client.');
        });
      });
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Connexion à Firebase impossible.');
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!identity) {
      setOrders([]);
      setRentals([]);
      return;
    }
    let active = true;
    setHistoryLoading(true);
    setHistoryError('');
    void loadFirebaseServices().then(async (services) => {
      if (!services) throw new Error('Connexion à Firebase impossible.');
      const { collection, getDocs, query, where } = await import('firebase/firestore');
      const [orderSnapshot, rentalSnapshot] = await Promise.all([
        getDocs(query(collection(services.firestore, 'orders'), where('customerUid', '==', identity.uid))),
        getDocs(query(collection(services.firestore, 'rentalRequests'), where('customerUid', '==', identity.uid))),
      ]);
      if (!active) return;
      setOrders(orderSnapshot.docs.map((item) => ({ ...item.data(), id: item.id } as DeliveryOrder)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setRentals(rentalSnapshot.docs.map((item) => ({ ...item.data(), id: item.id } as CarRentalRequest)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    }).catch((reason: unknown) => {
      if (active) setHistoryError(reason instanceof Error ? reason.message : 'Impossible de charger votre historique.');
    }).finally(() => {
      if (active) setHistoryLoading(false);
    });
    return () => { active = false; };
  }, [identity?.uid]);

  const acceptIdentity = async (customer: CustomerIdentity) => {
    if (loyaltyConsent) {
      const savedCustomer = await saveCustomerLoyaltyProfile(customer);
      setIdentity(savedCustomer);
      setNotice('Votre inscription au programme fidélité est enregistrée.');
    } else {
      setIdentity(customer);
      setNotice('Vous êtes connecté. Vous pourrez activer le programme fidélité depuis cet espace.');
    }
    onAuthenticated?.();
  };

  const handleEmailSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        if (!loyaltyConsent) throw new Error('Veuillez accepter l’enregistrement de vos coordonnées pour créer un compte fidélité.');
        if (password.length < 6) throw new Error('Le mot de passe doit contenir au moins 6 caractères.');
        const customer = await registerCustomerWithEmail(name, email, password);
        await acceptIdentity(customer);
      } else {
        const customer = await signInCustomerWithEmail(email, password);
        await acceptIdentity(customer);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setNotice('');
    if (!loyaltyConsent) {
      setError('Cochez votre accord pour enregistrer vos coordonnées et rejoindre le programme fidélité.');
      return;
    }
    setLoading(true);
    try {
      const customer = await signInCustomerWithGoogle();
      await acceptIdentity(customer);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'La connexion Google a échoué.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinLoyalty = async () => {
    if (!identity) return;
    setError('');
    setNotice('');
    setLoading(true);
    try {
      setIdentity(await saveCustomerLoyaltyProfile(identity));
      setNotice('Votre inscription au programme fidélité est enregistrée.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Impossible d’enregistrer votre inscription.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setError('');
    try {
      await signOutCustomer();
      setNotice('Vous êtes déconnecté.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'La déconnexion a échoué.');
    }
  };

  const handleWithdrawLoyalty = async () => {
    if (!identity) return;
    setError('');
    setNotice('');
    setLoading(true);
    try {
      await withdrawCustomerLoyaltyProfile(identity.uid);
      setIdentity({ ...identity, loyaltyOptIn: false });
      setNotice('Votre inscription au programme fidélité a été retirée. Votre compte client reste actif.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Impossible de retirer votre inscription.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="customer-account-page">
      <section className="customer-account-card">
        <a className="customer-back-link" href="/" onClick={(event) => { event.preventDefault(); onBackToSite(); }}>← Retour au site Ferrari Lounge</a>
        <div className="customer-brand-lockup">
          <img className="customer-brand-logo" src="/logo-ferrari-shield.jpeg" alt="Logo Ferrari Lounge" />
          <p className="customer-account-eyebrow">Ferrari Lounge</p>
          <span className="customer-account-brand-sub">by Auto Craze 229</span>
        </div>
        <h1>{identity ? 'Votre espace client' : mode === 'signup' ? 'Rejoignez le programme fidélité' : 'Connexion client'}</h1>
        <p className="customer-account-intro">Créez un compte ou connectez-vous pour garder l’historique de vos commandes et bénéficier des offres exclusives Ferrari Lounge.</p>

        {!identity && (
          <div className="customer-account-tabs" role="tablist" aria-label="Accès à l’espace client">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'active' : ''}
              onClick={() => { setMode('login'); setError(''); setNotice(''); }}
            >
              Connexion
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={mode === 'signup' ? 'active' : ''}
              onClick={() => { setMode('signup'); setError(''); setNotice(''); }}
            >
              Créer un compte
            </button>
          </div>
        )}

        {!isFirebaseConfigured && <div className="customer-account-alert">La connexion client sera disponible après la configuration de Firebase Authentication.</div>}
        {error && <div className="customer-account-error" role="alert">{error}</div>}
        {notice && <div className="customer-account-notice" role="status">{notice}</div>}

        {identity ? (
          <div className="customer-profile-panel">
            {identity.photoURL && <img className="customer-profile-photo" src={identity.photoURL} alt="" />}
            <div className="customer-profile-copy">
              <strong>{identity.displayName || identity.email}</strong>
              <span>{identity.email}</span>
            </div>
            <div className={`customer-loyalty-status ${identity.loyaltyOptIn ? 'enrolled' : ''}`}>
              {identity.loyaltyOptIn ? 'Inscrit au programme fidélité' : 'Pas encore inscrit au programme fidélité'}
            </div>
            {!identity.loyaltyOptIn && (
              <>
                <p className="customer-consent-copy">En activant le programme, vous acceptez que Ferrari Lounge conserve votre nom et votre e-mail pour gérer votre compte fidélité et vous reconnaître lors de vos visites.</p>
                <button className="customer-primary-button" type="button" disabled={loading || !isFirebaseConfigured} onClick={handleJoinLoyalty}>
                  {loading ? 'Enregistrement…' : 'Activer mon compte fidélité'}
                </button>
              </>
            )}
            {identity.loyaltyOptIn && <button className="customer-mode-switch" type="button" disabled={loading} onClick={handleWithdrawLoyalty}>Retirer mon inscription au programme fidélité</button>}
            <button className="customer-secondary-button" type="button" onClick={handleLogout}>Se déconnecter</button>
            <section className="customer-history" aria-live="polite">
              <h2>Mon historique</h2>
              {historyLoading && <p>Chargement de votre historique…</p>}
              {historyError && <p className="customer-account-error" role="alert">{historyError}</p>}
              {!historyLoading && !historyError && <>
                <h3>Commandes ({orders.length})</h3>
                {orders.length ? <ul>{orders.map((order) => <li key={order.id}><strong>{new Date(order.createdAt).toLocaleDateString('fr-FR')}</strong> · {order.totalAmount.toLocaleString('fr-FR')} FCFA · {order.status}</li>)}</ul> : <p>Aucune commande associée à ce compte.</p>}
                <h3>Demandes de location ({rentals.length})</h3>
                {rentals.length ? <ul>{rentals.map((rental) => <li key={rental.id}><strong>{new Date(rental.createdAt).toLocaleDateString('fr-FR')}</strong> · {rental.vehicleName || 'Véhicule à définir'} · {rental.startDate} – {rental.endDate} · {rental.status}</li>)}</ul> : <p>Aucune demande de location associée à ce compte.</p>}
              </>}
            </section>
          </div>
        ) : (
          <>
            <button className="customer-google-button" type="button" disabled={loading || !isFirebaseConfigured} onClick={handleGoogleSignIn}>
              <span className="google-g" aria-hidden="true">G</span>
              Continuer avec Google
            </button>
            <div className="customer-form-divider"><span>ou avec votre e-mail</span></div>
            <form className="customer-account-form" onSubmit={handleEmailSubmit}>
              {mode === 'signup' && (
                <label>
                  Nom complet
                  <input autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Votre nom" />
                </label>
              )}
              <label>
                Adresse e-mail
                <input autoComplete="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="vous@exemple.com" />
              </label>
              <label>
                Mot de passe
                <input autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} type="password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="6 caractères minimum" />
              </label>
              <label className="customer-consent-check">
                <input type="checkbox" checked={loyaltyConsent} onChange={(event) => setLoyaltyConsent(event.target.checked)} required={mode === 'signup'} />
                <span>J’accepte que Ferrari Lounge enregistre mon nom et mon e-mail pour gérer mon compte et me reconnaître comme client fidélité.</span>
              </label>
              <button className="customer-primary-button" type="submit" disabled={loading || !isFirebaseConfigured}>
                {loading ? 'Connexion…' : mode === 'signup' ? 'Créer mon compte fidélité' : 'Me connecter'}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
};
