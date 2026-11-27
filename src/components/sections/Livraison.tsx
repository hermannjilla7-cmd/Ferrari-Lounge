import React, { useEffect, useState } from 'react';
import type { MenuItem } from '../../types';
import { cachePublicFirestoreRecord, createPublicFirestoreRequest } from '../../services/firebaseDataService';
import { getSignedInCustomer, type CustomerIdentity } from '../../services/firebaseCustomerService';
import { isFirebaseConfigured, loadFirebaseServices } from '../../services/firebaseClient';
import { CheckIcon, ArrowRightIcon } from '../common/Icons';
import './Livraison.css';

interface LivraisonProps {
  menuItems: MenuItem[];
  phone: string;
  whatsapp: string;
  cart: Record<string, number>;
  onQuantityChange: (itemId: string, delta: number) => void;
  onClearCart: () => void;
  onOfferAccount: () => void;
}

export const Livraison: React.FC<LivraisonProps> = ({
  menuItems,
  phone: establishmentPhone,
  whatsapp,
  cart,
  onQuantityChange,
  onClearCart,
  onOfferAccount,
}) => {
  const activeItems = menuItems.filter((item) => item.isActive);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [orderMode, setOrderMode] = useState<'livraison' | 'contact'>('livraison');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);
  const [customer, setCustomer] = useState<CustomerIdentity | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void loadFirebaseServices().then(async (services) => {
      if (!services || !active) return;
      const { onAuthStateChanged } = await import('firebase/auth');
      if (!active) return;
      unsubscribe = onAuthStateChanged(services.auth, (user) => {
        if (!user) {
          setCustomer(null);
          return;
        }
        void getSignedInCustomer(user).then((identity) => {
          if (!active) return;
          setCustomer(identity);
          setCustomerName((current) => current || identity.displayName);
          setCustomerEmail(identity.email);
        }).catch((error: unknown) => {
          if (active) setSendError(error instanceof Error ? error.message : 'Impossible de charger le compte client.');
        });
      });
    }).catch((error: unknown) => {
      if (active) setSendError(error instanceof Error ? error.message : 'Connexion à Firebase impossible.');
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const cartEntries = Object.entries(cart).map(([itemId, qty]) => {
    const item = activeItems.find((i) => i.id === itemId);
    return {
      item,
      quantity: qty,
      subtotal: (item?.price || 0) * qty,
    };
  }).filter((entry) => entry.item !== undefined);

  const totalAmount = cartEntries.reduce((sum, entry) => sum + entry.subtotal, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim() || !customerEmail.trim() || cartEntries.length === 0) return;

    const message = [
      `Bonjour, je souhaite passer une commande (${orderMode === 'livraison' ? 'livraison' : 'contact direct avec le restaurant'}).`,
      `Nom : ${customerName.trim()}`,
      `Téléphone : ${phone.trim()}`,
      `E-mail : ${customerEmail.trim()}`,
      ...(orderMode === 'livraison' ? [`Adresse de livraison : ${deliveryAddress.trim()}`] : []),
      'Articles :',
      ...cartEntries.map(({ item, quantity, subtotal }) => `• ${quantity} × ${item!.title} — ${formatPrice(item!.price)} l’unité, soit ${formatPrice(subtotal)}`),
      `Total estimatif (hors livraison) : ${formatPrice(totalAmount)}`,
      notes.trim() ? `Précisions : ${notes.trim()}` : '',
      'Merci de confirmer la disponibilité et les modalités.',
    ].filter(Boolean).join('\n');

    const orderWhatsappUrl = `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    setSending(true); setSendError('');
    setWhatsappUrl(orderWhatsappUrl);
    try {
      const record = await createPublicFirestoreRequest('orders', {
        customerName: customerName.trim(), phone: phone.trim(),
        ...(customer ? { customerUid: customer.uid } : {}), customerEmail: customer?.email || customerEmail.trim(),
        deliveryAddress: orderMode === 'livraison' ? deliveryAddress.trim() : 'Contact direct avec le restaurant',
        items: cartEntries.map(({ item, quantity }) => ({ id: item!.id, title: item!.title, price: item!.price, quantity })),
        totalAmount, notes: notes.trim(), orderMode,
      });
      cachePublicFirestoreRecord('ferrari_lounge_orders_v2', record);
    } catch (error) { setSendError(`La demande WhatsApp est prête, mais son suivi n’a pas pu être enregistré : ${error instanceof Error ? error.message : 'erreur inconnue'}`); }
    setSending(false);
  };

  const handleReset = () => {
    setWhatsappUrl('');
    setCustomerName('');
    setPhone('');
    setCustomerEmail('');
    setDeliveryAddress('');
    setNotes('');
    onClearCart();
    setOrderMode('livraison');
  };

  const formatPrice = (p: number) => {
    return new Intl.NumberFormat('fr-FR').format(p) + ' FCFA';
  };

  return (
    <section id="livraison" className="section-wrapper livraison-section">
      <div className="container">
        {/* Section Header */}
        <div className="text-center mx-auto livraison-header">
          <div className="section-tag">
            <span className="section-tag-dot" />
            <span>Livraison & À Emporter</span>
          </div>

          <h2 className="section-title">
            Commandes & Livraison à Domicile <br />
            <span className="heading-red">sur Cotonou & Akpakpa</span>
          </h2>

          <p className="section-description mx-auto">
            Sélectionnez vos mets, renseignez votre adresse puis transmettez la commande par WhatsApp
            pour vérifier la disponibilité et les modalités de livraison.
          </p>

          <div className="gold-divider center" />
        </div>

        {whatsappUrl ? (
          <div className="card-luxury livraison-success-card">
            <div className="success-icon-badge">
              <CheckIcon size={34} />
            </div>
            <h3 className="success-title font-brand">Votre commande a été transmise</h3>
            <p className="success-desc">
              Le message contient les articles, les quantités, les prix, le total estimatif et vos coordonnées.
              {sendError || 'La demande est enregistrée dans le tableau de bord. Elle reste à confirmer par le restaurant.'}
            </p>

            <div className="order-status-notice card-glass">
              <span className="notice-dot" />
              <div>
                <strong>Demande reçue, en attente de validation</strong>
                <p>
                  Le montant de livraison n’est pas inclus et sera confirmé avec l’équipe.
                </p>
              </div>
            </div>

            <a
              className="btn btn-whatsapp"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Envoyer la demande par WhatsApp
            </a>

            <a className="btn btn-outline-red" href={`tel:${establishmentPhone.replace(/\s+/g, '')}`}>
              Appeler le restaurant
            </a>

            <button type="button" className="btn btn-outline-red" onClick={handleReset}>
              Passer une autre commande
            </button>
          </div>
        ) : activeItems.length === 0 ? (
          <div className="card-luxury livraison-success-card">
            <h3 className="success-title font-brand">Commande en ligne indisponible</h3>
            <p className="success-desc">
              Aucun article n'est actuellement affiché dans la carte en ligne. Appelez-nous pour
              connaître la carte et les possibilités de livraison.
            </p>
            <a href={`tel:${establishmentPhone.replace(/\s+/g, '')}`} className="btn btn-red">
              Appeler le restaurant
            </a>
          </div>
        ) : (
          <div className="livraison-grid">
            {/* Left: Menu Items Selector */}
            <div className="livraison-menu-col">
              <h3 className="col-title font-brand">1. Choisissez vos plats et boissons</h3>

              <div className="livraison-items-list">
                {activeItems.map((item) => {
                  const qty = cart[item.id] || 0;
                  return (
                    <div key={item.id} className="card-luxury delivery-item-card">
                      {item.image ? (
                        <img src={item.image} alt={item.title} className="delivery-item-thumb" />
                      ) : (
                        <div className="delivery-item-thumb delivery-image-placeholder" aria-label={`Photo non renseignée pour ${item.title}`}>
                          Photo non renseignée
                        </div>
                      )}

                      <div className="delivery-item-info">
                        <div className="delivery-item-head">
                          <h4 className="delivery-item-title font-brand">{item.title}</h4>
                          <span className="delivery-item-price font-brand">
                            {formatPrice(item.price)}
                          </span>
                        </div>
                        <p className="delivery-item-desc">{item.description}</p>
                      </div>

                      <div className="quantity-controls">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => onQuantityChange(item.id, -1)}
                          disabled={qty === 0}
                          aria-label="Diminuer"
                        >
                          -
                        </button>
                        <span className="qty-count">{qty}</span>
                        <button
                          type="button"
                          className="qty-btn add"
                          onClick={() => onQuantityChange(item.id, 1)}
                          aria-label="Augmenter"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Cart Summary & Checkout Form */}
            <div className="livraison-checkout-col">
              <div className="card-luxury checkout-card">
                <h3 className="col-title font-brand">2. Récapitulatif & Coordonnées</h3>

                {cartEntries.length === 0 ? (
                  <div className="empty-cart-box">
                    <p>Votre panier est actuellement vide.</p>
                    <span>Sélectionnez un ou plusieurs plats à gauche pour commander.</span>
                  </div>
                ) : (
                  <>
                    <div className="cart-summary-items">
                      {cartEntries.map((e) => (
                        <div key={e.item!.id} className="cart-row">
                          <span className="cart-row-title">
                            {e.item!.title} × {e.quantity}
                          </span>
                          <span className="cart-row-sub font-brand">
                            {formatPrice(e.subtotal)}
                          </span>
                        </div>
                      ))}

                      <div className="cart-total-row">
                        <span className="total-label font-brand">TOTAL COMMANDE :</span>
                        <span className="total-val font-brand">{formatPrice(totalAmount)}</span>
                      </div>
                    </div>

                    <form onSubmit={handleSubmit} className="delivery-form">
                      {sendError && <p className="form-error" role="alert">{sendError}</p>}
                      {customer && <div className="order-customer-badge">
                        <span>Connecté en tant que</span>
                        <strong>{customer.displayName || customer.email}</strong>
                        <small>{customer.email}</small>
                      </div>}
                      <div className="form-group">
                        <label className="form-label">
                          Votre Nom complet <span className="req">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ex: M. Aristide K."
                          className="form-input"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="order-email">Adresse e-mail <span className="req">*</span></label>
                        <input id="order-email" type="email" required autoComplete="email" placeholder="vous@exemple.com" className="form-input" value={customerEmail} readOnly={Boolean(customer)} onChange={(e) => setCustomerEmail(e.target.value)} />
                      </div>

                      <div className="form-group">
                        <label className="form-label">
                          Numéro de Téléphone (Bénin / Int.) <span className="req">*</span>
                        </label>
                        <input
                          type="tel"
                          required
                          pattern="[0-9+(). -]{7,}"
                          title="Saisissez un numéro de téléphone valide."
                          placeholder="Ex: +229 01 42 68 88 37"
                          className="form-input"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="order-mode">Mode de commande</label>
                        <select
                          id="order-mode"
                          className="form-select"
                          value={orderMode}
                          onChange={(e) => setOrderMode(e.target.value as 'livraison' | 'contact')}
                        >
                          <option value="livraison">Demander une livraison</option>
                          <option value="contact">Contacter directement le restaurant</option>
                        </select>
                      </div>

                      {orderMode === 'livraison' && <div className="form-group">
                        <label className="form-label">
                          Adresse exacte de livraison à Cotonou <span className="req">*</span>
                        </label>
                        <textarea
                          rows={2}
                          required={orderMode === 'livraison'}
                          placeholder="Quartier, rue, repère connu (ex: Akpakpa, près de Ciné Concorde)..."
                          className="form-textarea"
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                        />
                      </div>}

                      <div className="form-group">
                        <label className="form-label">Instructions ou cuisson (facultatif)</label>
                        <input
                          type="text"
                          placeholder="Ex: Sans piment, sauce à part..."
                          className="form-input"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                        />
                      </div>

                      <div className="payment-notice-pill">
                        <span>Les frais de livraison et le mode de paiement sont à confirmer avec le restaurant.</span>
                      </div>

                      <div className="order-login-required">
                        <p>Vous pouvez commander sans compte. <button type="button" className="text-link" onClick={onOfferAccount}>Créez un compte ou connectez-vous pour garder l’historique de vos commandes et bénéficier des offres exclusives Ferrari Lounge.</button></p>
                      </div>

                      <button
                        type="submit"
                        disabled={sending}
                        className="btn btn-red submit-order-btn"
                      >
                        <span>{sending ? 'Envoi en cours…' : `Transmettre la demande (${formatPrice(totalAmount)})`}</span>
                        <ArrowRightIcon size={16} />
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
