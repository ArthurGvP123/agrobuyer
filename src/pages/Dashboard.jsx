import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { Plus, Edit3, Trash2, Package, DollarSign, MapPin, CheckCircle, AlertTriangle, X, ShoppingBag, Clock, User, Phone, ChevronDown, Truck, Check, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, collection, query, where, getDocs, deleteDoc, updateDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'framer-motion';

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('products');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const navigate = useNavigate();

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
                if (data.role !== 'koperasi') {
                    alert("Halaman ini khusus untuk Koperasi!");
                    navigate('/');
                    return;
                }
                setUserData(data);
                await fetchMyProducts(currentUser.uid);
                await fetchMyOrders(currentUser.uid);
            }
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setLoading(false);
        }
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  const fetchMyProducts = async (uid) => {
    const q = query(collection(db, "products"), where("sellerId", "==", uid));
    const querySnapshot = await getDocs(q);
    setProducts(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  };

  const fetchMyOrders = async (uid) => {
    try {
        const q = query(collection(db, "orders"), where("sellerId", "==", uid));
        const querySnapshot = await getDocs(q);
        const ordersList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        ordersList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setOrders(ordersList);
    } catch (error) {
        console.error("Error fetching orders:", error);
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
        const orderRef = doc(db, "orders", orderId);
        await updateDoc(orderRef, { status: newStatus });
        setOrders(prevOrders => 
            prevOrders.map(order => 
                order.id === orderId ? { ...order, status: newStatus } : order
            )
        );
    } catch (error) {
        console.error("Gagal update status:", error);
    }
  };

  const initiateDelete = (id, e) => {
    e.stopPropagation();
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    try {
        await deleteDoc(doc(db, "products", deleteTargetId));
        setProducts(products.filter(p => p.id !== deleteTargetId));
        setShowDeleteModal(false);
        setShowSuccessModal(true);
    } catch (error) {
        console.error("Gagal menghapus:", error);
    } finally {
        setIsDeleting(false);
        setDeleteTargetId(null);
    }
  };

  // Styles
  const dashboardStyles = `
    .dashboard-container { padding: 2rem 0 4rem 0; min-height: 100vh; background: var(--bg-body); }
    .container { max-width: 1200px; margin: 0 auto; padding: 0 1.5rem; }
    .dash-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; flex-wrap: wrap; gap: 1rem; }
    .dash-title { font-size: 1.8rem; fontWeight: 800; color: var(--text-main); margin: 0; }
    .dash-subtitle { color: var(--text-muted); font-size: 0.95rem; }
    .dash-tabs { display: flex; gap: 1rem; margin-bottom: 2rem; border-bottom: 1px solid #eee; padding-bottom: 1px; }
    .tab-btn { padding: 0.8rem 1.5rem; background: none; border: none; font-size: 1rem; font-weight: 600; color: #888; cursor: pointer; position: relative; }
    .tab-btn.active { color: var(--primary); }
    .tab-btn.active::after { content: ''; position: absolute; bottom: -1px; left: 0; width: 100%; height: 3px; background: var(--primary); border-radius: 3px 3px 0 0; }
    .products-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem; }
    .product-card { background: white; border-radius: 16px; border: 1px solid var(--border-color); overflow: hidden; display: flex; flex-direction: column; cursor: pointer; transition: transform 0.2s; }
    .product-card:hover { transform: translateY(-5px); box-shadow: 0 10px 25px rgba(0,0,0,0.05); }
    .card-img { width: 100%; height: 200px; object-fit: cover; }
    .card-body { padding: 1.25rem; flex: 1; display: flex; flex-direction: column; }
    .card-title { font-size: 1.1rem; font-weight: 700; margin-bottom: 0.5rem; }
    .card-price { color: var(--primary); font-weight: 700; }
    .card-stock { font-size: 0.85rem; color: #666; margin-top: 5px; }
    .card-actions { margin-top: auto; padding-top: 1rem; display: flex; gap: 10px; border-top: 1px solid #eee; }
    .btn-action { flex: 1; padding: 0.6rem; border-radius: 8px; border: none; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px; }
    .btn-edit { background: #f3f4f6; } .btn-delete { background: #fee2e2; color: #e53935; }
    .orders-list { display: flex; flex-direction: column; gap: 1.5rem; }
    .order-card { background: white; border-radius: 16px; border: 1px solid var(--border-color); padding: 1.5rem; box-shadow: var(--shadow-sm); }
    .order-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; border-bottom: 1px dashed #eee; padding-bottom: 1rem; flex-wrap: wrap; gap: 1rem; }
    .buyer-info { display: flex; gap: 1rem; align-items: center; }
    .buyer-avatar { width: 45px; height: 45px; background: #E0F2F1; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: var(--primary); }
    .buyer-name { font-weight: 700; font-size: 1rem; color: #333; }
    .order-date { font-size: 0.85rem; color: #888; display: flex; align-items: center; gap: 5px; margin-top: 2px; }
    .btn-chat-sm { background: none; border: 1px solid var(--primary); color: var(--primary); padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 600; cursor: pointer; margin-top: 6px; display: flex; align-items: center; gap: 4px; }
    .status-actions { display: flex; align-items: center; gap: 10px; }
    .btn-accept { background: var(--primary); color: white; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 5px; font-size: 0.9rem; }
    .btn-accept:hover { background: var(--primary-hover); }
    .btn-reject { background: #FFEBEE; color: #C62828; border: 1px solid #FFCDD2; padding: 8px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 0.9rem; }
    .btn-reject:hover { background: #FFCDD2; }
    .status-select-wrapper { position: relative; }
    .status-select { appearance: none; padding: 8px 32px 8px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 0.9rem; border: 1px solid #ddd; background: white; color: #333; }
    .status-select:focus { outline: none; border-color: var(--primary); }
    .final-badge { padding: 6px 12px; border-radius: 20px; font-size: 0.85rem; font-weight: 700; text-transform: uppercase; }
    .badge-success { background: #E8F5E9; color: #2E7D32; }
    .badge-cancel { background: #FFEBEE; color: #C62828; }
    .order-items { margin-bottom: 1rem; }
    .order-item-row { display: flex; justify-content: space-between; align-items: center; padding: 0.8rem 0; border-bottom: 1px solid #f9f9f9; }
    .item-detail { display: flex; gap: 10px; align-items: center; }
    .item-thumb { width: 40px; height: 40px; border-radius: 6px; object-fit: cover; background: #eee; }
    .item-text { display: flex; flex-direction: column; }
    .item-qty { font-size: 0.85rem; color: #666; }
    .order-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 1rem; }
    .total-label { font-size: 0.9rem; color: #666; }
    .total-val { font-size: 1.2rem; font-weight: 800; color: var(--primary); }
    
    .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center; }
    .modal-box { background: white; padding: 2rem; border-radius: 20px; text-align: center; max-width: 400px; width: 90%; }
    .modal-icon-danger { width: 60px; height: 60px; background: #FEE2E2; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem; color: #E53935; }
    .modal-icon-success { width: 60px; height: 60px; background: #E0F2F1; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem; color: var(--primary); }
    .modal-actions { display: flex; gap: 1rem; margin-top: 1.5rem; }
    .btn-modal { flex: 1; padding: 0.8rem; border-radius: 8px; border: none; font-weight: 600; cursor: pointer; }
    .btn-cancel { background: #f3f4f6; } .btn-confirm { background: #e53935; color: white; } .btn-ok { background: var(--primary); color: white; width: 100%; }
    
    @media (max-width: 768px) {
        .dash-header { flex-direction: column; align-items: flex-start; gap: 1rem; }
        .btn-add-product { width: 100%; }
        .order-header { flex-direction: column; gap: 1rem; }
        .status-actions { width: 100%; justify-content: space-between; }
    }
  `;

  if (loading) return <div style={{padding:'5rem', textAlign:'center'}}>Loading...</div>;

  return (
    <>
      <style>{dashboardStyles}</style>
      <Navbar />
      
      {/* MODAL COMPONENTS */}
      <AnimatePresence>
        {showDeleteModal && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="modal-overlay">
                <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="modal-box">
                    <div className="modal-icon-danger"><AlertTriangle size={28} /></div>
                    <h3>Hapus Produk?</h3>
                    <p style={{color:'#666'}}>Tindakan ini tidak dapat dibatalkan.</p>
                    <div className="modal-actions">
                        <button onClick={() => setShowDeleteModal(false)} className="btn-modal btn-cancel">Batal</button>
                        <button onClick={confirmDelete} className="btn-modal btn-confirm" disabled={isDeleting}>Hapus</button>
                    </div>
                </motion.div>
            </motion.div>
        )}
        {showSuccessModal && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="modal-overlay">
                <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="modal-box">
                    <div className="modal-icon-success"><CheckCircle size={28} /></div>
                    <h3>Berhasil!</h3>
                    <button onClick={() => setShowSuccessModal(false)} className="btn-modal btn-ok" style={{marginTop:'1rem'}}>Tutup</button>
                </motion.div>
            </motion.div>
        )}
      </AnimatePresence>

      <div className="dashboard-container">
        <div className="container">
          
          <div className="dash-header">
            <div>
                <h1 className="dash-title">Dashboard Koperasi</h1>
                <p className="dash-subtitle">Kelola produk dan pantau pesanan masuk.</p>
            </div>
            {activeTab === 'products' && (
                <button onClick={() => navigate('/add-product')} className="btn btn-primary btn-add-product">
                    <Plus size={20} /> Tambah Produk
                </button>
            )}
          </div>

          <div className="dash-tabs">
            <button className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`} onClick={() => setActiveTab('products')}>Produk Saya ({products.length})</button>
            <button className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>Pesanan Masuk ({orders.length})</button>
          </div>

          {activeTab === 'products' && (
            <div className="products-grid">
                {products.length === 0 ? <p style={{color:'#888'}}>Belum ada produk.</p> : products.map((product) => (
                    <motion.div key={product.id} layout className="product-card">
                        <img src={product.image || 'https://placehold.co/400x300'} className="card-img" alt={product.name}/>
                        <div className="card-body">
                            <span style={{fontSize:'0.75rem', color:'var(--primary)', fontWeight:700, marginBottom:'5px'}}>{product.category}</span>
                            <div className="card-title">{product.name}</div>
                            <div className="card-price">Rp {parseInt(product.price).toLocaleString('id-ID')}</div>
                            <div className="card-stock">Stok: {product.stock} {product.unit}</div>
                            <div className="card-actions">
                                <button className="btn-action btn-edit" onClick={() => navigate(`/edit-product/${product.id}`)}><Edit3 size={16}/> Edit</button>
                                <button className="btn-action btn-delete" onClick={(e) => initiateDelete(product.id, e)}><Trash2 size={16}/> Hapus</button>
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="orders-list">
                {orders.length === 0 ? (
                    <div style={{textAlign:'center', padding:'3rem', color:'#888', background:'white', borderRadius:'16px'}}>
                        <ShoppingBag size={48} style={{marginBottom:'1rem', opacity:0.3}}/>
                        <p>Belum ada pesanan masuk.</p>
                    </div>
                ) : (
                    orders.map((order) => (
                        <motion.div key={order.id} initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} className="order-card">
                            <div className="order-header">
                                <div className="buyer-info">
                                    <div className="buyer-avatar"><User size={24}/></div>
                                    <div>
                                        <div className="buyer-name">{order.buyerName}</div>
                                        <div className="order-date"><Clock size={12}/> {new Date(order.createdAt).toLocaleDateString('id-ID')}</div>
                                        <div style={{fontSize:'0.8rem', color:'#666', marginTop:'2px', display:'flex', alignItems:'center', gap:'4px'}}><Phone size={12}/> {order.buyerPhone}</div>
                                        
                                        {/* TOMBOL CHAT PEMBELI */}
                                        <button 
                                            onClick={() => navigate('/chat', { 
                                                state: { targetUserId: order.buyerId, targetName: order.buyerName || "Pembeli" } 
                                            })}
                                            className="btn-chat-sm"
                                        >
                                            <MessageCircle size={14}/> Hubungi Pembeli
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="status-actions">
                                    {order.status === 'Menunggu Konfirmasi' && (
                                        <>
                                            <button onClick={() => handleUpdateStatus(order.id, 'Dibatalkan')} className="btn-reject">Tolak</button>
                                            <button onClick={() => handleUpdateStatus(order.id, 'Diproses')} className="btn-accept"><Check size={16} /> Terima Pesanan</button>
                                        </>
                                    )}
                                    {(order.status === 'Diproses' || order.status === 'Dikirim') && (
                                        <div className="status-select-wrapper">
                                            <select className="status-select" value={order.status} onChange={(e) => handleUpdateStatus(order.id, e.target.value)}>
                                                <option value="Diproses">Sedang Diproses</option>
                                                <option value="Dikirim">Sedang Dikirim</option>
                                                <option value="Selesai">Pesanan Selesai</option>
                                            </select>
                                            <ChevronDown size={14} style={{position:'absolute', right:'10px', top:'50%', transform:'translateY(-50%)', pointerEvents:'none'}}/>
                                        </div>
                                    )}
                                    {(order.status === 'Selesai' || order.status === 'Dibatalkan') && (
                                        <span className={`final-badge ${order.status === 'Selesai' ? 'badge-success' : 'badge-cancel'}`}>{order.status}</span>
                                    )}
                                </div>
                            </div>

                            <div className="order-items">
                                {order.items.map((item, idx) => (
                                    <div key={idx} className="order-item-row">
                                        <div className="item-detail">
                                            <img src={item.image || 'https://placehold.co/50'} className="item-thumb" alt={item.name}/>
                                            <div className="item-text">
                                                <strong style={{fontSize:'0.95rem'}}>{item.name}</strong>
                                                <span className="item-qty">{item.qty} {item.unit} x Rp {parseInt(item.price).toLocaleString('id-ID')}</span>
                                            </div>
                                        </div>
                                        <div style={{fontWeight:600}}>Rp {(item.price * item.qty).toLocaleString('id-ID')}</div>
                                    </div>
                                ))}
                            </div>

                            <div className="order-footer">
                                <span className="total-label">Total Pendapatan</span>
                                <span className="total-val">Rp {parseInt(order.totalAmount).toLocaleString('id-ID')}</span>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}