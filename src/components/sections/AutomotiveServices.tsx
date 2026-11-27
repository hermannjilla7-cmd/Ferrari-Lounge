import React, { useEffect, useState } from 'react';
import type { Vehicle, AssistanceProblemType, ApartmentListing } from '../../types';
import { createPublicFirestoreRequest, cachePublicFirestoreRecord } from '../../services/firebaseDataService';
import { CarIcon, PhoneIcon, CheckIcon, ArrowRightIcon } from '../common/Icons';
import type { AutomotiveTab } from './ServiceHub';
import './AutomotiveServices.css';
import { isFirebaseConfigured, loadFirebaseServices } from '../../services/firebaseClient';

interface AutomotiveServicesProps {
  vehicles: Vehicle[];
  activeTab: AutomotiveTab;
  onTabChange: (tab: AutomotiveTab) => void;
  phone: string;
  whatsapp: string;
  apartments: ApartmentListing[];
}

export const AutomotiveServices: React.FC<AutomotiveServicesProps> = ({
  vehicles,
  activeTab,
  onTabChange,
  phone,
  whatsapp,
  apartments,
}) => {
  const [assistLocationError, setAssistLocationError] = useState('');
  const [rentalCustomerUid, setRentalCustomerUid] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void loadFirebaseServices().then(async (services) => {
      if (!services || !active) return;
      const { onAuthStateChanged } = await import('firebase/auth');
      if (active) unsubscribe = onAuthStateChanged(services.auth, (user) => setRentalCustomerUid(user?.uid || ''));
    });
    return () => { active = false; unsubscribe?.(); };
  }, []);

  const makeWhatsappUrl = (message: string) =>
    `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;

  // État formulaire Location
  const [selectedVehicle, setSelectedVehicle] = useState<string>('');
  const [rentalFullName, setRentalFullName] = useState('');
  const [rentalPhone, setRentalPhone] = useState('');
  const [rentalEmail, setRentalEmail] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [withDriver, setWithDriver] = useState(false);
  const [rentalMessage, setRentalMessage] = useState('');
  const [rentalSubmitted, setRentalSubmitted] = useState(false);
  const [rentalWhatsappUrl, setRentalWhatsappUrl] = useState('');
  const [rentalError, setRentalError] = useState('');
  const [rentalSending, setRentalSending] = useState(false);

  // État formulaire Dépannage
  const [assistFullName, setAssistFullName] = useState('');
  const [assistPhone, setAssistPhone] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [problemType, setProblemType] = useState<AssistanceProblemType>('mecanique');
  const [location, setLocation] = useState('');
  const [assistDesc, setAssistDesc] = useState('');
  const [assistSubmitted, setAssistSubmitted] = useState(false);
  const [assistWhatsappUrl, setAssistWhatsappUrl] = useState('');
  const [assistError, setAssistError] = useState('');
  const [assistSending, setAssistSending] = useState(false);

  const [apartmentName, setApartmentName] = useState('');
  const [apartmentPhone, setApartmentPhone] = useState('');
  const [apartmentArrival, setApartmentArrival] = useState('');
  const [apartmentDeparture, setApartmentDeparture] = useState('');
  const [apartmentGuests, setApartmentGuests] = useState(1);
  const [apartmentDetails, setApartmentDetails] = useState('');
  const [apartmentError, setApartmentError] = useState('');
  const [apartmentWhatsappUrl, setApartmentWhatsappUrl] = useState('');
  const [selectedApartment, setSelectedApartment] = useState('');
  const [apartmentSending, setApartmentSending] = useState(false);

  const handleRentalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rentalFullName.trim() || !rentalPhone.trim() || !rentalEmail.trim() || !startDate || !endDate) return;

    if (endDate <= startDate) {
      setRentalError('La date de retour doit être après la date de départ.');
      return;
    }

    setRentalError('');
    setRentalSending(true);
    const message = [
      'Bonjour, je souhaite me renseigner sur la location d’un véhicule.',
      `Nom : ${rentalFullName.trim()}`,
      `Téléphone : ${rentalPhone.trim()}`,
      `E-mail : ${rentalEmail.trim()}`,
      `Véhicule souhaité : ${selectedVehicle || 'À définir'}`,
      `Départ : ${startDate}`,
      `Retour : ${endDate}`,
      `Avec chauffeur : ${withDriver ? 'Oui' : 'Non'}`,
      rentalMessage.trim() ? `Précisions : ${rentalMessage.trim()}` : '',
      'Merci de confirmer la disponibilité et le tarif.',
    ].filter(Boolean).join('\n');
    setRentalWhatsappUrl(makeWhatsappUrl(message));
    try {
      const record = await createPublicFirestoreRequest('rentalRequests', {
        fullName: rentalFullName.trim(), phone: rentalPhone.trim(), customerEmail: rentalEmail.trim(), ...(rentalCustomerUid ? { customerUid: rentalCustomerUid } : {}), vehicleName: selectedVehicle || '',
        startDate, endDate, withDriver, message: rentalMessage.trim(),
      });
      cachePublicFirestoreRecord('ferrari_lounge_rental_requests_v2', record);
      setRentalSubmitted(true);
    } catch (error) { setRentalError(error instanceof Error ? error.message : 'Envoi impossible. Réessayez.'); }
    finally { setRentalSending(false); }
  };

  const handleAssistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assistFullName.trim() || !assistPhone.trim() || !vehicleModel.trim() || !location.trim())
      return;

    setAssistError(''); setAssistSending(true);
    const message = [
      'Bonjour, je souhaite demander une assistance automobile.',
      `Nom : ${assistFullName.trim()}`,
      `Téléphone : ${assistPhone.trim()}`,
      `Véhicule : ${vehicleModel.trim()}`,
      `Panne : ${problemType}`,
      `Localisation : ${location.trim()}`,
      assistDesc.trim() ? `Description : ${assistDesc.trim()}` : '',
      'Merci de confirmer la disponibilité et le délai d’intervention.',
    ].filter(Boolean).join('\n');
    setAssistWhatsappUrl(makeWhatsappUrl(message));
    try {
      const record = await createPublicFirestoreRequest('assistanceRequests', {
        fullName: assistFullName.trim(), phone: assistPhone.trim(), vehicleModel: vehicleModel.trim(),
        problemType, location: location.trim(), description: assistDesc.trim(),
      });
      cachePublicFirestoreRecord('ferrari_lounge_assistance_requests_v2', record);
      setAssistSubmitted(true);
    } catch (error) { setAssistError(error instanceof Error ? error.message : 'Envoi impossible. Réessayez.'); }
    finally { setAssistSending(false); }
  };

  const handleApartmentInquiry = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (apartmentDeparture <= apartmentArrival) {
      setApartmentError('La date de départ doit être après la date d’arrivée.');
      return;
    }

    setApartmentError('');
    const message = [
      'Bonjour, je souhaite me renseigner sur la location d’un appartement.',
      `Nom : ${apartmentName.trim()}`,
      `Téléphone : ${apartmentPhone.trim()}`,
      `Arrivée : ${apartmentArrival}`,
      `Départ : ${apartmentDeparture}`,
      `Voyageurs : ${apartmentGuests}`,
      apartmentDetails.trim() ? `Précisions : ${apartmentDetails.trim()}` : '',
      'Merci de me confirmer les disponibilités, le quartier et le tarif.',
    ].filter(Boolean).join('\n');

    setApartmentWhatsappUrl(makeWhatsappUrl(message)); setApartmentSending(true);
    try {
      const listing = apartments.find((item) => item.id === selectedApartment);
      const record = await createPublicFirestoreRequest('apartmentRequests', {
        fullName: apartmentName.trim(), phone: apartmentPhone.trim(), apartmentId: listing?.id || '',
        apartmentName: listing?.name || '', startDate: apartmentArrival, endDate: apartmentDeparture,
        guestsCount: Number(apartmentGuests), message: apartmentDetails.trim(),
      });
      cachePublicFirestoreRecord('ferrari_lounge_apartment_requests_v2', record as unknown as Record<string, unknown> & { id: string });
      setApartmentError('Demande enregistrée et transmise à l’établissement. Elle reste à confirmer.');
    } catch (error) { setApartmentError(error instanceof Error ? error.message : 'Envoi impossible. Réessayez.'); }
    finally { setApartmentSending(false); }
  };

  const shareCurrentLocation = () => {
    if (!navigator.geolocation) {
      setAssistLocationError('La localisation automatique n’est pas disponible sur cet appareil.');
      return;
    }
    setAssistLocationError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setLocation(`${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`),
      () => setAssistLocationError('Position non partagée. Vous pouvez saisir votre quartier manuellement.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <section id="services-auto" className="section-wrapper automotive-section">
      <div className="container">
        {/* Header */}
        {(activeTab === 'location' || activeTab === 'depannage') && <div className="text-center mx-auto automotive-header">
          <div className="section-tag">
            <CarIcon size={14} />
            <span>Pôle Mobilité & Expertise</span>
          </div>

          <h2 className="section-title">
            Mobilité & Séjours <br />
            <span className="heading-red">by Auto Craze 229</span>
          </h2>

          <p className="section-description mx-auto">
            Location de voitures et dépannage automobile : renseignez votre besoin et contactez Auto Craze 229.
          </p>

          <div className="gold-divider center" />

          {/* Tab Switcher */}
          <div className="auto-tab-nav">
            <button
              type="button"
              className={`auto-tab-btn ${activeTab === 'location' ? 'active' : ''}`}
              onClick={() => onTabChange('location')}
            >
              <CarIcon size={18} />
              <span>Location de Voitures</span>
            </button>
            <button
              type="button"
              className={`auto-tab-btn ${activeTab === 'depannage' ? 'active' : ''}`}
              onClick={() => onTabChange('depannage')}
            >
              <PhoneIcon size={18} />
              <span>Dépannage & Assistance</span>
            </button>
          </div>
        </div>}

        {/* ===================== TAB 1 : LOCATION DE VOITURES ===================== */}
        {activeTab === 'location' && (
          <div className="tab-pane-fade">
            <div className="rental-grid">
              {/* Colonne Liste des véhicules */}
              <div className="rental-catalog-col">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="pane-col-title font-brand">Véhicules Disponibles</h3>
                  <span className="count-badge">{vehicles.length} répertorié(s)</span>
                </div>

                {vehicles.length === 0 ? (
                  <div className="card-luxury zero-auto-box">
                    <div className="zero-icon">🚗</div>
                    <h4 className="font-brand">Aucun véhicule répertorié pour le moment</h4>
                    <p>
                      Notre catalogue de véhicules est en cours d'actualisation par la direction
                      Auto Craze 229.
                    </p>
                    <p className="zero-hint">
                      Vous pouvez soumettre une demande spontanée ci-contre ou nous joindre
                      directement par téléphone pour connaître les modèles actuellement disponibles.
                    </p>
                    <a
                      href={`tel:${phone.replace(/\s+/g, '')}`}
                      className="btn btn-outline-gold btn-sm zero-phone-btn"
                    >
                      <PhoneIcon size={14} />
                      <span>Appeler le {phone}</span>
                    </a>
                  </div>
                ) : (
                  <div className="vehicles-list-stack">
                    {vehicles.map((v) => (
                      <article
                        key={v.id}
                        className={`card-luxury vehicle-item-card ${
                          selectedVehicle === v.name ? 'selected' : ''
                        }`}
                      >
                        {v.image && (
                          <div className="vehicle-thumb-wrap">
                            <img src={v.image} alt={v.name} className="vehicle-thumb" />
                          </div>
                        )}
                        <div className="vehicle-info">
                          <div className="vehicle-head">
                            <h4 className="vehicle-title font-brand">{v.name}</h4>
                            <span
                              className={`status-pill ${
                                v.isAvailable ? 'status-avail' : 'status-unavail'
                              }`}
                            >
                              {v.statusNotice || (v.isAvailable ? 'Disponible · confirmation requise' : 'Indisponible')}
                            </span>
                          </div>
                          <span className="vehicle-category">
                            {v.brand} • {v.category}
                          </span>
                          <p className="vehicle-desc">{v.description}</p>
                          <div className="vehicle-foot">
                            {v.dailyRate ? (
                              <span className="vehicle-price">
                                <strong>{v.dailyRate.toLocaleString()} FCFA</strong> / jour
                              </span>
                            ) : (
                              <span className="vehicle-price text-muted">Tarif sur devis</span>
                            )}
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                selectedVehicle === v.name ? 'btn-red' : 'btn-outline-gold'
                              }`}
                              aria-pressed={selectedVehicle === v.name}
                              onClick={() => setSelectedVehicle(v.name)}
                            >
                              {selectedVehicle === v.name ? 'Sélectionné' : 'Choisir ce modèle'}
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              {/* Colonne Formulaire de location */}
              <div className="rental-form-col">
                <div className="card-luxury rental-form-card">
                  <h3 className="form-heading font-brand">Demande de Location</h3>
                  <p className="form-subheading">
                    Renseignez vos dates et préférences, puis préparez un message WhatsApp pour
                    demander les disponibilités et le tarif.
                  </p>
                  <div className="automotive-direct-actions">
                    <a className="btn btn-outline-red btn-sm" href={`tel:${phone.replace(/\s+/g, '')}`}>
                      Appeler
                    </a>
                    <a
                      className="btn btn-whatsapp btn-sm"
                      href={makeWhatsappUrl('Bonjour, je souhaite me renseigner sur la location de véhicules.')}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      WhatsApp
                    </a>
                  </div>

                  {rentalSubmitted ? (
                    <div className="auto-success-state">
                      <div className="success-icon-wrap">
                        <CheckIcon size={28} />
                      </div>
                      <h4 className="font-brand">Demande transmise</h4>
                      <p>Votre demande a été enregistrée dans le tableau de bord. L’équipe doit encore confirmer les disponibilités.</p>
                      <a className="btn btn-whatsapp mt-3" href={rentalWhatsappUrl} target="_blank" rel="noopener noreferrer">
                        Ouvrir WhatsApp et envoyer la demande
                      </a>
                      <button
                        type="button"
                        className="btn btn-outline-red btn-sm mt-3"
                        onClick={() => {
                          setRentalSubmitted(false);
                          setRentalWhatsappUrl('');
                          setRentalFullName('');
                          setRentalPhone('');
                          setRentalEmail('');
                          setStartDate('');
                          setEndDate('');
                          setWithDriver(false);
                          setSelectedVehicle('');
                          setRentalMessage('');
                        }}
                      >
                        Effectuer une autre demande
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleRentalSubmit} className="auto-form">
                      <div className="form-group">
                        <label className="form-label">
                          Nom complet <span className="req">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ex: Jean-Marc Dossou"
                          className="form-input"
                          value={rentalFullName}
                          onChange={(e) => setRentalFullName(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">
                          Téléphone / WhatsApp <span className="req">*</span>
                        </label>
                        <input
                          type="tel"
                          required
                          pattern="[0-9+(). -]{7,}"
                          title="Saisissez un numéro de téléphone valide."
                          placeholder="+229 97 00 00 00"
                          className="form-input"
                          value={rentalPhone}
                          onChange={(e) => setRentalPhone(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="rental-email">Adresse e-mail <span className="req">*</span></label>
                        <input id="rental-email" type="email" required autoComplete="email" placeholder="vous@exemple.com" className="form-input" value={rentalEmail} onChange={(e) => setRentalEmail(e.target.value)} />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Modèle souhaité</label>
                        <input
                          type="text"
                          placeholder="Ex: SUV Berline, Mercedes, ou modèle choisi"
                          className="form-input"
                          value={selectedVehicle}
                          onChange={(e) => setSelectedVehicle(e.target.value)}
                        />
                      </div>

                      <div className="form-row-2">
                        <div className="form-group">
                          <label className="form-label">
                            Date de début <span className="req">*</span>
                          </label>
                          <input
                            type="date"
                            required
                            min={new Date().toISOString().split('T')[0]}
                            className="form-input"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                          />
                        </div>

                        <div className="form-group">
                          <label className="form-label">
                            Date de fin <span className="req">*</span>
                          </label>
                          <input
                            type="date"
                            required
                            min={startDate || new Date().toISOString().split('T')[0]}
                            className="form-input"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="checkbox-custom-label">
                          <input
                            type="checkbox"
                            checked={withDriver}
                            onChange={(e) => setWithDriver(e.target.checked)}
                          />
                          <span>Souhait d’un chauffeur (à confirmer)</span>
                        </label>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Précisions supplémentaires</label>
                        <textarea
                          rows={2}
                          placeholder="Itinéraire, besoin particulier, transfert aéroport..."
                          className="form-textarea"
                          value={rentalMessage}
                          onChange={(e) => setRentalMessage(e.target.value)}
                        />
                      </div>

                      {rentalError && <p className="form-error" role="alert">{rentalError}</p>}

                      <button
                        type="submit"
                        className="btn btn-red w-full mt-2"
                      >
                        <span>{rentalSending ? 'Envoi en cours…' : 'Transmettre la demande'}</span>
                        <ArrowRightIcon size={16} />
                      </button>
                    </form>
                  )}
                  <p className="rental-loyalty-note">Créez un compte ou connectez-vous pour garder l’historique de vos commandes et bénéficier des offres exclusives Ferrari Lounge. <a href="/compte">Connexion / création de compte</a></p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== TAB 2 : DÉPANNAGE & ASSISTANCE ===================== */}
        {activeTab === 'depannage' && (
          <div className="tab-pane-fade">
            <div className="depannage-layout">
              {/* Infos & Engagement */}
              <div className="depannage-info-col">
                <div className="card-luxury depannage-banner">
                  <div className="banner-tag">Zone d'intervention à confirmer</div>
                  <h3 className="banner-title font-brand">Demande d'assistance automobile</h3>
                  <p className="banner-desc">
                    Pour connaître les possibilités d'intervention et les délais, contactez Auto Craze 229.
                  </p>

                  <div className="hotline-card">
                    <span className="hotline-label">Contact téléphonique :</span>
                    <a href={`tel:${phone.replace(/\s+/g, '')}`} className="hotline-number">
                      <PhoneIcon size={20} />
                      <span>{phone}</span>
                    </a>
                    <span className="hotline-note">Disponibilité à confirmer par téléphone</span>
                  </div>
                  <a
                    className="btn btn-whatsapp assistance-direct-whatsapp"
                    href={makeWhatsappUrl('Bonjour, je souhaite me renseigner sur le dépannage automobile. Pouvez-vous me communiquer les possibilités d’assistance ?')}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp
                  </a>

                  <p className="banner-desc">
                    Les types d'intervention, la zone couverte et les délais sont à confirmer par
                    téléphone avant tout déplacement.
                  </p>
                </div>
              </div>

              {/* Formulaire Assistance */}
              <div className="depannage-form-col">
                <div className="card-luxury depannage-form-card">
                  <h3 className="form-heading font-brand">Signaler une Urgence / Panne</h3>
                  <p className="form-subheading">
                    Préparez un message WhatsApp, puis envoyez-le pour signaler une panne. Pour une
                    urgence, appelez directement le numéro ci-dessus.
                  </p>

                  {assistSubmitted ? (
                    <div className="auto-success-state">
                      <div className="success-icon-wrap">
                        <CheckIcon size={28} />
                      </div>
                      <h4 className="font-brand">Demande transmise</h4>
                      <p>Le signalement a été enregistré dans le tableau de bord. En cas d’urgence, appelez aussi l’établissement.</p>
                      <a className="btn btn-whatsapp mt-3" href={assistWhatsappUrl} target="_blank" rel="noopener noreferrer">
                        Ouvrir WhatsApp et envoyer le signalement
                      </a>
                      <button
                        type="button"
                        className="btn btn-outline-red btn-sm mt-3"
                        onClick={() => {
                          setAssistSubmitted(false);
                          setAssistWhatsappUrl('');
                          setAssistFullName('');
                          setAssistPhone('');
                          setVehicleModel('');
                          setLocation('');
                          setAssistDesc('');
                        }}
                      >
                        Nouveau signalement
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleAssistSubmit} className="auto-form">
                      {assistError && <p className="form-error" role="alert">{assistError}</p>}
                      <div className="form-row-2">
                        <div className="form-group">
                          <label className="form-label">
                            Votre Nom complet <span className="req">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Ex: Alain Sètondji"
                            className="form-input"
                            value={assistFullName}
                            onChange={(e) => setAssistFullName(e.target.value)}
                          />
                        </div>

                        <div className="form-group">
                          <label className="form-label">
                            Téléphone d'urgence <span className="req">*</span>
                          </label>
                          <input
                            type="tel"
                            required
                            pattern="[0-9+(). -]{7,}"
                            title="Saisissez un numéro de téléphone valide."
                            placeholder="+229 01 00 00 00"
                            className="form-input"
                            value={assistPhone}
                            onChange={(e) => setAssistPhone(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="form-row-2">
                        <div className="form-group">
                          <label className="form-label">
                            Véhicule (Marque & Modèle) <span className="req">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Ex: Toyota RAV4, Hyundai Elantra..."
                            className="form-input"
                            value={vehicleModel}
                            onChange={(e) => setVehicleModel(e.target.value)}
                          />
                        </div>

                        <div className="form-group">
                          <label className="form-label">
                            Type de panne <span className="req">*</span>
                          </label>
                          <select
                            className="form-select"
                            value={problemType}
                            onChange={(e) =>
                              setProblemType(e.target.value as AssistanceProblemType)
                            }
                          >
                            <option value="mecanique">Problème Mécanique / Moteur</option>
                            <option value="batterie">Batterie à plat / Déchargée</option>
                            <option value="crevaison">Crevaison / Pneu endommagé</option>
                            <option value="demarrage">Refus de démarrage</option>
                            <option value="autre">Autre problème (à décrire)</option>
                          </select>
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label">
                          Quartier / Repère précis <span className="req">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ex: Akpakpa, carrefour Ciné Concorde, Cotonou..."
                          className="form-input"
                          value={location}
                          onChange={(e) => {
                            setLocation(e.target.value);
                            setAssistLocationError('');
                          }}
                        />
                        <button type="button" className="location-share-btn" onClick={shareCurrentLocation}>
                          Utiliser ma position actuelle
                        </button>
                        {assistLocationError && <p className="form-error" role="alert">{assistLocationError}</p>}
                      </div>

                      <div className="form-group">
                        <label className="form-label">Description du problème constaté</label>
                        <textarea
                          rows={3}
                          placeholder="Bruits suspects, voyant rouge allumé, fumée, situation exacte..."
                          className="form-textarea"
                          value={assistDesc}
                          onChange={(e) => setAssistDesc(e.target.value)}
                        />
                      </div>

                      <button
                        type="submit"
                        className="btn btn-red w-full mt-2"
                      >
                        <span>{assistSending ? 'Envoi en cours…' : 'Transmettre le signalement'}</span>
                        <ArrowRightIcon size={16} />
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'appartements' && (
          <div className="tab-pane-fade">
            <div className="depannage-layout apartments-layout">
              <div className="depannage-banner apartments-intro">
                <div className="banner-tag">Séjours & hébergement</div>
                <h3 className="banner-title font-brand">Location d’appartements</h3>
                <p className="banner-desc">
                  Consultez les annonces publiées et transmettez une demande de séjour. L’équipe confirmera les disponibilités.
                </p>
                {apartments.filter((item) => item.isAvailable).length === 0 ? <div className="apartment-notice card-glass">Aucune annonce publiée pour le moment. Vous pouvez envoyer une demande générale.</div> : <div className="apartment-gallery">{apartments.filter((item) => item.isAvailable).map((item) => <article className="card-luxury" key={item.id}>{item.images.length > 0 && <div className="apartment-photo-list">{item.images.map((image, index) => <img key={`${item.id}-${index}`} src={image} alt={`${item.name} — photo ${index + 1}`} loading="lazy"/>)}</div>}<h4>{item.name}</h4><p>{item.location} · {item.bedrooms} chambre(s)</p><p>{item.description}</p>{item.amenities.length > 0 && <small>{item.amenities.join(' · ')}</small>}{item.rentalPrice !== null && <p>{item.rentalPrice.toLocaleString('fr-FR')} FCFA</p>}{item.statusNotice && <small>{item.statusNotice}</small>}</article>)}</div>}
                  <a href={`tel:${phone.replace(/\s+/g, '')}`} className="btn btn-red apartment-call-link">
                    <PhoneIcon size={17} /> Appeler pour se renseigner
                  </a>
                <a
                  className="btn btn-whatsapp apartment-call-link"
                  href={makeWhatsappUrl('Bonjour, je souhaite me renseigner sur les appartements disponibles à la location.')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp
                </a>
              </div>

              <div className="rental-form-card apartments-form-card">
                <h3 className="form-heading font-brand">Décrire votre séjour</h3>
                <p className="form-subheading">
                  Votre demande sera transmise au tableau de bord. Elle ne vaut pas confirmation de réservation.
                </p>

                <form className="auto-form" onSubmit={handleApartmentInquiry}>
                  {apartmentError && <p className={apartmentError.startsWith('Demande enregistrée') ? 'form-success' : 'form-error'} role="status">{apartmentError}</p>}
                  <div className="form-group"><label htmlFor="apartment-select" className="form-label">Appartement souhaité</label><select id="apartment-select" className="form-select" value={selectedApartment} onChange={(e) => setSelectedApartment(e.target.value)}><option value="">Demande générale / à définir</option>{apartments.filter((item) => item.isAvailable).map((item) => <option key={item.id} value={item.id}>{item.name} — {item.location}</option>)}</select></div>
                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="apartment-name" className="form-label">Nom complet *</label>
                      <input
                        id="apartment-name"
                        className="form-input"
                        required
                        value={apartmentName}
                        onChange={(e) => {
                          setApartmentName(e.target.value);
                          setApartmentWhatsappUrl('');
                        }}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="apartment-phone" className="form-label">Téléphone *</label>
                      <input
                        id="apartment-phone"
                        type="tel"
                        className="form-input"
                        required
                        pattern="[0-9+(). -]{7,}"
                        title="Saisissez un numéro de téléphone valide."
                        value={apartmentPhone}
                        onChange={(e) => {
                          setApartmentPhone(e.target.value);
                          setApartmentWhatsappUrl('');
                        }}
                        placeholder="+229 ..."
                      />
                    </div>
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="apartment-arrival" className="form-label">Date d’arrivée *</label>
                      <input
                        id="apartment-arrival"
                        type="date"
                        className="form-input"
                        required
                        min={new Date().toISOString().split('T')[0]}
                        value={apartmentArrival}
                        onChange={(e) => {
                          setApartmentArrival(e.target.value);
                          setApartmentWhatsappUrl('');
                        }}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="apartment-departure" className="form-label">Date de départ *</label>
                      <input
                        id="apartment-departure"
                        type="date"
                        className="form-input"
                        required
                        min={apartmentArrival || new Date().toISOString().split('T')[0]}
                        value={apartmentDeparture}
                        onChange={(e) => {
                          setApartmentDeparture(e.target.value);
                          setApartmentWhatsappUrl('');
                        }}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="apartment-guests" className="form-label">Nombre de voyageurs *</label>
                    <input
                      id="apartment-guests"
                      type="number"
                      min="1"
                      className="form-input"
                      required
                      value={apartmentGuests}
                      onChange={(e) => {
                        setApartmentGuests(Number(e.target.value));
                        setApartmentWhatsappUrl('');
                      }}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="apartment-details" className="form-label">Quartier ou précisions souhaités</label>
                    <textarea
                      id="apartment-details"
                      rows={3}
                      className="form-textarea"
                      value={apartmentDetails}
                      onChange={(e) => {
                        setApartmentDetails(e.target.value);
                        setApartmentWhatsappUrl('');
                      }}
                      placeholder="Quartier, type d’appartement ou besoins particuliers"
                    />
                  </div>

                  {apartmentError && (
                    <p className="form-error" role="alert">{apartmentError}</p>
                  )}

                  <button type="submit" disabled={apartmentSending} className="btn btn-outline-gold w-full">
                    {apartmentSending ? 'Envoi en cours…' : 'Transmettre la demande'}
                    <ArrowRightIcon size={16} />
                  </button>
                  {apartmentWhatsappUrl && (
                    <a
                      className="btn btn-whatsapp w-full mt-3"
                      href={apartmentWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Ouvrir WhatsApp et envoyer la demande
                    </a>
                  )}
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
