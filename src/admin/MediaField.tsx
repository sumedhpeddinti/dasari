import { useId, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { uploadImage } from '../content/api';
import { imageProps, type ImageField } from '../content/model';

type Props = {
  value: ImageField;
  onChange: (value: ImageField) => void;
  label: string;
  disabled?: boolean;
  simple?: boolean;
};

export function MediaField({ value, onChange, label, disabled, simple }: Props) {
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const { url } = await uploadImage(file);
      onChange({ ...value, src: url });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not upload this image.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-media">
      <strong className="admin-field-label">{label}</strong>
      {value.src && <img className="admin-media-thumbnail" {...imageProps(value)} alt={value.alt || label} />}
      <div className="admin-media-actions">
        <label htmlFor={inputId} className="admin-control" aria-disabled={disabled || busy}>
          <ImagePlus size={16} aria-hidden />
          {busy ? 'Uploading…' : value.src ? 'Replace image' : 'Upload image'}
        </label>
        <input
          className="admin-visually-hidden"
          type="file"
          id={inputId}
          accept="image/jpeg,image/png,image/webp,image/avif"
          disabled={disabled || busy}
          aria-label={value.src ? 'Replace ' + label : 'Upload ' + label}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            void upload(file);
          }}
        />
        {value.src && <button type="button" className="admin-icon" onClick={() => onChange({ ...value, src: '' })} disabled={disabled || busy} aria-label={'Remove ' + label}><Trash2 size={16} /></button>}
      </div>
      {error && <p className="admin-inline-error" role="alert">{error}</p>}
      {!simple && value.src && (
        <details className="admin-crop">
          <summary>Crop & image description</summary>
          <label>Image description<input value={value.alt ?? ''} maxLength={320} disabled={disabled} onChange={(e) => onChange({ ...value, alt: e.target.value })} /></label>
          <label>Horizontal position <input aria-label="Horizontal crop position" type="range" min="0" max="100" value={value.x ?? 50} disabled={disabled} onChange={(e) => onChange({ ...value, x: Number(e.target.value) })} /></label>
          <label>Vertical position <input aria-label="Vertical crop position" type="range" min="0" max="100" value={value.y ?? 50} disabled={disabled} onChange={(e) => onChange({ ...value, y: Number(e.target.value) })} /></label>
        </details>
      )}
    </div>
  );
}

export function ColorField({ label, value, onChange, disabled }: { label: string; value?: string; onChange: (value: string) => void; disabled?: boolean }) {
  return (
    <div className="admin-color">
      <label><input type="color" value={value || '#243a2c'} onChange={(e) => onChange(e.target.value)} disabled={disabled} />{label}</label>
      {value && <button type="button" className="admin-icon" aria-label={'Restore default ' + label.toLowerCase()} onClick={() => onChange('')} disabled={disabled}>Reset</button>}
    </div>
  );
}
