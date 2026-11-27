import React, { useState } from 'react';
import type { CustomerReview } from '../../types';
import { cachePublicFirestoreRecord, createPublicFirestoreRequest } from '../../services/firebaseDataService';
import { ArrowRightIcon } from '../common/Icons';
import './Avis.css';

interface AvisProps {
  reviews: CustomerReview[];
  whatsapp: string;
}

export const Avis: React.FC<AvisProps> = ({ reviews, whatsapp }) => {
  // Affiche uniquement les avis réels validés par l'administration
  const approvedReviews = reviews.filter((r) => r.isApproved);

  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !comment.trim()) return;

    const message = [
      'Bonjour, je souhaite proposer un avis client pour Ferrari Lounge 229.',
      `Nom : ${authorName.trim()}`,
      `Note : ${rating}/5`,
      `Commentaire : ${comment.trim()}`,
      'Je comprends que cet avis sera publié uniquement après validation de l’établissement.',
    ].join('\n');
    setWhatsappUrl(`https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`);
    setSending(true); setSendError('');
    try {
      const record = await createPublicFirestoreRequest('reviews', { authorName: authorName.trim(), rating: Number(rating), comment: comment.trim(), date: new Date().toISOString().slice(0, 10), isApproved: false });
      cachePublicFirestoreRecord('ferrari_lounge_reviews_v2', record);
      setSubmitted(true);
    } catch (error) { setSendError(error instanceof Error ? error.message : 'Avis non transmis. Réessayez.'); }
    finally { setSending(false); }
  };

  const handleReset = () => {
    setSubmitted(false);
    setAuthorName('');
    setRating(5);
    setComment('');
    setWhatsappUrl('');
  };

  return (
    <section id="avis" className="section-wrapper avis-section">
      <div className="container">
        {/* Section Header */}
        <div className="text-center mx-auto avis-header">
          <div className="section-tag">
            <span className="section-tag-dot" />
            <span>Retours d'Expérience</span>
          </div>

          <h2 className="section-title">
            Témoignages & Avis <br />
            <span className="heading-red">de Notre Clientèle</span>
          </h2>

          <p className="section-description mx-auto">
            Consultez les avis publiés et partagez votre expérience.
          </p>

          <div className="gold-divider center" />
        </div>

        <div className="avis-layout">
          {/* Reviews List */}
          <div className="avis-list-col">
            <h3 className="avis-col-title font-brand">Avis clients</h3>

            {approvedReviews.length === 0 ? (
              <div className="card-luxury avis-empty-box">
                <span className="empty-star">⭐</span>
                <h4 className="font-brand">Aucun avis publié pour le moment</h4>
                <p>
                  Aucun avis n'est publié ici pour le moment. Les avis saisis dans le formulaire
                  restent sur votre appareil et ne sont pas transmis.
                </p>
              </div>
            ) : (
              <div className="reviews-cards-stack">
                {approvedReviews.map((rev) => (
                  <div key={rev.id} className="card-luxury review-card">
                    <div className="review-head">
                      <div>
                        <strong className="review-author">{rev.authorName}</strong>
                        <span className="review-date">{rev.date}</span>
                      </div>
                      <div className="review-stars">
                        {'★'.repeat(rev.rating)}
                        {'☆'.repeat(5 - rev.rating)}
                      </div>
                    </div>
                    <p className="review-text">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit Review Form */}
          <div className="avis-form-col">
            <div className="card-luxury review-form-card">
              <h3 className="form-heading font-brand">Laisser Votre Avis</h3>
              <p className="form-subheading">Votre avis sera transmis au tableau de bord, puis vérifié avant publication.</p>

              {submitted ? (
                <div className="review-success-state">
                  <h4 className="font-brand">Votre avis a été transmis</h4>
                  <p>
                    Il est en attente de validation par l’équipe avant publication.
                  </p>
                  <a className="btn btn-whatsapp" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                    Vérifier et envoyer mon avis
                  </a>
                  <button type="button" className="btn btn-outline-red btn-sm" onClick={handleReset}>
                    Rédiger un autre avis
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="review-form">
                  {sendError && <p className="form-error" role="alert">{sendError}</p>}
                  <div className="form-group">
                    <label className="form-label">
                      Votre Nom ou Prénom <span className="req">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Paul A."
                      className="form-input"
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Votre Note globale</label>
                    <div className="rating-selector">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className={`star-select-btn ${star <= rating ? 'active' : ''}`}
                          onClick={() => setRating(star)}
                        >
                          ★
                        </button>
                      ))}
                      <span className="rating-label-text">{rating} / 5 étoiles</span>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Votre Commentaire <span className="req">*</span>
                    </label>
                    <textarea
                      rows={4}
                      required
                      placeholder="Racontez votre expérience (accueil, plats dégustés, ambiance F1)..."
                      className="form-textarea"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sending}
                    className="btn btn-red review-submit-btn"
                  >
                    <span>{sending ? 'Envoi en cours…' : 'Transmettre mon avis'}</span>
                    <ArrowRightIcon size={16} />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
