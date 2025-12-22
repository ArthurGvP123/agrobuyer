import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { db, auth } from '../firebase/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore'; 
import { onAuthStateChanged } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, Clock, Package, CheckCircle, Truck, XCircle, ChevronRight, Store, MessageCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function OrderHistory() {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active'); 
  const navigate = useNavigate();

  const activeStatuses = ['Menunggu Konfirmasi', 'Diproses', 'Dikirim'];
  const completedStatuses = ['Selesai', 'Dibatalkan'];

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        navigate('/login');
      } else {
        setUser(currentUser);
        
        const q = query(
            collection(db, "orders"), 
            where("buyerId", "==", currentUser.uid)
        );

        const unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
            const ordersData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            
            ordersData.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setOrders(ordersData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching orders:", error);
            setLoading(false);
        });

        return () => unsubscribeSnapshot();
      }
    });

    return () => unsubscribeAuth();
  }, [navigate]);

  const filteredOrders = orders.filter(order => {
    if (activeTab === 'active') return activeStatuses.includes(order.status);
    return completedStatuses.includes(order.status);
  });

  const getStatusColor = (status) => {
    switch(status) {
        case 'Menunggu Konfirmasi': return { bg: '#FFF3E0', text: '#EF6C00', icon: <Clock size={14}/> };
        case 'Diproses': return { bg: '#E3F2FD', text: '#1976D2', icon: <Package size={14}/> };
        case 'Dikirim': return { bg: '#E8F5E9', text: '#2E7D32', icon: <Truck size={14}/> };
        case 'Selesai': return { bg: '#E8F5E9', text: '#2E7D32', icon: <CheckCircle size={14}/> };
        case 'Dibatalkan': return { bg: '#FFEBEE', text: '#C62828', icon: <XCircle size={14}/> };
        default: return { bg: '#f5f5f5', text: '#666' };
    }
  };

  const pageStyles = `
    .history-page { padding: 2rem 0 4rem 0; min-height: 100vh; background: var(--bg-body); }
    .page-title { font-size: 1.8rem; fontWeight: 800; margin-bottom: 2rem; color: #111; }
    .tabs-container { display: flex; gap: 1rem; margin-bottom: 2rem; border-bottom: 1px solid #eee; }
    .tab-btn { padding: 0.8rem 1.5rem; background: none; border: none; font-size: 1rem; font-weight: 600; color: #888; cursor: pointer; position: relative; transition: all 0.2s; }
    .tab-btn:hover { color: var(--primary); }
    .tab-btn.active { color: var(--primary); }
    .tab-btn.active::after { content: ''; position: absolute; bottom: -1px; left: 0; width: 100%; height: 3px; background: var(--primary); border-radius: 3px 3px 0 0; }
    .order-card { background: white; border-radius: 16px; border: 1px solid var(--border-color); padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: var(--shadow-sm); transition: transform 0.2s; }
    .order-card:hover { transform: translateY(-3px); box-shadow: 0 8px 20px rgba(0,0,0,0.05); }
    .card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; border-bottom: 1px dashed #eee; padding-bottom: 1rem; }
    .shop-info { display: flex; align-items: center; gap: 8px; font-weight: 700; color: #333; font-size: 1rem; }
    .order-date { font-size: 0.85rem; color: #888; margin-top: 4px; }
    .btn-chat-link { background: none; border: none; color: var(--primary); padding: 0; margin-top: 6px; font-size: 0.85rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 4px; }
    .status-badge { display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
    .card-body { display: flex; gap: 1rem; flex-direction: column; }
    .item-row { display: flex; justify-content: space-between; align-items: center; }
    .item-main { display: flex; gap: 1rem; align-items: center; }
    .item-img { width: 60px; height: 60px; border-radius: 8px; object-fit: cover; background: #f0f0f0; }
    .item-details h4 { margin: 0 0 4px 0; font-size: 0.95rem; font-weight: 600; color: #333; }
    .item-meta { font-size: 0.85rem; color: #666; }
    .card-footer { margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; }
    .total-label { font-size: 0.9rem; color: #666; }
    .total-value { font-size: 1.2rem; font-weight: 800; color: var(--primary); }
    .empty-state { text-align: center; padding: 4rem 1rem; color: #888; }
    @media (max-width: 600px) { .card-header { flex-direction: column; gap: 10px; } .status-badge { align-self: flex-start; } }
  `;

  return (
    <>
      <style>{pageStyles}</style>
      <Navbar />
      
      <div className="history-page">
        <div className="container">
            <h1 className="page-title">Riwayat Pemesanan</h1>

            <div className="tabs-container">
                <button className={`tab-btn ${activeTab === 'active' ? 'active' : ''}`} onClick={() => setActiveTab('active')}>Sedang Berjalan</button>
                <button className={`tab-btn ${activeTab === 'completed' ? 'active' : ''}`} onClick={() => setActiveTab('completed')}>Selesai / Dibatalkan</button>
            </div>

            {loading ? <div style={{textAlign:'center', padding:'3rem'}}>Memuat riwayat...</div> : (
                <div className="orders-list">
                    <AnimatePresence mode='wait'>
                        {filteredOrders.length > 0 ? filteredOrders.map((order) => {
                            const statusStyle = getStatusColor(order.status);
                            return (
                                <motion.div key={order.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="order-card">
                                    <div className="card-header">
                                        <div>
                                            <div className="shop-info">
                                                <Store size={18} color="var(--primary)"/> {order.sellerName || 'Koperasi'}
                                            </div>
                                            <div className="order-date">
                                                Dipesan pada {new Date(order.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                            </div>
                                            
                                            {/* TOMBOL CHAT KOPERASI */}
                                            <button 
                                                onClick={() => navigate('/chat', { 
                                                    state: { targetUserId: order.sellerId, targetName: order.sellerName || "Koperasi" } 
                                                })}
                                                className="btn-chat-link"
                                            >
                                                <MessageCircle size={14}/> Chat Koperasi
                                            </button>
                                        </div>
                                        <div className="status-badge" style={{ background: statusStyle.bg, color: statusStyle.text }}>
                                            {statusStyle.icon} {order.status}
                                        </div>
                                    </div>

                                    <div className="card-body">
                                        {order.items.map((item, idx) => (
                                            <div key={idx} className="item-row">
                                                <div className="item-main">
                                                    <img src={item.image || 'https://placehold.co/100'} alt={item.name} className="item-img"/>
                                                    <div className="item-details">
                                                        <h4>{item.name}</h4>
                                                        <div className="item-meta">{item.qty} {item.unit} x Rp {parseInt(item.price).toLocaleString('id-ID')}</div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="card-footer">
                                        <div>
                                            <div className="total-label">Total Belanja</div>
                                            <div className="total-value">Rp {parseInt(order.totalAmount).toLocaleString('id-ID')}</div>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        }) : (
                            <motion.div initial={{opacity:0}} animate={{opacity:1}} className="empty-state">
                                <ShoppingBag size={64} style={{marginBottom:'1rem', opacity:0.2}}/>
                                <h3>Belum ada pesanan {activeTab === 'active' ? 'berjalan' : 'selesai'}.</h3>
                                <p>Yuk belanja hasil tani segar sekarang!</p>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}
        </div>
      </div>
    </>
  );
}