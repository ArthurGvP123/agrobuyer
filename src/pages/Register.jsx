import { useState, useEffect } from 'react';
import { auth, db } from '../firebase/firebase';
import { createUserWithEmailAndPassword, updatePassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Phone, MapPin, Sprout, ArrowRight } from 'lucide-react';

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const googleUserFromLogin = location.state?.googleUser || null;

  const [role, setRole] = useState('pembeli');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({ email: '', password: '', nama: '', kontak: '', jalan: '' });
  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [selectedProv, setSelectedProv] = useState({ id: '', name: '' });
  const [selectedRegency, setSelectedRegency] = useState({ id: '', name: '' });
  const [selectedDistrict, setSelectedDistrict] = useState({ id: '', name: '' });
  const [selectedVillage, setSelectedVillage] = useState({ id: '', name: '' });

  const registerStyles = `
    .auth-container { display: flex; height: 100vh; width: 100%; background: white; overflow: hidden; }
    .auth-left { flex: 1; display: flex; flex-direction: column; overflow-y: auto; height: 100%; position: relative; }
    .auth-left-content { width: 100%; max-width: 480px; margin: auto; padding: 3rem 2rem; }
    .auth-header { margin-bottom: 2rem; }
    .auth-title { font-size: 1.8rem; font-weight: 800; color: #111; margin: 0 0 0.5rem 0; letter-spacing: -0.02em; }
    .auth-right { flex: 1.2; background: linear-gradient(135deg, #1B5E20 0%, #2E7D32 100%); position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center; }
    .auth-right-content { position: relative; z-index: 2; color: white; padding: 4rem; max-width: 500px; }
    .glass-card { background: rgba(255, 255, 255, 0.1); backdrop-filter: blur(10px); padding: 2rem; border-radius: 20px; border: 1px solid rgba(255, 255, 255, 0.2); }
    .input-group { position: relative; margin-bottom: 1.25rem; width: 100%; }
    .input-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--text-muted); pointer-events: none; }
    .form-input { width: 100%; padding: 0.85rem 1rem 0.85rem 3rem; border: 1px solid var(--border-color); border-radius: 12px; font-size: 1rem; background: #F9FAFB; box-sizing: border-box; font-family: inherit; transition: all 0.2s ease; }
    .form-input:focus { outline: none; border-color: var(--primary); background: white; box-shadow: 0 0 0 4px var(--secondary); }
    .form-input:disabled { background-color: #E5E7EB; cursor: not-allowed; }
    .role-tabs { display: flex; background: #F3F4F6; padding: 5px; border-radius: 14px; margin-bottom: 1.5rem; }
    .tab-btn { flex: 1; padding: 0.75rem; border-radius: 10px; border: none; background: transparent; color: var(--text-muted); font-weight: 600; cursor: pointer; transition: all 0.2s; }
    .tab-btn.active { background: white; color: var(--primary); box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
    .auth-footer { text-align: center; margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #f0f0f0; color: var(--text-muted); font-size: 0.95rem; }
    .link-action { color: var(--primary); font-weight: 700; cursor: pointer; text-decoration: none; margin-left: 5px; transition: color 0.2s; }
    .link-action:hover { color: var(--primary-hover); text-decoration: underline; }
    
    /* Layout Grid Alamat Koperasi */
    .region-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; marginBottom: 10px; }

    @media (max-width: 900px) {
      .auth-container { flex-direction: column; height: auto; min-height: 100vh; overflow: visible; }
      .auth-right { display: none; }
      .auth-left { height: auto; overflow: visible; width: 100%; }
      .auth-left-content { padding: 2rem 1.5rem; margin: 0 auto; max-width: 100%; }
      .auth-title { font-size: 1.5rem; }
      /* Di HP, dropdown wilayah jadi 1 kolom biar tidak sempit */
      .region-grid { grid-template-columns: 1fr; gap: 10px; margin-bottom: 10px; }
    }
  `;

  // API LOGIC
  useEffect(() => {
    fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json`)
      .then(response => response.json()).then(data => setProvinces(data));
    if (googleUserFromLogin) setFormData(prev => ({ ...prev, email: googleUserFromLogin.email }));
  }, [googleUserFromLogin]);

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
    if (type === 'prov') setSelectedProv({ id, name: item?.name });
    if (type === 'regency') setSelectedRegency({ id, name: item?.name });
    if (type === 'district') setSelectedDistrict({ id, name: item?.name });
    if (type === 'village') setSelectedVillage({ id, name: item?.name });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    if (formData.password.length < 6) { setError("Password minimal 6 karakter."); setLoading(false); return; }
    if (role === 'koperasi' && (!selectedProv.id || !formData.jalan)) { setError("Mohon lengkapi alamat koperasi."); setLoading(false); return; }

    try {
      let userToSave = null;
      let regMethod = '';
      if (googleUserFromLogin) {
        userToSave = auth.currentUser;
        if (!userToSave) throw new Error("Sesi Google hilang.");
        await updatePassword(userToSave, formData.password);
        regMethod = 'google_hybrid';
      } else {
        const res = await createUserWithEmailAndPassword(auth, formData.email.trim(), formData.password);
        userToSave = res.user;
        regMethod = 'email_manual';
      }
      let finalLocation = role === 'koperasi' 
        ? `${formData.jalan}, ${selectedVillage.name}, ${selectedDistrict.name}, ${selectedRegency.name}, ${selectedProv.name}` : '-';
      const userPayload = role === 'koperasi' 
        ? { namaKoperasi: formData.nama, lokasi: finalLocation, kontak: formData.kontak }
        : { username: formData.nama, noTelepon: formData.kontak };

      await setDoc(doc(db, "users", userToSave.uid), {
        uid: userToSave.uid, email: userToSave.email, role: role, registerMethod: regMethod, createdAt: new Date(), ...userPayload
      });
      navigate('/'); 
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };

  return (
    <div className="auth-container">
      <style>{registerStyles}</style>
      <div className="auth-left">
        <div className="auth-left-content">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="auth-header">
                <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem' }}>
                <div style={{ background: 'var(--primary)', borderRadius:'8px', padding:'6px' }}><Sprout color="white" size={20}/></div>
                <span style={{ fontWeight:'bold', color:'var(--primary)', fontSize:'1.2rem' }}>AgroBuyer</span>
                </Link>
                <h1 className="auth-title">Buat Akun Baru</h1>
                <p className="text-muted" style={{fontSize:'0.9rem'}}>{googleUserFromLogin ? `Lengkapi data` : "Mulai perjalanan jual beli."}</p>
            </div>

            {error && <div style={{background:'#FEF2F2',color:'#991B1B',padding:'12px',borderRadius:'8px',marginBottom:'1.5rem',border:'1px solid #FCA5A5'}}>{error}</div>}

            <div className="role-tabs">
                <button type="button" onClick={() => setRole('pembeli')} className={`tab-btn ${role === 'pembeli' ? 'active' : ''}`}>Pembeli</button>
                <button type="button" onClick={() => setRole('koperasi')} className={`tab-btn ${role === 'koperasi' ? 'active' : ''}`}>Koperasi</button>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="input-group"><User size={20} className="input-icon"/><input className="form-input" name="nama" placeholder={role==='koperasi'?"Nama Koperasi":"Nama Lengkap"} onChange={handleChange} required/></div>
                <div className="input-group"><Phone size={20} className="input-icon"/><input className="form-input" name="kontak" placeholder="No HP/WA" onChange={handleChange} required/></div>

                {role === 'koperasi' && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                    style={{ background: '#F9FAFB', padding: '1rem', borderRadius: '12px', marginBottom: '1.25rem', border: '1px solid #eee' }}>
                    <h4 style={{ margin: '0 0 0.8rem 0', color: 'var(--primary)', fontSize: '0.95rem' }}>Lokasi Koperasi</h4>
                    <div className="region-grid">
                        <select className="form-input" style={{paddingLeft:'1rem'}} onChange={(e) => handleRegionChange('prov', e, provinces)} required>
                            <option value="">Provinsi</option>
                            {provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                        <select className="form-input" style={{paddingLeft:'1rem'}} onChange={(e) => handleRegionChange('regency', e, regencies)} disabled={!selectedProv.id} required>
                            <option value="">Kota/Kab</option>
                            {regencies.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                        </select>
                    </div>
                    <div className="region-grid">
                        <select className="form-input" style={{paddingLeft:'1rem'}} onChange={(e) => handleRegionChange('district', e, districts)} disabled={!selectedRegency.id} required>
                            <option value="">Kecamatan</option>
                            {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                        <select className="form-input" style={{paddingLeft:'1rem'}} onChange={(e) => handleRegionChange('village', e, villages)} disabled={!selectedDistrict.id} required>
                            <option value="">Kelurahan</option>
                            {villages.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                        </select>
                    </div>
                    <div className="input-group" style={{ marginBottom: 0 }}>
                        <MapPin size={20} className="input-icon"/><input className="form-input" name="jalan" placeholder="Jalan & Nomor" onChange={handleChange} required/>
                    </div>
                </motion.div>
                )}

                <div className="input-group"><Mail size={20} className="input-icon"/><input className="form-input" name="email" value={formData.email} placeholder="Email" onChange={handleChange} disabled={!!googleUserFromLogin}/></div>
                <div className="input-group"><Lock size={20} className="input-icon"/><input className="form-input" type="password" name="password" placeholder="Password" onChange={handleChange}/></div>

                <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                type="submit" className="btn btn-primary w-full" disabled={loading}>
                {loading ? 'Menyimpan...' : 'Daftar Sekarang'} <ArrowRight size={18}/>
                </motion.button>
            </form>

            {!googleUserFromLogin && (
                <div className="auth-footer">
                    Sudah punya akun? <span onClick={() => navigate('/login')} className="link-action">Masuk disini</span>
                </div>
            )}
            </motion.div>
        </div>
      </div>
      <div className="auth-right">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="auth-right-content">
           <div className="glass-card">
              <h2 style={{ fontSize:'2rem', marginBottom:'1rem' }}>Mulai Langkah Anda.</h2>
              <p>Sistem koperasi memungkinkan kita memotong rantai pasok yang tidak efisien.</p>
           </div>
        </motion.div>
      </div>
    </div>
  );
}