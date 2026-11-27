import React, { useState } from 'react';
import { encodeImageForFirestore } from '../../services/firebaseDataService';

interface AdminImageFieldProps {
  label: string;
  image: string;
  onChange: (image: string) => void;
}

export const AdminImageField: React.FC<AdminImageFieldProps> = ({ label, image, onChange }) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file?: File) => {
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      onChange(await encodeImageForFirestore(file));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Le téléversement a échoué.');
    } finally {
      setUploading(false);
    }
  };

  const inputId = `image-upload-${label.replace(/\W/g, '-')}`;

  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <input type="url" className="form-input" placeholder="https://..." value={image} onChange={(event) => onChange(event.target.value)} />
      <label className="form-label" style={{ marginTop: 10 }} htmlFor={inputId}>
        {uploading ? 'Encodage de la photo…' : 'Ou enregistrer une petite photo dans Firestore'}
      </label>
      <input
        id={inputId}
        type="file"
        accept="image/*"
        disabled={uploading}
        onChange={(event) => {
          void handleFile(event.target.files?.[0]);
          event.currentTarget.value = '';
        }}
      />
      <small>Les photos locales sont encodées en base64 dans Firestore (180 Ko maximum par image). Une URL est recommandée pour les fichiers plus lourds.</small>
      {error && <p className="form-error" role="alert">{error}</p>}
      {image && <img src={image} alt="Aperçu de la photo" style={{ width: 160, height: 100, objectFit: 'cover', borderRadius: 8, marginTop: 10 }} />}
    </div>
  );
};
