import { useState } from 'react';
import { Upload, X, Image as ImageIcon, Loader } from 'lucide-react';
import { uploadToCloudinary } from '../utils/cloudinary';

export default function ImageUpload({ onUploadSuccess, label = "Upload Foto" }) {
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Preview Lokal (Langsung muncul sebelum upload selesai)
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setLoading(true);

    try {
      // Upload ke Cloudinary
      const uploadedImage = await uploadToCloudinary(file);
      
      // Kirim URL balik ke parent component (Register/Produk/Profil)
      if (uploadedImage && onUploadSuccess) {
        onUploadSuccess(uploadedImage.url);
      }
    } catch (error) {
      alert("Gagal mengupload gambar. Silakan coba lagi.");
      setPreview(null);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = () => {
    setPreview(null);
    if (onUploadSuccess) onUploadSuccess(''); // Kosongkan data di parent
  };

  return (
    <div style={{ marginBottom: '1.5rem' }}>
      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: 'var(--text-main)', fontSize: '0.9rem' }}>
        {label}
      </label>

      {!preview ? (
        // TAMPILAN BELUM ADA GAMBAR
        <div style={{
          border: '2px dashed var(--border-color)', borderRadius: '12px',
          padding: '2rem', textAlign: 'center', cursor: 'pointer',
          transition: 'all 0.2s', background: '#F9FAFB', position: 'relative'
        }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.background = '#F0FDF4'; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.background = '#F9FAFB'; }}
        >
          <input 
            type="file" accept="image/*" 
            onChange={handleFileChange}
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} 
          />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', color: 'var(--text-muted)' }}>
            <div style={{ background: 'white', padding: '10px', borderRadius: '50%', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
                <Upload size={24} color="var(--primary)" />
            </div>
            <span style={{ fontSize: '0.9rem' }}>Klik atau seret foto ke sini</span>
            <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>JPG, PNG (Max 5MB)</span>
          </div>
        </div>
      ) : (
        // TAMPILAN SUDAH ADA GAMBAR (PREVIEW)
        <div style={{ position: 'relative', width: '100%', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
          
          {loading && (
            <div style={{
                position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.7)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10
            }}>
                <Loader className="spin" size={30} color="var(--primary)" />
            </div>
          )}

          <img src={preview} alt="Preview" style={{ width: '100%', height: '200px', objectFit: 'cover', display: 'block' }} />
          
          {!loading && (
            <button 
                onClick={handleRemove}
                type="button"
                style={{
                    position: 'absolute', top: '10px', right: '10px',
                    background: 'white', border: 'none', borderRadius: '50%',
                    width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                }}
            >
                <X size={16} color="#E53935" />
            </button>
          )}
        </div>
      )}
      
      {/* CSS Animasi Putar untuk Loading */}
      <style>{`
        @keyframes spin { 100% { transform: rotate(360deg); } }
        .spin { animation: spin 1s linear infinite; }
      `}</style>
    </div>
  );
}