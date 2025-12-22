import { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import { auth, db } from '../firebase/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion'; // Import AnimatePresence
import { User, Mail, Phone, MapPin, Save, X, Edit2, Shield, Calendar, Map, CheckCircle } from 'lucide-react'; // Tambah CheckCircle

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // State Mode Edit
  const [isEditing, setIsEditing] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false); // State Modal Success

  const [userData, setUserData] = useState({});
  const [formData, setFormData] = useState({});
  
  // State Wilayah
  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  
  const [selectedProv, setSelectedProv] = useState({ id: '', name: '' });
  const [selectedRegency, setSelectedRegency] = useState({ id: '', name: '' });
  const [selectedDistrict, setSelectedDistrict] = useState({ id: '', name: '' });
  const [selectedVillage, setSelectedVillage] = useState({ id: '', name: '' });
  const [street, setStreet] = useState(''); 

  const navigate = useNavigate();

  // 1. Load Data User
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        navigate('/login');
      } else {
        setUser(currentUser);
        try {
          const docRef = doc(db, "users", currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserData(data);
            setFormData(data);
          }
        } catch (err) {
          console.error("Gagal mengambil data profil:", err);
        } finally {
          setLoading(false);
        }
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  // 2. API Wilayah Logic
  useEffect(() => {
    if (isEditingAddress) {
        fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json`)
        .then(res => res.json()).then(data => setProvinces(data));
    }
  }, [isEditingAddress]);

  useEffect(() => {
    if (selectedProv.id) {
        fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${selectedProv.id}.json`)
        .then(res => res.json()).then(data => setRegencies(data));
        setRegencies([]); setDistricts([]); setVillages([]);
    }
  }, [selectedProv.id]);

  useEffect(() => {
    if (selectedRegency.id) {
        fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/districts/${selectedRegency.id}.json`)
        .then(res => res.json()).then(data => setDistricts(data));
        setDistricts([]); setVillages([]);
    }
  }, [selectedRegency.id]);

  useEffect(() => {
    if (selectedDistrict.id) {
        fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/villages/${selectedDistrict.id}.json`)
        .then(res => res.json()).then(data => setVillages(data));
        setVillages([]);
    }
  }, [selectedDistrict.id]);

  const handleRegionChange = (type, e, listData) => {
    const id = e.target.value;
    const item = listData.find(i => i.id === id);
    const name = item ? item.name : '';
    if (type === 'prov') setSelectedProv({ id, name });
    if (type === 'regency') setSelectedRegency({ id, name });
    if (type === 'district') setSelectedDistrict({ id, name });
    if (type === 'village') setSelectedVillage({ id, name });
  };

  // 3. Handler Form
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const docRef = doc(db, "users", user.uid);
      
      let updates = {};

      if (userData.role === 'koperasi') {
        updates = {
            namaKoperasi: formData.namaKoperasi,
            kontak: formData.kontak,
        };

        if (isEditingAddress) {
            if (!selectedProv.id || !selectedRegency.id || !street) {
                alert("Mohon lengkapi data daerah dan jalan koperasi!");
                setLoading(false);
                return;
            }
            const fullAddress = `${street}, ${selectedVillage.name}, ${selectedDistrict.name}, ${selectedRegency.name}, ${selectedProv.name}`;
            updates.lokasi = fullAddress; 
        } 
      } else {
        updates = {
            username: formData.username,
            noTelepon: formData.noTelepon
        };
      }

      await updateDoc(docRef, updates);
      
      setUserData({ ...userData, ...updates });
      setIsEditing(false);
      setIsEditingAddress(false); 
      setStreet('');
      
      // --- TAMPILKAN MODAL SUKSES DI SINI ---
      setShowSuccessModal(true); 

    } catch (error) {
      console.error(error);
      alert("Gagal menyimpan perubahan.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData(userData);
    setIsEditing(false);
    setIsEditingAddress(false);
  };

  const profileStyles = `
    .profile-container { padding: 3rem 0; min-height: calc(100vh - 70px); background: var(--bg-body); }
    .profile-grid { display: grid; grid-template-columns: 300px 1fr; gap: 2rem; align-items: start; }
    
    .profile-sidebar { background: white; padding: 2rem; border-radius: 16px; box-shadow: var(--shadow-sm); text-align: center; border: 1px solid var(--border-color); }
    .avatar-circle { width: 100px; height: 100px; background: var(--secondary); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem auto; color: var(--primary); }
    .user-role-badge { display: inline-block; padding: 0.3rem 0.8rem; background: var(--primary); color: white; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; margin-bottom: 1rem; }
    .sidebar-info { text-align: left; margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid var(--border-color); }
    .sidebar-item { display: flex; align-items: center; gap: 10px; margin-bottom: 1rem; color: var(--text-muted); font-size: 0.9rem; }

    .profile-content { background: white; padding: 2.5rem; border-radius: 16px; box-shadow: var(--shadow-sm); border: 1px solid var(--border-color); }
    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; border-bottom: 1px solid var(--border-color); padding-bottom: 1rem; }
    
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
    .form-group { margin-bottom: 1.5rem; }
    .form-label { display: block; margin-bottom: 0.5rem; font-weight: 600; color: var(--text-main); font-size: 0.9rem; }
    
    .form-input { width: 100%; padding: 0.75rem 1rem; border: 1px solid var(--border-color); border-radius: 8px; font-family: inherit; font-size: 0.95rem; background: #fff; transition: all 0.2s; }
    .form-input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--secondary); }
    .form-input:disabled { background: #F3F4F6; color: #9CA3AF; cursor: not-allowed; border-color: #E5E7EB; }
    
    .full-width { grid-column: span 2; }
    .region-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }

    /* Buttons */
    .btn-edit { background: var(--secondary); color: var(--primary); border: none; }
    .btn-edit:hover { background: #dcedc8; }
    .btn-save { background: var(--primary); color: white; border: none; }
    .btn-cancel { background: white; border: 1px solid var(--border-color); color: var(--text-muted); }
    .btn-change-address {
        background: transparent; border: 1px dashed var(--primary); color: var(--primary);
        padding: 0.5rem 1rem; border-radius: 8px; font-size: 0.85rem; cursor: pointer; display: flex; align-items: center; gap: 5px;
    }
    .btn-change-address:hover { background: var(--secondary); }

    /* --- MODAL STYLES --- */
    .modal-overlay {
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.5); z-index: 9999;
        display: flex; align-items: center; justify-content: center;
    }
    .modal-box {
        background: white; padding: 2rem; border-radius: 20px;
        text-align: center; max-width: 400px; width: 90%;
        box-shadow: 0 20px 50px rgba(0,0,0,0.2);
    }
    .modal-icon-wrapper {
        width: 80px; height: 80px; background: var(--secondary); border-radius: 50%;
        display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem auto;
    }
    .modal-btn {
        background: var(--primary); color: white; border: none; padding: 0.8rem 2rem;
        border-radius: 12px; font-weight: 600; cursor: pointer; margin-top: 1.5rem; width: 100%;
    }
    .modal-btn:hover { background: var(--primary-hover); }

    @media (max-width: 900px) {
      .profile-grid { grid-template-columns: 1fr; gap: 1.5rem; }
      .form-grid { grid-template-columns: 1fr; }
      .full-width { grid-column: span 1; }
      .profile-content { padding: 1.5rem; }
      .region-grid { grid-template-columns: 1fr; }
    }
  `;

  if (loading) return <div style={{display:'flex',justifyContent:'center',padding:'5rem'}}>Loading...</div>;

  return (
    <>
      <style>{profileStyles}</style>
      <Navbar />
      
      {/* --- MODAL SUKSES (Custom) --- */}
      <AnimatePresence>
        {showSuccessModal && (
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="modal-overlay"
            >
                <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
                    transition={{ type: "spring", damping: 25, stiffness: 500 }}
                    className="modal-box"
                >
                    <div className="modal-icon-wrapper">
                        <CheckCircle size={40} color="var(--primary)" />
                    </div>
                    <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: '#111' }}>Berhasil!</h3>
                    <p style={{ color: 'var(--text-muted)' }}>Perubahan profil Anda telah berhasil disimpan.</p>
                    <button onClick={() => setShowSuccessModal(false)} className="modal-btn">Tutup</button>
                </motion.div>
            </motion.div>
        )}
      </AnimatePresence>

      <div className="profile-container">
        <div className="container">
          <div className="profile-grid">
            
            {/* SIDEBAR */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="profile-sidebar">
              <div className="avatar-circle"><User size={48} /></div>
              <div className="user-role-badge">{userData.role}</div>
              <h2 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>
                {userData.role === 'koperasi' ? userData.namaKoperasi : userData.username}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{userData.email}</p>
              <div className="sidebar-info">
                <div className="sidebar-item"><Shield size={18} /><span>Akun Terverifikasi</span></div>
                <div className="sidebar-item"><Calendar size={18} /><span>Anggota Aktif</span></div>
              </div>
            </motion.div>

            {/* FORM CONTENT */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="profile-content">
              
              <div className="section-header">
                <h3 style={{ fontSize: '1.5rem', fontWeight: '700' }}>Informasi Akun</h3>
                {!isEditing && (
                  <button onClick={() => { setIsEditing(true); setIsEditingAddress(false); }} className="btn btn-edit">
                    <Edit2 size={16} /> Edit Profil
                  </button>
                )}
              </div>

              <form onSubmit={handleSave}>
                <div className="form-grid">
                  
                  <div className="form-group">
                    <label className="form-label">{userData.role === 'koperasi' ? 'Nama Koperasi' : 'Nama Lengkap'}</label>
                    <input type="text" name={userData.role === 'koperasi' ? 'namaKoperasi' : 'username'}
                      className="form-input"
                      value={userData.role === 'koperasi' ? formData.namaKoperasi : formData.username}
                      onChange={handleChange} disabled={!isEditing} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Nomor Telepon / WA</label>
                    <div style={{ position: 'relative' }}>
                        <Phone size={18} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                        <input type="text" name={userData.role === 'koperasi' ? 'kontak' : 'noTelepon'}
                        className="form-input" style={{ paddingLeft: '35px' }}
                        value={userData.role === 'koperasi' ? formData.kontak : formData.noTelepon}
                        onChange={handleChange} disabled={!isEditing} />
                    </div>
                  </div>

                  <div className="form-group full-width">
                    <label className="form-label">Alamat Email (Permanen)</label>
                    <div style={{ position: 'relative' }}>
                        <Mail size={18} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                        <input type="email" className="form-input" style={{ paddingLeft: '35px' }} value={userData.email} disabled={true} />
                    </div>
                  </div>

                  {userData.role === 'koperasi' && (
                    <div className="form-group full-width">
                        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '0.5rem' }}>
                            <label className="form-label" style={{marginBottom:0}}>Alamat & Lokasi Koperasi</label>
                            {isEditing && !isEditingAddress && (
                                <button type="button" onClick={() => setIsEditingAddress(true)} className="btn-change-address">
                                    <Map size={14} /> Ubah Alamat
                                </button>
                            )}
                            {isEditing && isEditingAddress && (
                                <button type="button" onClick={() => setIsEditingAddress(false)} style={{color:'#E53935', background:'none', border:'none', cursor:'pointer', fontSize:'0.85rem'}}>
                                    Batal Ubah
                                </button>
                            )}
                        </div>
                        
                        {isEditing && isEditingAddress ? (
                            <div style={{ background: '#F8FAF9', padding: '1.5rem', borderRadius: '12px', border: '1px solid #E2E8F0', animation: 'fadeInUp 0.3s' }}>
                                <small style={{ display:'block', marginBottom:'1rem', color:'var(--primary)', fontWeight:'bold' }}>Silakan pilih lokasi baru:</small>
                                <div className="region-grid">
                                    <select className="form-input" onChange={(e) => handleRegionChange('prov', e, provinces)} required>
                                        <option value="">Pilih Provinsi</option>
                                        {provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                    </select>
                                    <select className="form-input" onChange={(e) => handleRegionChange('regency', e, regencies)} disabled={!selectedProv.id} required>
                                        <option value="">Pilih Kota/Kab</option>
                                        {regencies.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                    </select>
                                </div>
                                <div className="region-grid">
                                    <select className="form-input" onChange={(e) => handleRegionChange('district', e, districts)} disabled={!selectedRegency.id} required>
                                        <option value="">Pilih Kecamatan</option>
                                        {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                    </select>
                                    <select className="form-input" onChange={(e) => handleRegionChange('village', e, villages)} disabled={!selectedDistrict.id} required>
                                        <option value="">Pilih Kelurahan</option>
                                        {villages.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                                    </select>
                                </div>
                                <div style={{ marginTop: '1rem' }}>
                                    <label className="form-label" style={{fontSize:'0.85rem'}}>Nama Jalan & Nomor Bangunan</label>
                                    <div style={{ position: 'relative' }}>
                                        <MapPin size={18} style={{ position: 'absolute', left: '10px', top: '12px', color: '#9CA3AF' }} />
                                        <input type="text" className="form-input" style={{ paddingLeft: '35px' }} placeholder="Contoh: Jl. Mawar No. 12" value={street} onChange={(e) => setStreet(e.target.value)} required />
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div style={{ position: 'relative' }}>
                                <MapPin size={18} style={{ position: 'absolute', left: '10px', top: '15px', color: '#9CA3AF' }} />
                                <textarea className="form-input" rows="3" style={{ paddingLeft: '35px', resize: 'none', background: isEditing ? '#f9f9f9' : '#F3F4F6' }} value={userData.lokasi || '-'} disabled={true} />
                            </div>
                        )}
                    </div>
                  )}

                </div>

                {isEditing && (
                  <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                    <button type="button" onClick={handleCancel} className="btn btn-cancel"><X size={18} /> Batal</button>
                    <button type="submit" className="btn btn-save" disabled={loading}><Save size={18} /> {loading ? 'Menyimpan...' : 'Simpan Perubahan'}</button>
                  </div>
                )}
              </form>

            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
}