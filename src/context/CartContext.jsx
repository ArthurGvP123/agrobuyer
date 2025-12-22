import { createContext, useState, useEffect, useContext } from 'react';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  // Ambil data dari LocalStorage saat awal load
  const [cartItems, setCartItems] = useState(() => {
    const localData = localStorage.getItem('agroCart');
    return localData ? JSON.parse(localData) : [];
  });

  // Simpan ke LocalStorage setiap kali cart berubah
  useEffect(() => {
    localStorage.setItem('agroCart', JSON.stringify(cartItems));
  }, [cartItems]);

  // Fungsi Tambah ke Keranjang
  const addToCart = (product) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        // Jika produk sudah ada, tambah qty
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      // Jika belum ada, masukkan produk baru dengan qty 1
      return [...prev, { ...product, qty: 1, selected: true }]; // Default terpilih
    });
  };

  // Fungsi Hapus Item
  const removeFromCart = (id) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Fungsi Update Quantity
  const updateQty = (id, amount) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newQty = Math.max(1, item.qty + amount); // Min 1
          return { ...item, qty: newQty };
        }
        return item;
      })
    );
  };

  // Fungsi Toggle Checkbox (Menandai Produk)
  const toggleSelection = (id) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item
      )
    );
  };

  // Hitung Total Item (untuk Badge Navbar)
  const totalItems = cartItems.reduce((acc, item) => acc + item.qty, 0);

  return (
    <CartContext.Provider value={{ cartItems, addToCart, removeFromCart, updateQty, toggleSelection, totalItems }}>
      {children}
    </CartContext.Provider>
  );
};