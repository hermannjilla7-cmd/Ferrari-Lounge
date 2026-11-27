import React, { useState } from 'react';
import type { ApartmentListing, ApartmentRequest } from '../../types';
import { storageService } from '../../services/storageService';
import { AdminImageField } from './AdminImageField';

interface Props { apartments: ApartmentListing[]; requests: ApartmentRequest[] }
const emptyForm = { name: '', location: '', description: '', bedrooms: 1, amenities: '', monthlyPrice: '', images: ['', '', ''], isAvailable: false, statusNotice: '' };

export const AdminApartments: React.FC<Props> = ({ apartments, requests }) => {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const save = (event: React.FormEvent) => {
    event.preventDefault();
    storageService.saveApartment({
      id: editingId || undefined, name: form.name.trim(), location: form.location.trim(),
      description: form.description.trim(), bedrooms: Number(form.bedrooms),
      amenities: form.amenities.split(',').map((item) => item.trim()).filter(Boolean),
      rentalPrice: form.monthlyPrice ? Number(form.monthlyPrice) : null,
      images: form.images.filter(Boolean), isAvailable: form.isAvailable,
      statusNotice: form.statusNotice.trim() || undefined,
    });
    setForm(emptyForm); setEditingId(''); setShowForm(false);
  };
  const edit = (listing: ApartmentListing) => {
    setEditingId(listing.id); setShowForm(true);
    setForm({ name: listing.name, location: listing.location, description: listing.description, bedrooms: listing.bedrooms, amenities: listing.amenities.join(', '), monthlyPrice: listing.rentalPrice?.toString() || '', images: [...listing.images, '', '', ''].slice(0, 3), isAvailable: listing.isAvailable, statusNotice: listing.statusNotice || '' });
  };

  return <div className="admin-module-page">
    <div className="module-page-header"><div><h2 className="module-title font-brand">Appartements</h2><p className="module-subtitle">Gérez les annonces visibles et traitez les demandes reçues depuis le site.</p></div><button className="btn btn-red" onClick={() => { setForm(emptyForm); setEditingId(''); setShowForm(!showForm); }}>Ajouter un appartement</button></div>
    {showForm && <form className="card-luxury admin-form-grid" onSubmit={save}>
      <div className="form-group"><label className="form-label">Nom ou référence *</label><input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}/></div>
      <div className="form-group"><label className="form-label">Localisation *</label><input className="form-input" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}/></div>
      <div className="form-group"><label className="form-label">Chambres *</label><input className="form-input" type="number" min="0" required value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: Number(e.target.value) })}/></div>
      <div className="form-group"><label className="form-label">Tarif de location en FCFA (facultatif)</label><input className="form-input" type="number" min="0" value={form.monthlyPrice} onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })}/></div>
      <div className="form-group"><label className="form-label">Équipements (séparés par des virgules)</label><input className="form-input" value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })}/></div>
      <div className="form-group"><label className="form-label">Disponibilité</label><select className="form-select" value={String(form.isAvailable)} onChange={(e) => setForm({ ...form, isAvailable: e.target.value === 'true' })}><option value="true">Disponible</option><option value="false">Indisponible</option></select></div>
      <div className="form-group"><label className="form-label">Description *</label><textarea className="form-textarea" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}/></div>
      <div className="form-group"><label className="form-label">Précision de disponibilité</label><input className="form-input" value={form.statusNotice} onChange={(e) => setForm({ ...form, statusNotice: e.target.value })}/></div>
      {form.images.map((image, index) => <AdminImageField key={index} label={`Photo ${index + 1}`} image={image} onChange={(value) => setForm({ ...form, images: form.images.map((old, i) => i === index ? value : old) })}/>)}
      <div className="form-actions"><button className="btn btn-red" type="submit">{editingId ? 'Enregistrer les modifications' : 'Publier l’appartement'}</button><button className="btn btn-outline-gold" type="button" onClick={() => setShowForm(false)}>Annuler</button></div>
    </form>}
    <h3 className="font-brand">Catalogue ({apartments.length})</h3>
    {apartments.length === 0 ? <div className="card-luxury admin-empty-state">Aucun appartement enregistré.</div> : <div className="admin-table-wrapper card-luxury"><table className="admin-data-table"><thead><tr><th>Annonce</th><th>Chambres</th><th>Tarif</th><th>Statut</th><th>Actions</th></tr></thead><tbody>{apartments.map((item) => <tr key={item.id}><td><strong>{item.name}</strong><span className="date-sub">{item.location}</span></td><td>{item.bedrooms}</td><td>{item.rentalPrice ? `${item.rentalPrice.toLocaleString('fr-FR')} FCFA` : 'À confirmer'}</td><td>{item.isAvailable ? 'Disponible' : 'Indisponible'}</td><td><button className="btn btn-outline-gold btn-sm" onClick={() => edit(item)}>Modifier</button> <button className="btn btn-outline-red btn-sm" onClick={() => { if (window.confirm('Supprimer cette annonce ?')) storageService.deleteApartment(item.id); }}>Supprimer</button></td></tr>)}</tbody></table></div>}
    <h3 className="font-brand" style={{ marginTop: 32 }}>Demandes de visite / location ({requests.length})</h3>
    {requests.length === 0 ? <div className="card-luxury admin-empty-state">Aucune demande reçue.</div> : <div className="admin-table-wrapper card-luxury"><table className="admin-data-table"><thead><tr><th>Client</th><th>Appartement</th><th>Séjour</th><th>Voyageurs</th><th>Statut</th></tr></thead><tbody>{requests.map((request) => <tr key={request.id}><td><strong>{request.fullName}</strong><a href={`tel:${request.phone}`} className="table-phone-link">{request.phone}</a></td><td>{request.apartmentName || 'À définir'}</td><td>{request.startDate} — {request.endDate}</td><td>{request.guestsCount}</td><td><select className="form-select" value={request.status} onChange={(e) => storageService.updateApartmentRequestStatus(request.id, e.target.value as ApartmentRequest['status'])}><option value="pending">À traiter</option><option value="confirmed">Confirmée</option><option value="rejected">Refusée</option><option value="completed">Terminée</option></select></td></tr>)}</tbody></table></div>}
  </div>;
};
