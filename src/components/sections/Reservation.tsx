import React, { useState } from 'react';
import type { TableTheme } from '../../types';
import { cachePublicFirestoreRecord, createPublicFirestoreRequest } from '../../services/firebaseDataService';
import { CalendarIcon, CheckIcon, ArrowRightIcon, CloseIcon } from '../common/Icons';
import './Reservation.css';

interface ReservationProps {
  themes: TableTheme[];
  phone: string;
  whatsapp: string;
}

type ReservationRequest = {
  fullName: string;
  phone: string;
  date: string;
  time: string;
  guestsCount: number;
  tableTheme: string;
  additionalNotes?: string;
};

const suggestedThemes = ['Mercedes', 'BMW', 'Porsche', 'Ferrari', 'Lamborghini', 'Range Rover'];

const getThemeImage = (name: string, index: number) => {
  const normalizedName = name.toLowerCase();
  if (normalizedName.includes('porsche')) {
    return 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=700&q=80';
  }
  if (normalizedName.includes('ferrari')) {
    return 'https://images.unsplash.com/photo-1592198084033-aade902d1aae?auto=format&fit=crop&w=700&q=80';
  }

  return `https://images.unsplash.com/${[
    'photo-1517248135467-4c7edcad34c4',
    'photo-1514933651103-005eec06c04b',
    'photo-1514362545857-3bc16c4c7d1b',
    'photo-1511795409834-ef04bbd61622',
  ][index % 4]}?auto=format&fit=crop&w=700&q=80`;
};

export const ReservationSection: React.FC<ReservationProps> = ({ themes, phone: establishmentPhone, whatsapp }) => {
  // Thèmes actifs uniquement
  const availableThemes = themes.filter((t) => t.isAvailable);
  const reservationCategories: TableTheme[] = themes.length > 0 ? themes : suggestedThemes.map((name) => ({
    id: name,
    name,
    description: 'Nom d’inspiration uniquement. Espace, tarif et disponibilité à confirmer.',
    isAvailable: true,
    accentColor: '#D4AF37',
  }));

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [guestsCount, setGuestsCount] = useState(2);
  const [tableTheme, setTableTheme] = useState(
    availableThemes[0]?.name || (themes.length > 0 ? 'À préciser' : suggestedThemes[0])
  );
  const [additionalNotes, setAdditionalNotes] = useState('');

  const [submittedReservation, setSubmittedReservation] = useState<ReservationRequest | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [sending, setSending] = useState(false);
  const [selectedThemeDetails, setSelectedThemeDetails] = useState<TableTheme | null>(null);

  const todayStr = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !date || !time) return;

    const request: ReservationRequest = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      date,
      time,
      guestsCount: Number(guestsCount),
      tableTheme,
      additionalNotes: additionalNotes.trim() || undefined,
    };
    const message = [
      'Bonjour, je souhaite demander une réservation au Ferrari Lounge 229.',
      `Nom : ${request.fullName}`,
      `Téléphone : ${request.phone}`,
      `Date et heure : ${request.date} à ${request.time}`,
      `Nombre de personnes : ${request.guestsCount}`,
      `Espace souhaité : ${request.tableTheme || 'À préciser'}`,
      request.additionalNotes ? `Demande particulière : ${request.additionalNotes}` : '',
      'Merci de confirmer la disponibilité. Je comprends que cette demande n’est pas encore une réservation confirmée.',
    ].filter(Boolean).join('\n');
    setWhatsappUrl(`https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`);
    setSending(true); setSubmitError('');
    try {
      const record = await createPublicFirestoreRequest('reservations', request as unknown as Record<string, unknown>);
      cachePublicFirestoreRecord('ferrari_lounge_reservations_v2', record);
      setSubmittedReservation(request);
    } catch (error) { setSubmitError(error instanceof Error ? error.message : 'Demande non transmise. Réessayez.'); }
    finally { setSending(false); }
  };

  const handleReset = () => {
    setSubmittedReservation(null);
    setWhatsappUrl('');
    setFullName('');
    setPhone('');
    setDate('');
    setTime('');
    setGuestsCount(2);
    setAdditionalNotes('');
  };

  return (
    <section id="reserver" className="section-wrapper reservation-section">
      <div id="reservations" style={{ position: 'relative', top: '-100px', visibility: 'hidden' }} />
      <div className="container">
        {/* Section Header */}
        <div className="text-center mx-auto reservation-header">
          <div className="section-tag">
            <CalendarIcon size={14} />
            <span>Réservations & Salons</span>
          </div>

          <h2 className="section-title">
            Réserver Votre Table à <br />
            <span className="heading-red">Ferrari Lounge 229</span>
          </h2>

          <p className="section-description mx-auto">
            Préparez votre demande ici, puis transmettez-la par WhatsApp ou téléphone pour vérifier
            les disponibilités.
          </p>

          <div className="gold-divider center" />
        </div>

        <div className="reservation-grid">
          {/* Form Container */}
          <div className="card-luxury reservation-form-card">
            {submittedReservation ? (
              <div className="reservation-success-box">
                <div className="success-badge-icon">
                  <CheckIcon size={32} />
                </div>

                <h3 className="success-heading font-brand">Votre demande est prête</h3>

                <p className="success-message">
                  Merci <strong>{submittedReservation.fullName}</strong>. Votre demande de
                  réservation pour <strong>{submittedReservation.guestsCount} personnes</strong> le{' '}
                  <strong>{submittedReservation.date}</strong> à{' '}
                  <strong>{submittedReservation.time}</strong>. Elle n’est pas confirmée tant que l’établissement ne l’a pas validée.
                </p>

                {/* Important Notice */}
                <div className="reservation-status-alert">
                  <div className="status-indicator-dot" />
                  <div>
                    <strong className="status-alert-title">À transmettre pour demander confirmation</strong>
                    <p className="status-alert-desc">
                      Votre demande a été enregistrée dans le tableau de bord. L’établissement doit encore confirmer la disponibilité.
                    </p>
                  </div>
                </div>

                <div className="ticket-summary card-glass">
                  <div className="ticket-row">
                    <span className="t-label">Statut :</span>
                    <span className="t-val font-brand">À envoyer pour validation</span>
                  </div>
                  <div className="ticket-row">
                    <span className="t-label">Thème choisi :</span>
                    <span className="t-val">{submittedReservation.tableTheme}</span>
                  </div>
                  {submittedReservation.additionalNotes && (
                    <div className="ticket-row">
                      <span className="t-label">Précisions :</span>
                      <span className="t-val">{submittedReservation.additionalNotes}</span>
                    </div>
                  )}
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
                  Appeler directement
                </a>

                <button
                  type="button"
                  className="btn btn-outline-gold"
                  onClick={handleReset}
                >
                  Effectuer une autre réservation
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="reservation-form">
                {submitError && <p className="form-error" role="alert">{submitError}</p>}
                <div className="form-grid-2">
                  <div className="form-group">
                    <label htmlFor="res-name" className="form-label">
                      Nom et Prénom <span className="req">*</span>
                    </label>
                    <input
                      id="res-name"
                      type="text"
                      required
                      placeholder="Ex: M. Jean-Luc DOSSOU"
                      className="form-input"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="res-phone" className="form-label">
                      Numéro de Téléphone (Bénin / Int.) <span className="req">*</span>
                    </label>
                    <input
                      id="res-phone"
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
                </div>

                <div className="form-grid-3">
                  <div className="form-group">
                    <label htmlFor="res-date" className="form-label">
                      Date souhaitée <span className="req">*</span>
                    </label>
                    <input
                      id="res-date"
                      type="date"
                      required
                      min={todayStr}
                      className="form-input"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="res-time" className="form-label">
                      Heure souhaitée <span className="req">*</span>
                    </label>
                    <input
                      id="res-time"
                      type="time"
                      required
                      className="form-input"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="res-guests" className="form-label">
                      Nombre de personnes <span className="req">*</span>
                    </label>
                    <input
                      id="res-guests"
                      type="number"
                      min="1"
                      required
                      className="form-input"
                      value={guestsCount}
                      onChange={(e) => setGuestsCount(Number(e.target.value))}
                    />
                  </div>
                </div>

                {/* Table Theme Selection (Dynamically synced from Admin) */}
                <div className="form-group">
                  <label htmlFor="res-theme" className="form-label">
                    Ambiance ou thème de table souhaité
                  </label>
                  {availableThemes.length > 0 ? (
                    <select
                      id="res-theme"
                      className="form-select"
                      value={tableTheme}
                      onChange={(e) => setTableTheme(e.target.value)}
                    >
                      {availableThemes.map((theme) => (
                        <option key={theme.id} value={theme.name}>
                          {theme.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id="res-theme"
                      className="form-input"
                      value={tableTheme}
                      onChange={(e) => setTableTheme(e.target.value)}
                      placeholder="Ambiance à confirmer"
                    />
                  )}
                  <span className="form-hint">
                    Les ambiances sont proposées sous réserve de disponibilité des salons et de confirmation par l'établissement.
                  </span>
                </div>

                <div className="form-group">
                  <label htmlFor="res-notes" className="form-label">
                    Message ou demande particulière (facultatif)
                  </label>
                  <textarea
                    id="res-notes"
                    rows={3}
                    placeholder="Précisez un événement particulier (anniversaire, repas d'affaires, préférence d'emplacement)..."
                    className="form-textarea"
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                  />
                </div>

                <div className="reservation-notice-box">
                  <span className="notice-icon">⚠️</span>
                  <p className="notice-text">
                    <strong>À savoir :</strong> ce formulaire n'envoie pas votre demande. Contactez
                    l'établissement pour vérifier les disponibilités et confirmer la réservation.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  className="btn btn-red reservation-submit-btn"
                >
                  <span>{sending ? 'Envoi en cours…' : 'Envoyer ma demande'}</span>
                  <ArrowRightIcon size={16} />
                </button>
              </form>
            )}
          </div>

          {/* Right Info Column: Ambiances & Advice */}
          <div className="reservation-info-col">
            <div className="card-glass ambiances-preview-box">
              <h3 className="ambiances-title font-brand">Nos Espaces & Ambiances</h3>
              <p className="ambiances-sub">
                Choisissez une ambiance indicative. Les espaces, caractéristiques et disponibilités sont à confirmer.
              </p>

              <div className="reservation-category-grid">
                {reservationCategories.map((theme, index) => (
                  <button
                    type="button"
                    key={theme.id}
                    className={`reservation-category-card ${tableTheme === theme.name ? 'selected' : ''}`}
                    onClick={() => {
                      setTableTheme(theme.name);
                      setSelectedThemeDetails(theme);
                    }}
                    aria-pressed={tableTheme === theme.name}
                    disabled={themes.length > 0 && !theme.isAvailable}
                  >
                    <img
                      src={theme.image || getThemeImage(theme.name, index)}
                      alt="Visuel d’ambiance, l’espace réel est à confirmer"
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = '/logo-ferrari-lounge.jpeg';
                      }}
                    />
                    <span className="reservation-category-shade" />
                    <span className="reservation-category-name">{theme.name}</span>
                    {theme.location && <span className="reservation-category-status">{theme.location}</span>}
                    <span className="reservation-category-description">{theme.description}</span>
                    {(theme.price != null || theme.capacity != null) && (
                      <span className="reservation-category-status">
                        {theme.capacity != null ? `${theme.capacity} personnes` : ''}
                        {theme.capacity != null && theme.price != null ? ' · ' : ''}
                        {theme.price != null ? `${theme.price.toLocaleString('fr-FR')} FCFA` : ''}
                      </span>
                    )}
                    {theme.minimumSpend != null && (
                      <span className="reservation-category-status">Dépense minimum : {theme.minimumSpend.toLocaleString('fr-FR')} FCFA</span>
                    )}
                    <span className="reservation-category-status">{themes.length ? (theme.isAvailable ? 'Disponibilité à confirmer' : 'Indisponible') : 'Catégorie indicative · à confirmer'}</span>
                    <span className="reservation-category-choose">Choisir cette place</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="card-luxury direct-call-box">
              <h4 className="direct-call-title font-brand">Réservation Urgente ?</h4>
              <p className="direct-call-desc">
                Pour une table le jour-même ou une demande immédiate, contactez directement notre
                standard téléphonique.
              </p>
              <a href={`tel:${establishmentPhone.replace(/\s+/g, '')}`} className="btn btn-outline-red btn-sm">
                <span>Appeler le restaurant</span>
              </a>
            </div>
          </div>
        </div>
      </div>
      {selectedThemeDetails && (
        <div className="reservation-theme-modal-backdrop" onClick={() => setSelectedThemeDetails(null)}>
          <section
            className="reservation-theme-modal card-luxury"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reservation-theme-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="reservation-theme-modal-close"
              aria-label="Fermer les détails de la salle"
              onClick={() => setSelectedThemeDetails(null)}
            >
              <CloseIcon size={20} />
            </button>
            <img
              className="reservation-theme-modal-image"
              src={selectedThemeDetails.image || getThemeImage(selectedThemeDetails.name, 0)}
              alt={selectedThemeDetails.name}
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = '/logo-ferrari-lounge.jpeg';
              }}
            />
            <div className="reservation-theme-modal-content">
              <span className="section-tag">Espace de réservation</span>
              <h3 id="reservation-theme-modal-title" className="font-brand">{selectedThemeDetails.name}</h3>
              <p>{selectedThemeDetails.description}</p>
              <div className="reservation-theme-modal-facts">
                {selectedThemeDetails.location && (
                  <div><strong>{selectedThemeDetails.location}</strong><span>Emplacement</span></div>
                )}
                {selectedThemeDetails.capacity != null && (
                  <div><strong>{selectedThemeDetails.capacity} personnes</strong><span>Capacité maximale</span></div>
                )}
                {selectedThemeDetails.minimumSpend != null && (
                  <div><strong>{selectedThemeDetails.minimumSpend.toLocaleString('fr-FR')} FCFA</strong><span>Minimum de consommation</span></div>
                )}
              </div>
              <p className="reservation-theme-modal-note">La disponibilité de la salle sera confirmée par l’établissement après réception de votre demande.</p>
              <button type="button" className="btn btn-red" onClick={() => setSelectedThemeDetails(null)}>
                Choisir cette salle pour ma demande
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
};
