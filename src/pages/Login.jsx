import { useState } from 'react';
import { auth, db, googleProvider } from '../firebase/firebase';
import { signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, ArrowRight, Sprout } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const loginStyles = `
    .auth-container { display: flex; height: 100vh; width: 100%; background: white; overflow: hidden; }
    
    .auth-left {
      flex: 1; display: flex; flex-direction: column; 
      overflow-y: auto; height: 100%; position: relative;
    }
    
    .auth-left-content { width: 100%; max-width: 480px; margin: auto; padding: 3rem 2rem; }

    .auth-header { margin-bottom: 2rem; }
    .auth-title { font-size: 1.8rem; font-weight: 800; color: #111; margin: 0 0 0.5rem 0; letter-spacing: -0.02em; }
    
    .auth-right {
      flex: 1.2; background: linear-gradient(135deg, #1B5E20 0%, #2E7D32 100%);
      position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center;
    }
    .auth-right-content { position: relative; z-index: 2; color: white; padding: 4rem; max-width: 500px; }
    
    .glass-card {
      background: rgba(255, 255, 255, 0.1); backdrop-filter: blur(10px);
      padding: 2rem; border-radius: 20px; border: 1px solid rgba(255, 255, 255, 0.2);
    }
    
    .input-group { position: relative; margin-bottom: 1.25rem; width: 100%; }
    .input-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--text-muted); pointer-events: none; }
    .form-input {
      width: 100%; padding: 0.85rem 1rem 0.85rem 3rem; 
      border: 1px solid var(--border-color); border-radius: 12px;
      font-size: 1rem; background: #F9FAFB; box-sizing: border-box; font-family: inherit; transition: all 0.2s ease;
    }
    .form-input:focus { outline: none; border-color: var(--primary); background: white; box-shadow: 0 0 0 4px var(--secondary); }
    
    .divider-container { display: flex; align-items: center; margin: 1.5rem 0; color: #9CA3AF; }
    .divider-line { flex: 1; height: 1px; background: #E5E7EB; }
    .divider-text { padding: 0 10px; font-size: 0.85rem; }

    .auth-footer { text-align: center; margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #f0f0f0; color: var(--text-muted); font-size: 0.95rem; }
    .link-action { color: var(--primary); font-weight: 700; cursor: pointer; text-decoration: none; margin-left: 5px; transition: color 0.2s; }
    .link-action:hover { color: var(--primary-hover); text-decoration: underline; }

    /* MOBILE ADJUSTMENT */
    @media (max-width: 900px) {
      .auth-container { flex-direction: column; height: auto; min-height: 100vh; overflow: visible; }
      .auth-right { display: none; } 
      .auth-left { height: auto; overflow: visible; width: 100%; }
      /* Kurangi padding di mobile agar konten muat */
      .auth-left-content { padding: 2rem 1.5rem; margin: 0 auto; max-width: 100%; }
      .auth-title { font-size: 1.5rem; }
    }
  `;

  const handleLogin = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await signInWithEmailAndPassword(auth, email.trim(), password); navigate('/'); } 
    catch (err) { setError(err.message); } finally { setLoading(false); }
  };

  const handleGoogleLogin = async () => {
    setError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const docRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) { navigate('/'); } 
      else { navigate('/register', { state: { googleUser: { email: user.email, uid: user.uid } } }); }
    } catch (err) { setError(`Gagal login Google: ${err.message}`); }
  };

  return (
    <div className="auth-container">
      <style>{loginStyles}</style>
      <div className="auth-left">
        <div className="auth-left-content">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="auth-header">
                <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.5rem' }}>
                <div style={{ background: 'var(--primary)', borderRadius:'8px', padding:'6px' }}><Sprout color="white" size={20}/></div>
                <span style={{ fontWeight:'bold', color:'var(--primary)', fontSize:'1.2rem' }}>AgroBuyer</span>
                </Link>
                <h1 className="auth-title">Selamat Datang</h1>
                <p className="text-muted" style={{fontSize: '0.95rem'}}>Masuk untuk mulai bertransaksi hasil tani.</p>
            </div>

            {error && (
                <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                style={{ background: '#FEF2F2', color: '#991B1B', padding: '12px', borderRadius: '8px', marginBottom: '1.5rem', fontSize:'0.9rem', border:'1px solid #FCA5A5' }}>
                {error}
                </motion.div>
            )}

            <form onSubmit={handleLogin}>
                <div className="input-group">
                <Mail className="input-icon" size={20} />
                <input type="email" className="form-input" placeholder="Masukkan email anda" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="input-group">
                <Lock className="input-icon" size={20} />
                <input type="password" className="form-input" placeholder="Masukkan password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <div style={{ marginBottom:'1.5rem' }}>
                <label style={{ display:'flex', alignItems:'center', gap:'8px', fontSize:'0.9rem', color:'var(--text-muted)', cursor:'pointer' }}>
                    <input type="checkbox" style={{ accentColor: 'var(--primary)' }} /> Ingat saya
                </label>
                </div>
                <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                type="submit" className="btn btn-primary w-full mb-4" disabled={loading}>
                {loading ? 'Memproses...' : 'Masuk ke Akun'} <ArrowRight size={18}/>
                </motion.button>
            </form>

            <div className="divider-container">
                <div className="divider-line"></div>
                <span className="divider-text">atau masuk dengan</span>
                <div className="divider-line"></div>
            </div>

            <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                onClick={handleGoogleLogin} className="btn btn-google">
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" width="20" alt="Google" style={{ marginRight:'8px' }}/>
                Google Account
            </motion.button>

            <div className="auth-footer">
                Belum memiliki akun? <span onClick={() => navigate('/register')} className="link-action">Daftar Sekarang</span>
            </div>
            </motion.div>
        </div>
      </div>
      <div className="auth-right">
         <div style={{ position:'absolute', top:'-10%', right:'-10%', width:'400px', height:'400px', background:'rgba(255,255,255,0.1)', borderRadius:'50%' }}></div>
         <motion.div initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} className="auth-right-content">
            <div className="glass-card">
              <h2 style={{ fontSize:'2rem', marginBottom:'1rem' }}>Revolusi Distribusi Hasil Tani.</h2>
              <p>Bergabunglah dengan ribuan petani dan koperasi.</p>
            </div>
         </motion.div>
      </div>
    </div>
  );
}