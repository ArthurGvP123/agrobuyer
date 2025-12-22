import { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import { ArrowRight, Truck, Users, Sprout, ShoppingCart, Package } from 'lucide-react'; 
import { auth, db } from '../firebase/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';

export default function Home() {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const navigate = useNavigate();

  // Cek Auth & Ambil Data Role
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const docRef = doc(db, "users", currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            setUserData(docSnap.data());
        }
      } else {
        setUserData(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // --- LOGIKA NAVIGASI TOMBOL ---

  // Tombol Utama (Warna Hijau)
  const handleMainAction = () => {
    if (!user) {
        // Jika belum login, arahkan ke Login agar bisa mulai belanja
        navigate('/login');
    } else {
        if (userData?.role === 'koperasi') {
            // Koperasi -> Dashboard untuk kelola stok
            navigate('/dashboard');
        } else {
            // Pembeli -> Pasar Produk untuk belanja
            navigate('/products');
        }
    }
  };

  // Tombol Sekunder (Outline)
  const handleSecondaryAction = () => {
    if (!user) {
        // Jika belum login -> Scroll ke bagian fitur/penjelasan
        const featuresSection = document.getElementById('features');
        if (featuresSection) {
            featuresSection.scrollIntoView({ behavior: 'smooth' });
        }
    } else {
        if (userData?.role === 'koperasi') {
            // Koperasi -> Lihat Pesanan (Dashboard)
            navigate('/dashboard'); 
        } else {
            // Pembeli -> Riwayat Belanja
            navigate('/orders');
        }
    }
  };

  // Render Konten Hero secara Dinamis
  const renderHeroContent = () => {
    if (!user || !userData) {
        // TAMPILAN BELUM LOGIN
        return {
            title: <>Hasil Panen Terbaik, <br/><span style={{ color: 'var(--primary)' }}>Langsung dari Koperasi.</span></>,
            desc: "AgroBuyer menghubungkan hasil tani berkualitas dari petani lokal yang dikelola oleh koperasi terpercaya, langsung ke tangan Anda.",
            btnMain: "Mulai Belanja",
            btnSec: "Pelajari Cara Kerja"
        };
    } else if (userData.role === 'koperasi') {
        // TAMPILAN KOPERASI
        return {
            title: <>Halo,<br/><span style={{ color: 'var(--primary)' }}>{userData.namaKoperasi}</span></>,
            desc: "Kelola stok hasil panen petani, pantau pesanan masuk, dan atur distribusi logistik dalam satu dashboard terintegrasi.",
            btnMain: "Kelola Stok",
            btnSec: "Lihat Pesanan"
        };
    } else {
        // TAMPILAN PEMBELI
        return {
            title: <>Selamat Datang, <br/><span style={{ color: 'var(--primary)' }}>{userData.username}</span></>,
            desc: "Temukan berbagai hasil tani segar dengan harga terbaik langsung dari koperasi tangan pertama di seluruh Indonesia.",
            btnMain: "Lihat Produk",
            btnSec: "Riwayat Belanja"
        };
    }
  };

  const content = renderHeroContent();

  const homeStyles = `
    .hero-section {
      display: flex; align-items: center; justify-content: space-between;
      gap: 3rem; min-height: calc(100vh - 65px); padding: 2rem 0; width: 100%;
    }
    .hero-content { flex: 1; max-width: 600px; }
    .hero-image-container { flex: 1; display: flex; justify-content: center; align-items: center; position: relative; }
    .image-placeholder {
      width: 100%; max-width: 550px; aspect-ratio: 4/3;
      background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%);
      border-radius: 24px; display: flex; align-items: center; justify-content: center;
      position: relative; box-shadow: 0 8px 24px rgba(0,0,0,0.08);
    }
    .hero-title { 
      font-size: 3.5rem; line-height: 1.15; font-weight: 800; 
      margin-top: 0; margin-bottom: 1.5rem; color: #111; letter-spacing: -0.02em;
    }
    .hero-desc { font-size: 1.15rem; color: var(--text-muted); line-height: 1.6; margin-bottom: 2rem; max-width: 90%; }
    .features-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem; }

    @media (max-width: 1024px) {
      .hero-title { font-size: 2.5rem; }
      .hero-section { gap: 2rem; padding: 2rem 0; }
    }

    @media (max-width: 900px) {
      .hero-section {
        flex-direction: column-reverse; 
        text-align: center; justify-content: center;
        min-height: auto; padding: 2rem 0 4rem 0; gap: 2.5rem;
      }
      .hero-content { width: 100%; display: flex; flex-direction: column; align-items: center; }
      .hero-image-container { width: 100%; margin-bottom: 0.5rem; }
      .image-placeholder { width: 100%; max-width: 100%; aspect-ratio: 16/9; }
      .hero-title { font-size: 2rem; margin-bottom: 1rem; }
      .hero-desc { font-size: 1rem; margin-bottom: 1.5rem; }
      .features-grid { grid-template-columns: 1fr; gap: 1.5rem; } 
    }
  `;

  return (
    <>
      <style>{homeStyles}</style>
      <Navbar />

      <section className="container">
        <div className="hero-section">
          <div className="hero-content">
            {/* TEXT DINAMIS */}
            <h1 className="hero-title fade-in-up delay-100">
              {content.title}
            </h1>
            <p className="hero-desc fade-in-up delay-200">
              {content.desc}
            </p>
            
            {/* BUTTONS DINAMIS */}
            <div className="fade-in-up delay-300 hero-actions" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'inherit' }}>
              <button onClick={handleMainAction} className="btn btn-primary">
                {userData?.role === 'koperasi' ? <Package size={18}/> : <ShoppingCart size={18}/>} 
                {content.btnMain}
              </button>
              <button onClick={handleSecondaryAction} className="btn btn-outline">
                {content.btnSec}
              </button>
            </div>
          </div>

          <div className="hero-image-container fade-in-up delay-200">
             <div className="image-placeholder">
                <div style={{ position: 'absolute', width: '50%', height: '50%', background: 'rgba(46, 125, 50, 0.05)', borderRadius: '50%', top: '-10%', right: '-10%' }}></div>
                <div style={{ 
                    background: 'white', padding: '1.2rem 1.5rem', borderRadius: '16px', 
                    boxShadow: '0 10px 30px rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', 
                    gap: '15px', zIndex: 2, maxWidth: '90%'
                }}>
                    <div style={{ background: 'var(--secondary)', padding: '12px', borderRadius: '12px', flexShrink: 0 }}>
                        <Sprout color="var(--primary)" size={28}/>
                    </div>
                    <div style={{ textAlign: 'left' }}>
                        <div style={{ fontSize: '0.85rem', color: '#888' }}>
                            {userData?.role === 'koperasi' ? 'Total Stok Anda' : 'Stok Tersedia'}
                        </div>
                        <div style={{ fontWeight: '800', fontSize: '1.25rem', color: 'var(--primary)' }}>
                            {userData?.role === 'koperasi' ? '12.5 Ton' : '2,450+ Kg'}
                        </div>
                    </div>
                </div>
             </div>
          </div>
        </div>
      </section>

      {/* ID ditambahkan di sini agar tombol 'Pelajari Cara Kerja' bisa scroll ke bawah */}
      <section id="features" style={{ background: 'white', padding: '5rem 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem', fontWeight: '700' }}>Mengapa AgroBuyer?</h2>
            <p style={{ color: 'var(--text-muted)' }}>Ekosistem modern untuk pertanian masa depan</p>
          </div>
          <div className="features-grid">
            <FeatureCard icon={<Users size={32} color="var(--primary)" />} title="Peran Koperasi" desc="Koperasi bertindak sebagai quality control dan aggregator, memastikan barang standar terbaik."/>
            <FeatureCard icon={<Sprout size={32} color="var(--primary)" />} title="Segar dari Petani" desc="Hasil panen tidak mengendap lama di gudang. Panen hari ini, dikirim hari ini."/>
            <FeatureCard icon={<Truck size={32} color="var(--primary)" />} title="Distribusi Efisien" desc="Memotong rantai tengkulak yang panjang. Harga lebih baik untuk petani, lebih murah untuk pembeli."/>
          </div>
        </div>
      </section>

      <footer style={{ background: '#f8f9fa', padding: '2rem 0', borderTop: '1px solid #eee', textAlign: 'center', marginTop: 'auto' }}>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>&copy; {new Date().getFullYear()} AgroBuyer Indonesia. All rights reserved.</p>
      </footer>
    </>
  );
}

function FeatureCard({ icon, title, desc }) {
  return (
    <div style={{ 
      padding: '2rem', background: 'var(--bg-body)', borderRadius: '16px', 
      cursor: 'default', border: '1px solid transparent'
    }}>
      <div style={{ 
        width: 60, height: 60, background: 'white', borderRadius: '12px', 
        display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem', boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
      }}>
        {icon}
      </div>
      <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem', fontWeight: '700' }}>{title}</h3>
      <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>{desc}</p>
    </div>
  );
}