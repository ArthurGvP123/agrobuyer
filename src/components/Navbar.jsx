import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase/firebase';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, collection, query, where, onSnapshot } from 'firebase/firestore'; 
import { User, LogOut, ChevronDown, Menu, X, ShoppingBag, LayoutDashboard, Home as HomeIcon, Store, ClipboardList, MessageCircle } from 'lucide-react';

export default function Navbar() {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0); 
  
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const docRef = doc(db, "users", currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) setUserData(docSnap.data());

        // LISTENER NOTIFIKASI REAL-TIME
        const q = query(
            collection(db, "chats"), 
            where("participants", "array-contains", currentUser.uid)
        );

        const unsubscribeChats = onSnapshot(q, (snapshot) => {
            let count = 0;
            snapshot.docs.forEach(doc => {
                const data = doc.data();
                if (data.lastMessage?.senderId !== currentUser.uid && !data.lastMessage?.isRead) {
                    count++;
                }
            });
            setUnreadCount(count);
        });

        return () => unsubscribeChats(); 
      } else {
        setUserData(null);
        setUnreadCount(0);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    setIsDropdownOpen(false);
    setIsMobileOpen(false);
    navigate('/login');
  };

  const handleProtectedNav = (path) => {
    if (!user) {
      navigate('/login');
    } else {
      navigate(path);
    }
    setIsMobileOpen(false);
    setIsDropdownOpen(false);
  };

  const navStyles = `
    .navbar {
      background: rgba(255, 255, 255, 0.98); backdrop-filter: blur(10px);
      position: sticky; top: 0; z-index: 100; border-bottom: 1px solid var(--border-color);
      height: 65px; display: flex; align-items: center; width: 100%;
    }
    .nav-content { display: flex; justify-content: space-between; align-items: center; width: 100%; }
    .nav-links { display: flex; gap: 1.5rem; align-items: center; }
    
    .icon-btn-wrapper { position: relative; cursor: pointer; color: var(--text-main); display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%; transition: background 0.2s; }
    .icon-btn-wrapper:hover { background: #f5f5f5; }
    
    .notif-badge {
        position: absolute; top: 5px; right: 5px;
        background: #E53935; color: white; font-size: 0.65rem; font-weight: bold;
        width: 16px; height: 16px; border-radius: 50%; border: 2px solid white;
        display: flex; align-items: center; justify-content: center;
    }

    .dropdown-menu {
      position: absolute; top: 130%; right: 0; background: white; border-radius: 12px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.08); padding: 0.5rem; min-width: 220px; border: 1px solid var(--border-color);
      z-index: 101; animation: slideDown 0.2s ease-out;
    }
    .dropdown-item {
      display: flex; align-items: center; gap: 10px; padding: 10px 15px; color: var(--text-main);
      text-decoration: none; border-radius: 8px; cursor: pointer; font-size: 0.9rem; transition: background 0.2s;
    }
    .dropdown-item:hover { background-color: var(--secondary); }

    .mobile-menu-btn { display: none; background: none; border: none; cursor: pointer; color: var(--text-main); padding: 5px; }
    .mobile-dropdown {
      position: absolute; top: 64px; left: 0; right: 0; 
      background: white; border-bottom: 1px solid var(--border-color);
      padding: 1rem; display: flex; flex-direction: column; gap: 0.5rem;
      box-shadow: 0 10px 20px rgba(0,0,0,0.05); animation: slideDown 0.3s ease-out;
    }
    .mobile-link {
        padding: 0.8rem; border-radius: 8px; text-decoration: none; color: var(--text-main); font-weight: 500;
        display: flex; align-items: center; gap: 10px; font-size: 0.95rem; cursor: pointer;
    }
    .mobile-link:hover { background-color: var(--secondary); color: var(--primary); }

    @media (max-width: 768px) {
      .nav-links { display: none; }
      .mobile-menu-btn { display: block; }
    }
  `;

  return (
    <nav className="navbar">
      <style>{navStyles}</style>
      <div className="container nav-content">
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: 32, height: 32, background: 'var(--primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShoppingBag color="white" size={18} />
          </div>
          <h2 style={{ margin: 0, color: 'var(--primary)', fontSize: '1.25rem' }}>AgroBuyer</h2>
        </Link>

        {/* --- DESKTOP MENU --- */}
        <div className="nav-links">
          
          {/* TOMBOL CHAT BARU */}
          {user && (
             <div className="icon-btn-wrapper" onClick={() => handleProtectedNav('/chat')} title="Pesan">
                <MessageCircle size={22} />
                {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
             </div>
          )}

          {user ? (
            <div style={{ position: 'relative' }}>
              <button onClick={() => setIsDropdownOpen(!isDropdownOpen)} className="btn" style={{ background: 'white', border: '1px solid #eee', padding: '0.4rem 0.8rem' }}>
                <div style={{ width: 28, height: 28, background: 'var(--secondary)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <User size={16} color="var(--primary)" />
                </div>
                <span style={{ fontSize: '0.85rem' }}>{userData?.role === 'koperasi' ? userData?.namaKoperasi : userData?.username}</span>
                <ChevronDown size={14} color="#aaa" />
              </button>

              {isDropdownOpen && (
                <div className="dropdown-menu">
                  <div style={{ padding: '10px 15px', borderBottom: '1px solid #f0f0f0', marginBottom: '5px' }}>
                    <small style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Masuk sebagai</small><br/>
                    <strong>{userData?.role?.toUpperCase()}</strong>
                  </div>
                  
                  <div className="dropdown-item" onClick={() => handleProtectedNav('/')}><HomeIcon size={16} /> Beranda</div>
                  <div className="dropdown-item" onClick={() => handleProtectedNav('/products')}><Store size={16} /> Pasar Produk</div>

                  {userData?.role === 'koperasi' ? (
                    <div className="dropdown-item" onClick={() => handleProtectedNav('/dashboard')}>
                        <LayoutDashboard size={16} /> Dashboard
                    </div>
                  ) : (
                    <div className="dropdown-item" onClick={() => handleProtectedNav('/orders')}>
                        <ClipboardList size={16} /> Riwayat Pesanan
                    </div>
                  )}

                  <div className="dropdown-item" onClick={() => handleProtectedNav('/profile')}><User size={16} /> Profil Saya</div>
                  
                  <div style={{ borderTop: '1px solid #f0f0f0', margin: '5px 0' }}></div>
                  <div onClick={handleLogout} className="dropdown-item" style={{ color: '#E53935' }}><LogOut size={16} /> Keluar</div>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary">Masuk</Link>
          )}
        </div>

        {/* --- MOBILE BUTTON --- */}
        <button className="mobile-menu-btn" onClick={() => setIsMobileOpen(!isMobileOpen)}>
          {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* --- MOBILE DROPDOWN --- */}
        {isMobileOpen && (
          <div className="mobile-dropdown">
            {user ? (
                <>
                    <div style={{ padding: '0.5rem', fontWeight: 'bold', color: 'var(--primary)', borderBottom: '1px solid #eee', fontSize: '0.9rem' }}>
                        Halo, {userData?.role === 'koperasi' ? userData?.namaKoperasi : userData?.username}
                    </div>
                    <div className="mobile-link" onClick={() => handleProtectedNav('/')}><HomeIcon size={18}/> Beranda</div>
                    <div className="mobile-link" onClick={() => handleProtectedNav('/products')}><Store size={18}/> Pasar Produk</div>
                    
                    {/* CHAT DI MOBILE */}
                    <div className="mobile-link" onClick={() => handleProtectedNav('/chat')}>
                        <MessageCircle size={18}/> Pesan {unreadCount > 0 && <span style={{background:'#E53935', color:'white', fontSize:'0.7rem', padding:'2px 6px', borderRadius:'10px', marginLeft:'5px'}}>{unreadCount}</span>}
                    </div>

                    {userData?.role === 'koperasi' ? (
                        <div className="mobile-link" onClick={() => handleProtectedNav('/dashboard')}><LayoutDashboard size={18}/> Dashboard</div>
                    ) : (
                        <div className="mobile-link" onClick={() => handleProtectedNav('/orders')}><ClipboardList size={18}/> Riwayat Pesanan</div>
                    )}

                    <div className="mobile-link" onClick={() => handleProtectedNav('/profile')}><User size={18}/> Profil Saya</div>
                    <div onClick={handleLogout} className="mobile-link" style={{ color: '#E53935' }}><LogOut size={18}/> Keluar</div>
                </>
            ) : (
                <Link to="/login" className="btn btn-primary" onClick={() => setIsMobileOpen(false)} style={{ width: '100%', justifyContent: 'center' }}>
                    Masuk Akun
                </Link>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}