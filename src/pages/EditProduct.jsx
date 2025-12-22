import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { ArrowLeft, Save, Image as ImageIcon, X, Loader, CheckCircle } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { auth, db } from '../firebase/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { uploadToCloudinary } from '../utils/cloudinary';
import { motion, AnimatePresence } from 'framer-motion';

export default function EditProduct() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [user, setUser] = useState(null);
  
  const [loadingFetch, setLoadingFetch] = useState(true);
  const [loadingSave, setLoadingSave] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [formData, setFormData] = useState({
    name: '', price: '', unit: 'kg', category: 'Sayuran', stock: '', description: ''
  });
  
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [originalImageUrl, setOriginalImageUrl] = useState('');

  const categories = ['Sayuran', 'Buah-buahan', 'Rempah-rempah', 'Daging Hewan', 'Produk Olahan'];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        navigate('/login');
      } else {
        setUser(currentUser);
        await fetchProductData(id, currentUser.uid);
      }
    });
    return () => unsubscribe();
  }, [id, navigate]);

  const fetchProductData = async (productId, userId) => {
    try {
        const docRef = doc(db, "products", productId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            if (data.sellerId !== userId) {
                alert("Anda tidak memiliki izin untuk mengedit produk ini.");
                navigate('/dashboard');
                return;
            }
            setFormData({
                name: data.name,
                price: data.price,
                unit: data.unit,
                category: data.category,
                stock: data.stock,
                description: data.description || ''
            });
            if (data.image) {
                setImagePreview(data.image);
                setOriginalImageUrl(data.image);
            }
        } else {
            alert("Produk tidak ditemukan.");
            navigate('/dashboard');
        }
    } catch (error) {
        console.error("Error fetching product:", error);
    } finally {
        setLoadingFetch(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoadingSave(true);

    try {
        const docRef = doc(db, "products", id);
        let finalImageUrl = originalImageUrl;

        if (imageFile) {
            const uploadResult = await uploadToCloudinary(imageFile);
            if (uploadResult) finalImageUrl = uploadResult.url;
        } else if (!imagePreview) {
            finalImageUrl = ''; 
        }

        const updatedData = {
            name: formData.name,
            price: Number(formData.price),
            stock: Number(formData.stock),
            unit: formData.unit,
            category: formData.category,
            description: formData.description,
            image: finalImageUrl,
            updatedAt: new Date().toISOString()
        };

        await updateDoc(docRef, updatedData);
        setShowSuccessModal(true);

    } catch (error) {
        console.error("Gagal update produk:", error);
        alert("Terjadi kesalahan saat menyimpan perubahan.");
    } finally {
        setLoadingSave(false);
    }
  };

  const formStyles = `
    .form-container { max-width: 800px; margin: 2rem auto; padding: 0 1.5rem; }
    .form-card { background: white; padding: 2rem; border-radius: 16px; border: 1px solid var(--border-color); box-shadow: var(--shadow-sm); }
    .form-header { display: flex; align-items: center; gap: 1rem; margin-bottom: 2rem; border-bottom: 1px solid #eee; padding-bottom: 1rem; }
    .back-btn { background: none; border: none; cursor: pointer; color: var(--text-muted); display: flex; align-items: center; }
    .back-btn:hover { color: var(--primary); }
    
    .form-group { margin-bottom: 1.5rem; }
    .form-label { display: block; font-weight: 600; margin-bottom: 0.5rem; color: var(--text-main); }
    .form-input, .form-select, .form-textarea { width: 100%; padding: 0.8rem; border: 1px solid var(--border-color); border-radius: 10px; font-family: inherit; font-size: 0.95rem; }
    .form-input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--secondary); }
    
    .image-upload-box {
        border: 2px dashed var(--border-color); border-radius: 12px; padding: 2rem; text-align: center;
        background: #F9FAFB; cursor: pointer; position: relative; transition: all 0.2s;
        min-height: 200px; display: flex; align-items: center; justify-content: center; flex-direction: column;
    }
    .image-upload-box:hover { border-color: var(--primary); background: #F0FDF4; }
    
    .preview-container { position: relative; width: 100%; height: 100%; text-align: center; }
    .btn-remove-img {
        position: absolute; top: -10px; right: -10px; background: white; border: 1px solid #eee;
        border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center;
        cursor: pointer; box-shadow: 0 2px 5px rgba(0,0,0,0.1); color: #E53935; z-index: 5;
    }

    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
    
    /* MODAL */
    .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 1rem; }
    .modal-box { background: white; padding: 2.5rem; border-radius: 20px; text-align: center; max-width: 400px; width: 100%; box-shadow: 0 20px 50px rgba(0,0,0,0.2); }
    .modal-icon-wrapper { width: 80px; height: 80px; background: var(--secondary); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem auto; }
    .modal-btn { background: var(--primary); color: white; border: none; padding: 0.9rem 2rem; border-radius: 12px; font-weight: 600; cursor: pointer; margin-top: 1.5rem; width: 100%; font-size: 1rem; }
    .modal-btn:hover { background: var(--primary-hover); }

    /* RESPONSIVE */
    @media (max-width: 600px) { 
        .form-container { padding: 1rem; margin: 1rem auto; }
        .form-card { padding: 1.5rem; }
        .grid-2 { grid-template-columns: 1fr; gap: 1rem; }
    }
  `;

  if (loadingFetch) return <div style={{padding:'5rem', textAlign:'center'}}>Memuat data produk...</div>;

  return (
    <>
      <style>{formStyles}</style>
      <Navbar />
      
      <AnimatePresence>
        {showSuccessModal && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="modal-overlay">
                <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="modal-box">
                    <div className="modal-icon-wrapper"><CheckCircle size={45} color="var(--primary)" strokeWidth={2.5} /></div>
                    <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: '#111', fontWeight:'800' }}>Perubahan Disimpan!</h3>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.5' }}>Data produk <strong>{formData.name}</strong> telah berhasil diperbarui.</p>
                    <button onClick={() => navigate('/dashboard')} className="modal-btn">Kembali ke Dashboard</button>
                </motion.div>
            </motion.div>
        )}
      </AnimatePresence>

      <div className="form-container">
        <div className="form-card">
            <div className="form-header">
                <button onClick={() => navigate('/dashboard')} className="back-btn"><ArrowLeft size={24} /></button>
                <h2 style={{margin:0, fontSize:'1.5rem'}}>Edit Produk</h2>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label className="form-label">Foto Produk</label>
                    <div className="image-upload-box">
                        <input type="file" accept="image/*" onChange={handleImageChange} style={{position:'absolute', top:0, left:0, width:'100%', height:'100%', opacity:0, cursor: imagePreview ? 'default' : 'pointer', zIndex: imagePreview ? -1 : 2}} />
                        {imagePreview ? (
                            <div className="preview-container">
                                <img src={imagePreview} alt="Preview" style={{maxHeight:'200px', width:'100%', objectFit:'contain', borderRadius:'8px'}} />
                                <button type="button" onClick={handleRemoveImage} className="btn-remove-img"><X size={16} /></button>
                            </div>
                        ) : (
                            <div style={{color:'var(--text-muted)'}}>
                                <div style={{margin:'0 auto 10px', width:'60px', height:'60px', background:'#eee', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center'}}><ImageIcon size={30} color="#999"/></div>
                                <span style={{fontWeight:'500'}}>Klik untuk ganti foto</span>
                                <p style={{fontSize:'0.8rem', marginTop:'5px'}}>Format JPG, PNG (Max 5MB)</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="form-group">
                    <label className="form-label">Nama Produk</label>
                    <input type="text" name="name" className="form-input" value={formData.name} required onChange={handleChange}/>
                </div>

                <div className="grid-2">
                    <div className="form-group">
                        <label className="form-label">Kategori</label>
                        <select name="category" className="form-select" value={formData.category} onChange={handleChange}>
                            {categories.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Stok</label>
                        <input type="number" name="stock" className="form-input" value={formData.stock} required onChange={handleChange}/>
                    </div>
                </div>

                <div className="grid-2">
                    <div className="form-group">
                        <label className="form-label">Harga Satuan (Rp)</label>
                        <input type="number" name="price" className="form-input" value={formData.price} required onChange={handleChange}/>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Satuan</label>
                        <select name="unit" className="form-select" value={formData.unit} onChange={handleChange}>
                            <option value="kg">Kilogram (kg)</option>
                            <option value="gr">Gram (gr)</option>
                            <option value="ikat">Ikat</option>
                            <option value="pcs">Pcs / Buah</option>
                            <option value="karung">Karung</option>
                            <option value="bks">Bungkus</option>
                        </select>
                    </div>
                </div>

                <div className="form-group">
                    <label className="form-label">Deskripsi Produk</label>
                    <textarea name="description" className="form-textarea" rows="4" value={formData.description} onChange={handleChange}></textarea>
                </div>

                <div style={{display:'flex', justifyContent:'flex-end', gap:'1rem'}}>
                    <button type="button" onClick={() => navigate('/dashboard')} className="btn btn-outline" style={{border:'1px solid #ccc', color:'#666'}}>Batal</button>
                    <button type="submit" className="btn btn-primary" disabled={loadingSave}>
                        {loadingSave ? <Loader className="spin" size={20}/> : <Save size={20} />} 
                        {loadingSave ? ' Menyimpan...' : ' Simpan Perubahan'}
                    </button>
                </div>
            </form>
        </div>
      </div>
      
      <style>{`
        @keyframes spin { 100% { transform: rotate(360deg); } }
        .spin { animation: spin 1s linear infinite; }
      `}</style>
    </>
  );
}