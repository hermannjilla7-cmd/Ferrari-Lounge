import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, Timestamp } from 'firebase/firestore';
import { loadFirebaseServices } from '../../services/firebaseClient';
import './AdminCustomers.css';

interface CustomerProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  loyaltyOptIn: boolean;
  provider: string;
  createdAt?: Timestamp | string;
}

const customerDate = (value?: Timestamp | string) => {
  const date = value instanceof Timestamp ? value.toDate() : value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(date) : '—';
};

export const AdminCustomers: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    void loadFirebaseServices().then((services) => {
      if (cancelled) return;
      if (!services) throw new Error('Firebase doit être configuré pour consulter les clients fidélité.');
      unsubscribe = onSnapshot(collection(services.firestore, 'customers'), (snapshot) => {
        setCustomers(snapshot.docs.map((item) => item.data() as CustomerProfile).filter((customer) => customer.loyaltyOptIn));
        setError('');
        setLoading(false);
      }, (reason) => {
        setError(reason.message || 'Impossible de charger les clients fidélité.');
        setLoading(false);
      });
    }).catch((reason: unknown) => {
      if (cancelled) return;
      setError(reason instanceof Error ? reason.message : 'Impossible de charger les clients fidélité.');
      setLoading(false);
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  return (
    <section className="admin-customers">
      <div className="admin-customers-heading">
        <div>
          <span className="admin-section-eyebrow">Programme fidélité</span>
          <h1>Clients inscrits</h1>
          <p>Coordonnées des clients qui ont accepté de rejoindre le programme fidélité.</p>
        </div>
        <span className="admin-customers-refresh" aria-live="polite">{loading ? 'Connexion…' : 'Synchronisé en direct'}</span>
      </div>

      {error && <div className="admin-customers-error" role="alert">{error}</div>}

      <div className="admin-customers-summary">
        <span className="admin-customers-summary-icon">♙</span>
        <div><strong>{loading ? '…' : customers.length}</strong><span>clients fidélité</span></div>
      </div>

      <div className="admin-customers-table-wrap">
        <table className="admin-customers-table">
          <thead><tr><th>Client</th><th>Adresse e-mail</th><th>Inscription</th><th>Connexion</th></tr></thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.uid}>
                <td>
                  <div className="admin-customer-name">
                    {customer.photoURL ? <img src={customer.photoURL} alt="" /> : <span>{(customer.displayName || customer.email || '?').slice(0, 1).toUpperCase()}</span>}
                    <strong>{customer.displayName || 'Nom non renseigné'}</strong>
                  </div>
                </td>
                <td><a href={`mailto:${customer.email}`}>{customer.email}</a></td>
                <td>{customerDate(customer.createdAt)}</td>
                <td>{customer.provider === 'google.com' ? 'Google' : 'E-mail'}</td>
              </tr>
            ))}
            {!loading && customers.length === 0 && (
              <tr><td className="admin-customers-empty" colSpan={4}>Aucun client inscrit pour le moment. Les clients apparaîtront ici après avoir accepté de rejoindre le programme.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
