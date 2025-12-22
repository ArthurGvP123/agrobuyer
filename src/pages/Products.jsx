import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { Search, Filter, MapPin, ShoppingCart, Star, ChevronDown, Package, X, Check, Trash2, Plus, Minus, ArrowRight, Loader, AlertCircle, CheckCircle, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { db, auth } from '../firebase/firebase';
import { collection, getDocs, addDoc, doc, getDoc } from 'firebase/firestore';
import { useCart } from '../context/CartContext'; 

export default function Products() {
  const navigate = useNavigate();
  const { cartItems, addToCart, removeFromCart, updateQty, totalItems } = useCart();

  // --- STATE ---
  const [products, setProducts] = useState([]); 
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal States
  const [selectedProduct, setSelectedProduct] = useState(null); 
  const [isCartOpen, setIsCartOpen] = useState(false); 
  const [isCheckingOut, setIsCheckingOut] = useState(false); 
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedRegion, setSelectedRegion] = useState('Semua');
  const [regions, setRegions] = useState(['Semua']); 
  const categories = ['Semua', 'Sayuran', 'Buah-buahan', 'Rempah-rempah', 'Daging Hewan', 'Produk Olahan'];

  const cartTotal = cartItems.reduce((acc, item) => acc + (item.price * item.qty), 0);

  // --- FETCH DATA ---
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "products"));
        const productList = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        setProducts(productList);
        setFilteredProducts(productList);
        const uniqueRegions = ['Semua', ...new Set(productList.map(p => p.location).filter(Boolean))];
        setRegions(uniqueRegions);
      } catch (error) {
        console.error("Error fetching products:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  // --- FILTER LOGIC ---
  useEffect(() => {
    let result = products;
    if (searchQuery) result = result.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
    if (selectedCategory !== 'Semua') result = result.filter(p => p.category === selectedCategory);
    if (selectedRegion !== 'Semua') result = result.filter(p => p.location === selectedRegion);
    setFilteredProducts(result);
  }, [searchQuery, selectedCategory, selectedRegion, products]);

  // --- HANDLERS ---
  const handleAddToCart = (e, product) => {
    if(e) e.stopPropagation();
    if(!auth.currentUser) {
        navigate('/login');
        return;
    }
    addToCart(product);
    setIsCartOpen(true); 
  };

  const handleChatSeller = (product) => {
    if (!auth.currentUser) {
        navigate('/login');
        return;
    }
    // Kirim data seller ke halaman chat
    navigate('/chat', { 
        state: { 
            targetUserId: product.sellerId, 
            targetName: product.coopName || "Koperasi" 
        } 
    });
  };

  // --- CHECKOUT LOGIC ---
  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    if (!auth.currentUser) return navigate('/login');

    setIsCheckingOut(true);

    try {
        const userDocRef = doc(db, "users", auth.currentUser.uid);
        let buyerData = {};
        try {
            const userDoc = await getDoc(userDocRef);
            if (userDoc.exists()) buyerData = userDoc.data();
        } catch (err) { console.warn("Gagal fetch user data", err); }

        const buyerName = buyerData.username || auth.currentUser.email || "Pembeli";
        const buyerPhone = buyerData.noTelepon || "-";

        const ordersBySeller = {};
        cartItems.forEach(item => {
            const sellerId = item.sellerId || 'unknown_seller';
            if (!ordersBySeller[sellerId]) {
                ordersBySeller[sellerId] = {
                    items: [],
                    totalPrice: 0,
                    coopName: item.coopName || 'Koperasi Umum'
                };
            }
            ordersBySeller[sellerId].items.push({
                productId: item.id || "unknown_id",
                name: item.name || "Produk",
                price: Number(item.price) || 0,
                qty: Number(item.qty) || 1,
                unit: item.unit || "pcs",
                image: item.image || "" 
            });
            ordersBySeller[sellerId].totalPrice += (Number(item.price) * Number(item.qty));
        });

        const orderPromises = Object.keys(ordersBySeller).map(async (sellerId) => {
            const orderData = ordersBySeller[sellerId];
            await addDoc(collection(db, "orders"), {
                buyerId: auth.currentUser.uid,
                buyerName: buyerName,
                buyerPhone: buyerPhone,
                sellerId: sellerId,
                sellerName: orderData.coopName,
                items: orderData.items,
                totalAmount: orderData.totalPrice,
                status: 'Menunggu Konfirmasi',
                createdAt: new Date().toISOString()
            });
        });

        await Promise.all(orderPromises);

        const itemIds = cartItems.map(i => i.id);
        itemIds.forEach(id => removeFromCart(id));
        setIsCartOpen(false);
        setShowSuccessModal(true);

    } catch (error) {
        console.error("Gagal Checkout:", error);
        alert(`Terjadi kesalahan: ${error.message}`);
    } finally {
        setIsCheckingOut(false);
    }
  };

  const productStyles = `
    .products-page { padding: 2rem 0 4rem 0; background-color: var(--bg-body); min-height: 100vh; position: relative; }
    .container { max-width: 1200px; margin: 0 auto; padding: 0 1.5rem; }
    
    .filter-section { background: white; padding: 1.5rem; border-radius: 16px; box-shadow: var(--shadow-sm); margin-bottom: 2.5rem; border: 1px solid var(--border-color); }
    .filter-top { display: flex; gap: 1.5rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
    .search-wrapper { flex: 1; position: relative; min-width: 280px; }
    .search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--text-muted); }
    .search-input { width: 100%; padding: 0.9rem 1rem 0.9rem 3rem; border: 1px solid var(--border-color); border-radius: 12px; font-family: inherit; font-size: 0.95rem; background: #fff; transition: all 0.2s; }
    .search-input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--secondary); }
    
    .region-wrapper { position: relative; min-width: 220px; }
    .region-select { width: 100%; appearance: none; padding: 0.9rem 2.5rem 0.9rem 3rem; border: 1px solid var(--border-color); border-radius: 12px; background: #fff; font-family: inherit; font-size: 0.95rem; color: var(--text-main); cursor: pointer; transition: all 0.2s; }
    .region-select:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--secondary); }
    .region-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--text-muted); pointer-events: none; }
    .region-arrow { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); color: var(--text-muted); pointer-events: none; }
    
    .category-scroll { display: flex; gap: 0.8rem; overflow-x: auto; padding-bottom: 5px; scrollbar-width: none; }
    .category-scroll::-webkit-scrollbar { display: none; }
    .cat-chip { padding: 0.6rem 1.2rem; border-radius: 30px; font-size: 0.9rem; white-space: nowrap; border: 1px solid var(--border-color); background: white; color: var(--text-muted); font-weight: 500; cursor: pointer; transition: all 0.2s; flex-shrink: 0; }
    .cat-chip:hover { border-color: var(--primary); color: var(--primary); }
    .cat-chip.active { background: var(--primary); color: white; border-color: var(--primary); box-shadow: 0 4px 10px rgba(46, 125, 50, 0.2); }

    .products-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 2rem; }
    .product-card { background: white; border-radius: 16px; overflow: hidden; border: 1px solid var(--border-color); transition: transform 0.2s, box-shadow 0.2s; cursor: pointer; display: flex; flex-direction: column; height: 100%; }
    .product-card:hover { transform: translateY(-8px); box-shadow: 0 12px 30px rgba(0,0,0,0.1); }
    .prod-img-wrap { height: 190px; width: 100%; overflow: hidden; position: relative; background: #f4f4f4; }
    .prod-img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.3s; }
    .product-card:hover .prod-img { transform: scale(1.08); }
    .cat-badge { position: absolute; top: 12px; left: 12px; background: rgba(255,255,255,0.95); padding: 5px 12px; border-radius: 8px; font-size: 0.75rem; font-weight: 700; color: var(--primary); box-shadow: 0 2px 6px rgba(0,0,0,0.12); }
    .prod-info { padding: 1.25rem; flex: 1; display: flex; flex-direction: column; }
    .prod-meta-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.75rem; }
    .prod-coop { font-size: 0.8rem; color: var(--text-muted); display: flex; align-items: center; gap: 5px; font-weight: 500; }
    .prod-loc { font-size: 0.8rem; color: var(--text-muted); display: flex; align-items: center; gap: 4px; }
    .prod-name { font-size: 1.15rem; font-weight: 700; margin-bottom: 0.6rem; line-height: 1.35; color: #1F2937; }
    .prod-desc { font-size: 0.9rem; color: #666; margin-bottom: 1.25rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 2.7em; line-height: 1.5; }
    .prod-stock-row { display: flex; align-items: center; gap: 8px; margin-bottom: 0.5rem; font-size: 0.85rem; color: #888; padding: 0.4rem 0.8rem; background: #F9FAFB; border-radius: 8px; width: fit-content; }
    .prod-footer { margin-top: auto; display: flex; justify-content: space-between; align-items: center; padding-top: 1.25rem; border-top: 1px dashed #E2E8F0; }
    .prod-price { font-weight: 800; color: var(--primary); font-size: 1.2rem; }
    .prod-unit { font-size: 0.85rem; font-weight: 400; color: var(--text-muted); margin-left: 2px; }
    .btn-add { width: 40px; height: 40px; border-radius: 50%; border: none; background: var(--secondary); color: var(--primary); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; }
    .btn-add:hover { background: var(--primary); color: white; transform: scale(1.05); }

    /* MODAL DETAIL STYLES */
    .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.6); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 1rem; backdrop-filter: blur(5px); }
    .modal-card { background: white; width: 100%; max-width: 900px; max-height: 90vh; border-radius: 20px; overflow: hidden; display: flex; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); position: relative; }
    .modal-close { position: absolute; top: 15px; right: 15px; background: rgba(0,0,0,0.05); border: none; border-radius: 50%; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 10; transition: all 0.2s; }
    .modal-close:hover { background: #E53935; color: white; }
    .modal-img-col { width: 50%; background: #f0f0f0; position: relative; min-height: 400px; }
    .modal-img { width: 100%; height: 100%; object-fit: cover; }
    .modal-info-col { width: 50%; padding: 2.5rem; overflow-y: auto; display: flex; flex-direction: column; }
    .modal-cat { color: var(--primary); font-weight: 700; font-size: 0.9rem; text-transform: uppercase; margin-bottom: 0.5rem; letter-spacing: 1px; }
    .modal-title { font-size: 2rem; font-weight: 800; color: #111; margin-bottom: 1rem; line-height: 1.2; }
    .modal-price-tag { font-size: 1.8rem; font-weight: 800; color: var(--primary); margin-bottom: 1.5rem; display: flex; align-items: baseline; gap: 5px; }
    .modal-section-title { font-size: 1rem; font-weight: 700; color: #333; margin-bottom: 0.5rem; margin-top: 1.5rem; }
    .modal-desc { color: #555; line-height: 1.7; font-size: 1rem; }
    .info-list { margin-top: 1rem; border-top: 1px solid #eee; padding-top: 1rem; }
    .info-item { display: flex; align-items: center; gap: 10px; margin-bottom: 0.8rem; color: #555; font-size: 0.95rem; }
    
    .modal-actions { margin-top: auto; padding-top: 2rem; display: flex; gap: 1rem; }
    
    .btn-cart-lg { flex: 2; background: var(--primary); color: white; border: none; padding: 1rem; border-radius: 12px; font-weight: 700; font-size: 1rem; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: 0.2s; box-shadow: 0 4px 15px rgba(46, 125, 50, 0.3); }
    .btn-cart-lg:hover { background: var(--primary-hover); transform: translateY(-2px); }
    
    .btn-chat-lg { flex: 1; background: white; color: var(--primary); border: 2px solid var(--primary); padding: 1rem; border-radius: 12px; font-weight: 700; font-size: 1rem; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: 0.2s; }
    .btn-chat-lg:hover { background: #F0FDF4; transform: translateY(-2px); }

    /* SUCCESS MODAL */
    .success-box { background: white; padding: 2.5rem; border-radius: 24px; text-align: center; max-width: 400px; width: 90%; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); position: relative; }
    .success-icon { width: 80px; height: 80px; background: #E8F5E9; color: var(--primary); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem auto; }
    .success-title { font-size: 1.5rem; font-weight: 800; color: #111; margin-bottom: 0.5rem; }
    .success-desc { color: #666; margin-bottom: 2rem; line-height: 1.5; font-size: 0.95rem; }
    .btn-success { width: 100%; background: var(--primary); color: white; padding: 0.9rem; border-radius: 12px; border: none; font-weight: 700; font-size: 1rem; cursor: pointer; transition: 0.2s; }
    .btn-success:hover { background: var(--primary-hover); transform: translateY(-2px); }

    .floating-cart-btn {
        position: fixed; bottom: 30px; right: 30px;
        width: 60px; height: 60px; border-radius: 50%;
        background: var(--primary); color: white;
        display: flex; align-items: center; justify-content: center;
        box-shadow: 0 8px 30px rgba(46, 125, 50, 0.4);
        border: none; cursor: pointer; z-index: 1050;
        transition: transform 0.2s;
    }
    .floating-cart-btn:hover { transform: scale(1.1); }
    .cart-badge {
        position: absolute; top: -5px; right: -5px;
        background: #E53935; color: white; font-size: 0.8rem; font-weight: bold;
        width: 24px; height: 24px; border-radius: 50%;
        display: flex; align-items: center; justify-content: center; border: 2px solid white;
    }

    .cart-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 2000; display: flex; justify-content: flex-end; }
    .cart-drawer { width: 100%; max-width: 400px; background: white; height: 100%; display: flex; flex-direction: column; box-shadow: -10px 0 30px rgba(0,0,0,0.1); }
    .cart-header { padding: 1.5rem; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; }
    .cart-title { font-size: 1.25rem; font-weight: 800; color: #111; }
    .cart-body { flex: 1; overflow-y: auto; padding: 1.5rem; }
    .cart-empty { text-align: center; color: #999; margin-top: 50%; transform: translateY(-50%); }
    .cart-item { display: flex; gap: 1rem; margin-bottom: 1.5rem; border-bottom: 1px solid #f9f9f9; padding-bottom: 1rem; }
    .cart-item-img { width: 70px; height: 70px; border-radius: 10px; object-fit: cover; background: #eee; }
    .cart-item-info { flex: 1; }
    .cart-item-name { font-weight: 700; font-size: 0.95rem; color: #333; margin-bottom: 4px; }
    .cart-item-price { font-size: 0.9rem; color: var(--primary); font-weight: 700; }
    .cart-controls { display: flex; align-items: center; gap: 10px; margin-top: 8px; }
    .qty-btn { width: 24px; height: 24px; border: 1px solid #ddd; background: white; border-radius: 4px; display: flex; align-items: center; justify-content: center; cursor: pointer; }
    .qty-val { font-size: 0.9rem; font-weight: 600; width: 20px; text-align: center; }
    .btn-trash { margin-left: auto; background: none; border: none; color: #E53935; cursor: pointer; }
    .cart-footer { padding: 1.5rem; border-top: 1px solid #eee; background: #fdfdfd; }
    .cart-total-row { display: flex; justify-content: space-between; font-size: 1.1rem; font-weight: 700; margin-bottom: 1rem; color: #111; }
    .btn-checkout { width: 100%; background: var(--primary); color: white; padding: 1rem; border: none; border-radius: 10px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; }
    .btn-checkout:hover { background: var(--primary-hover); }
    .btn-checkout:disabled { background: #ccc; cursor: not-allowed; }

    @media (max-width: 900px) { .products-grid { grid-template-columns: repeat(2, 1fr); gap: 1.5rem; } }
    @media (max-width: 768px) {
        .filter-top { flex-direction: column; gap: 1rem; }
        .search-wrapper, .region-wrapper { width: 100%; min-width: auto; }
        .modal-card { flex-direction: column; max-height: 95vh; overflow-y: auto; }
        .modal-img-col { width: 100%; height: 200px; min-height: auto; }
        .modal-info-col { width: 100%; padding: 1.5rem; }
        .modal-title { font-size: 1.5rem; }
        .filter-section { padding: 1.25rem; }
        .modal-actions { flex-direction: column; }
    }
    @media (max-width: 480px) {
        .products-grid { grid-template-columns: 1fr; gap: 1.5rem; }
        .cart-drawer { max-width: 100%; width: 100%; }
        .floating-cart-btn { bottom: 20px; right: 20px; width: 50px; height: 50px; }
        .container { padding: 0 1rem; }
    }
  `;

  if (loading) return <div style={{padding:'5rem', textAlign:'center'}}>Loading...</div>;

  return (
    <>
      <style>{productStyles}</style>
      <Navbar />
      
      {/* FLOATING CART */}
      {auth.currentUser && (
        <button className="floating-cart-btn" onClick={() => setIsCartOpen(true)}>
            <ShoppingCart size={28} />
            {totalItems > 0 && <span className="cart-badge">{totalItems}</span>}
        </button>
      )}

      {/* CART OVERLAY */}
      <AnimatePresence>
        {isCartOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="cart-overlay" onClick={() => setIsCartOpen(false)}>
                <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 300 }} className="cart-drawer" onClick={(e) => e.stopPropagation()}>
                    <div className="cart-header">
                        <span className="cart-title">Keranjang Belanja ({totalItems})</span>
                        <button style={{background:'none', border:'none', cursor:'pointer'}} onClick={() => setIsCartOpen(false)}><X size={24} color="#666"/></button>
                    </div>
                    <div className="cart-body">
                        {cartItems.length === 0 ? (
                            <div className="cart-empty"><ShoppingCart size={48} color="#ddd" style={{margin:'0 auto 10px'}}/><p>Keranjang kosong</p></div>
                        ) : (
                            cartItems.map((item) => (
                                <div key={item.id} className="cart-item">
                                    <img src={item.image} alt={item.name} className="cart-item-img"/>
                                    <div className="cart-item-info">
                                        <div className="cart-item-name">{item.name}</div>
                                        <div className="cart-item-price">Rp {parseInt(item.price).toLocaleString('id-ID')} / {item.unit}</div>
                                        <div className="cart-controls">
                                            <button className="qty-btn" onClick={() => updateQty(item.id, -1)}><Minus size={12}/></button>
                                            <span className="qty-val">{item.qty}</span>
                                            <button className="qty-btn" onClick={() => updateQty(item.id, 1)}><Plus size={12}/></button>
                                            <button className="btn-trash" onClick={() => removeFromCart(item.id)}><Trash2 size={16}/></button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                    {cartItems.length > 0 && (
                        <div className="cart-footer">
                            <div className="cart-total-row"><span>Total</span><span style={{color:'var(--primary)'}}>Rp {cartTotal.toLocaleString('id-ID')}</span></div>
                            <button className="btn-checkout" onClick={handleCheckout} disabled={isCheckingOut}>
                                {isCheckingOut ? <Loader className="spin" size={18}/> : <>Checkout <ArrowRight size={18}/></>}
                            </button>
                        </div>
                    )}
                </motion.div>
            </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL DETAIL PRODUK */}
      <AnimatePresence>
        {selectedProduct && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="modal-overlay" onClick={() => setSelectedProduct(null)}>
                <motion.div initial={{ y: 50, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 50, opacity: 0, scale: 0.95 }} className="modal-card" onClick={(e) => e.stopPropagation()}>
                    <button className="modal-close" onClick={() => setSelectedProduct(null)}><X size={20} /></button>
                    <div className="modal-img-col"><img src={selectedProduct.image || 'https://placehold.co/600x600?text=No+Image'} alt={selectedProduct.name} className="modal-img"/></div>
                    <div className="modal-info-col">
                        <div className="modal-cat">{selectedProduct.category}</div>
                        <h2 className="modal-title">{selectedProduct.name}</h2>
                        <div className="modal-price-tag">Rp {parseInt(selectedProduct.price).toLocaleString('id-ID')}<span style={{fontSize:'1rem', color:'#888', fontWeight:400}}> / {selectedProduct.unit}</span></div>
                        <div className="info-list">
                            <div className="info-item"><Filter size={18} color="var(--primary)"/> <strong>Koperasi:</strong> {selectedProduct.coopName || '-'}</div>
                            <div className="info-item"><MapPin size={18} color="var(--primary)"/> <strong>Lokasi:</strong> {selectedProduct.location || '-'}</div>
                            <div className="info-item"><Package size={18} color="var(--primary)"/> <strong>Stok:</strong> {selectedProduct.stock} {selectedProduct.unit}</div>
                        </div>
                        <h4 className="modal-section-title">Deskripsi Produk</h4>
                        <p className="modal-desc">{selectedProduct.description || "Deskripsi tidak tersedia."}</p>
                        
                        {/* ACTION BUTTONS (CHAT & CART) */}
                        <div className="modal-actions">
                            <button className="btn-chat-lg" onClick={() => handleChatSeller(selectedProduct)}>
                                <MessageCircle size={24} /> Chat Koperasi
                            </button>
                            <button className="btn-cart-lg" onClick={(e) => { handleAddToCart(e, selectedProduct); setSelectedProduct(null); }}>
                                <ShoppingCart size={24} /> Masukkan Keranjang
                            </button>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        )}
      </AnimatePresence>

      {/* SUCCESS MODAL */}
      <AnimatePresence>
        {showSuccessModal && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="modal-overlay">
                <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="success-box">
                    <div className="success-icon"><CheckCircle size={40} /></div>
                    <h3 className="success-title">Pesanan Berhasil!</h3>
                    <p className="success-desc">Pesanan Anda telah diteruskan ke koperasi terkait. Silakan tunggu konfirmasi selanjutnya.</p>
                    <button onClick={() => setShowSuccessModal(false)} className="btn-success">Oke, Mengerti</button>
                </motion.div>
            </motion.div>
        )}
      </AnimatePresence>

      <div className="products-page">
        <div className="container">
          <div style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
            <h1 style={{ fontSize: '2.2rem', marginBottom: '0.5rem', fontWeight: '800' }}>Pasar Produk</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem' }}>Produk lokal berkualitas, harga transparan langsung dari koperasi.</p>
          </div>

          <div className="filter-section">
            <div className="filter-top">
                <div className="search-wrapper"><Search size={18} className="search-icon"/><input type="text" className="search-input" placeholder="Cari produk apa hari ini?" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /></div>
                <div className="region-wrapper"><MapPin size={18} className="region-icon"/><select className="region-select" value={selectedRegion} onChange={(e) => setSelectedRegion(e.target.value)}>{regions.map((region, index) => (<option key={index} value={region}>{region === 'Semua' ? 'Semua Lokasi' : region}</option>))}</select><ChevronDown size={16} className="region-arrow"/></div>
            </div>
            <div className="category-scroll">{categories.map((cat, index) => (<button key={index} className={`cat-chip ${selectedCategory === cat ? 'active' : ''}`} onClick={() => setSelectedCategory(cat)}>{cat}</button>))}</div>
          </div>

          <div className="products-grid">
            {loading ? <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '4rem', color: '#888' }}><Loader className="spin" size={30} style={{margin:'0 auto 1rem'}}/>Memuat produk terbaik...</div> : (
                <AnimatePresence>
                    {filteredProducts.length > 0 ? filteredProducts.map((item) => (
                        <motion.div key={item.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3 }} className="product-card" onClick={() => setSelectedProduct(item)}>
                            <div className="prod-img-wrap"><span className="cat-badge">{item.category}</span><img src={item.image || 'https://placehold.co/400x300?text=No+Image'} alt={item.name} className="prod-img"/></div>
                            <div className="prod-info">
                                <div className="prod-meta-header"><div className="prod-coop"><Filter size={12} /> {item.coopName || 'Koperasi'}</div><div className="prod-loc"><MapPin size={12} /> {item.location ? item.location.split(',').slice(-2, -1)[0] : 'Indo'}</div></div>
                                <h3 className="prod-name">{item.name}</h3>
                                <p className="prod-desc">{item.description || 'Deskripsi produk belum tersedia.'}</p>
                                <div className="prod-stock-row"><Package size={14} /> <span>Stok: <strong>{item.stock} {item.unit}</strong></span></div>
                                <div className="prod-footer"><div className="prod-price">Rp {parseInt(item.price).toLocaleString('id-ID')}<span className="prod-unit"> / {item.unit}</span></div><button className="btn-add" onClick={(e) => handleAddToCart(e, item)}><ShoppingCart size={18} /></button></div>
                            </div>
                        </motion.div>
                    )) : <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '5rem 1rem', color: 'var(--text-muted)' }}><h3>Tidak ada produk ditemukan</h3></div>}
                </AnimatePresence>
            )}
          </div>
        </div>
      </div>
      <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
    </>
  );
}