import { useState, useEffect, useRef } from 'react';
import Navbar from '../components/Navbar';
import { db, auth } from '../firebase/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, doc, setDoc, updateDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { useLocation, useNavigate } from 'react-router-dom';
import { Send, User, MoreVertical, ArrowLeft } from 'lucide-react';

export default function Chat() {
  const [user, setUser] = useState(null);
  const [chats, setChats] = useState([]); // List Chat di Sidebar
  const [activeChat, setActiveChat] = useState(null); // Chat yang sedang dibuka
  const [messages, setMessages] = useState([]); // Isi pesan
  const [newMessage, setNewMessage] = useState("");
  const [loadingChats, setLoadingChats] = useState(true);
  
  const navigate = useNavigate();
  const location = useLocation();
  const dummyScroll = useRef();

  // 1. Cek Login & Ambil Daftar Chat
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        navigate('/login');
        return;
      }
      setUser(currentUser);

      // Listener Sidebar: Ambil chat dimana user adalah peserta
      const q = query(
        collection(db, "chats"), 
        where("participants", "array-contains", currentUser.uid),
        orderBy("updatedAt", "desc")
      );

      const unsubscribeChats = onSnapshot(q, (snapshot) => {
        const chatList = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        setChats(chatList);
        setLoadingChats(false);
      });

      return () => unsubscribeChats();
    });
    return () => unsubscribeAuth();
  }, [navigate]);

  // 2. LOGIKA BUKA CHAT OTOMATIS (Dari tombol "Hubungi")
  useEffect(() => {
    const initDirectChat = async () => {
        if (user && location.state?.targetUserId) {
            const { targetUserId, targetName } = location.state;
            
            // Generate ID Unik (Gabungan UID A & B di-sort)
            const chatId = [user.uid, targetUserId].sort().join("_");

            try {
                // FIX: Ambil nama asli dari users collection agar tidak muncul "Saya" di sisi lawan bicara
                const userDoc = await getDoc(doc(db, "users", user.uid));
                const myName = userDoc.exists() ? (userDoc.data().namaKoperasi || userDoc.data().username) : "User";

                const chatRef = doc(db, "chats", chatId);
                const chatSnap = await getDoc(chatRef);

                const chatData = {
                    id: chatId,
                    participants: [user.uid, targetUserId],
                    participantDetails: { 
                        [user.uid]: { name: myName }, // Nama asli pengirim
                        [targetUserId]: { name: targetName || "Pengguna" }
                    },
                    lastMessage: { 
                        text: "Memulai percakapan...", 
                        createdAt: new Date(), 
                        senderId: "system", 
                        isRead: true 
                    },
                    updatedAt: serverTimestamp() // Penting untuk sorting
                };

                if (!chatSnap.exists()) {
                    // Buat dokumen chat baru jika belum ada
                    await setDoc(chatRef, chatData);
                    setActiveChat(chatData);
                } else {
                    // Jika sudah ada, update activeChat dengan data terbaru dari DB
                    setActiveChat({ id: chatId, ...chatSnap.data() });
                }
            } catch (error) {
                console.error("Gagal sinkronisasi chat:", error);
            }

            // Bersihkan history state agar tidak me-reset saat refresh
            window.history.replaceState({}, document.title);
        }
    };

    initDirectChat();
  }, [user, location.state]);

  // 3. Listener Pesan (Realtime Messages)
  useEffect(() => {
    if (!activeChat?.id) return;

    // FIX: Tandai 'Read' jika pesan terakhir bukan dari saya & belum dibaca
    if (user && activeChat.lastMessage?.senderId !== user.uid && !activeChat.lastMessage?.isRead) {
        updateDoc(doc(db, "chats", activeChat.id), { 
            "lastMessage.isRead": true 
        });
    }

    const q = query(
        collection(db, "chats", activeChat.id, "messages"),
        orderBy("createdAt", "asc")
    );

    const unsubscribeMsgs = onSnapshot(q, (snapshot) => {
        setMessages(snapshot.docs.map(doc => doc.data()));
        // Scroll ke bawah
        setTimeout(() => dummyScroll.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });

    return () => unsubscribeMsgs();
  }, [activeChat?.id, user]);

  // 4. Kirim Pesan
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat || !user) return;

    const msgText = newMessage;
    setNewMessage(""); // Clear input

    try {
        // A. Simpan Pesan ke Sub-koleksi
        await addDoc(collection(db, "chats", activeChat.id, "messages"), {
            text: msgText,
            senderId: user.uid,
            createdAt: serverTimestamp()
        });

        // B. Update Metadata Chat (Last Message) untuk Notifikasi
        await updateDoc(doc(db, "chats", activeChat.id), {
            lastMessage: {
                text: msgText,
                senderId: user.uid,
                createdAt: new Date(), // Gunakan Date lokal dulu agar UI responsif
                isRead: false
            },
            updatedAt: serverTimestamp()
        });

    } catch (error) {
        console.error("Gagal kirim pesan:", error);
        alert("Gagal mengirim pesan. Pastikan koneksi internet Anda lancar.");
    }
  };

  const getPartnerName = (chat) => {
    if (!user) return "...";
    const partnerId = chat.participants?.find(id => id !== user.uid);
    return chat.participantDetails?.[partnerId]?.name || "User";
  };

  const styles = `
    .chat-layout { display: flex; height: calc(100vh - 65px); background: #f0f2f5; overflow: hidden; }
    
    /* SIDEBAR */
    .chat-sidebar { width: 350px; background: white; border-right: 1px solid #ddd; display: flex; flex-direction: column; }
    .chat-header { padding: 1rem; border-bottom: 1px solid #eee; background: #fff; }
    .chat-list { flex: 1; overflow-y: auto; }
    
    .chat-item { padding: 1rem; display: flex; gap: 10px; cursor: pointer; border-bottom: 1px solid #f9f9f9; transition: 0.2s; position: relative; }
    .chat-item:hover { background: #f5f5f5; }
    .chat-item.active { background: #e3f2fd; }
    
    .avatar { width: 45px; height: 45px; background: #ddd; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #666; flex-shrink: 0; }
    .chat-info { flex: 1; overflow: hidden; }
    .chat-name { font-weight: 600; margin-bottom: 4px; color: #333; }
    .chat-preview { font-size: 0.85rem; color: #666; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    
    .unread-dot { width: 10px; height: 10px; background: #25D366; border-radius: 50%; position: absolute; right: 15px; top: 50%; transform: translateY(-50%); }
    .chat-item.unread .chat-preview { color: #111; font-weight: 700; }

    /* MAIN CHAT */
    .chat-main { flex: 1; display: flex; flex-direction: column; background: #efe7dd; position: relative; }
    .chat-main-header { padding: 10px 1rem; background: #fff; border-bottom: 1px solid #ddd; display: flex; align-items: center; gap: 10px; }
    .chat-messages { flex: 1; padding: 1.5rem; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
    
    .message-bubble { max-width: 60%; padding: 10px 15px; border-radius: 12px; font-size: 0.95rem; line-height: 1.4; position: relative; word-wrap: break-word; }
    .msg-own { align-self: flex-end; background: #d9fdd3; border-top-right-radius: 0; }
    .msg-other { align-self: flex-start; background: white; border-top-left-radius: 0; }
    .msg-time { font-size: 0.7rem; color: #999; text-align: right; margin-top: 4px; }

    .chat-input-area { padding: 1rem; background: #f0f2f5; display: flex; gap: 10px; align-items: center; }
    .chat-input { flex: 1; padding: 12px 15px; border-radius: 24px; border: 1px solid #ddd; outline: none; font-size: 0.95rem; }
    .btn-send { width: 45px; height: 45px; background: var(--primary); color: white; border: none; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; }

    .no-chat-selected { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #888; background: #f8f9fa; }
    .mobile-back { display: none; }

    @media (max-width: 768px) {
        .chat-sidebar { width: 100%; position: absolute; inset: 0; z-index: 10; display: ${activeChat ? 'none' : 'flex'}; }
        .mobile-back { display: block; background: none; border: none; margin-right: 10px; }
    }
  `;

  return (
    <>
      <style>{styles}</style>
      <Navbar />
      
      <div className="chat-layout">
        
        {/* LIST PERCAKAPAN (Kiri) */}
        <div className="chat-sidebar">
            <div className="chat-header">
                <h2 style={{fontSize:'1.2rem', fontWeight:800}}>Pesan</h2>
            </div>
            
            <div className="chat-list">
                {loadingChats ? <div style={{padding:'1rem', textAlign:'center'}}>Memuat...</div> : 
                 chats.length === 0 ? <div style={{padding:'2rem', textAlign:'center', color:'#999'}}>Belum ada percakapan.</div> :
                 chats.map(chat => {
                    const isUnread = chat.lastMessage?.senderId !== user.uid && !chat.lastMessage?.isRead;
                    return (
                        <div 
                            key={chat.id} 
                            className={`chat-item ${activeChat?.id === chat.id ? 'active' : ''} ${isUnread ? 'unread' : ''}`}
                            onClick={() => setActiveChat(chat)}
                        >
                            <div className="avatar"><User size={24}/></div>
                            <div className="chat-info">
                                <div className="chat-name">{getPartnerName(chat)}</div>
                                <div className="chat-preview">
                                    {chat.lastMessage?.senderId === user.uid ? 'Anda: ' : ''}
                                    {chat.lastMessage?.text}
                                </div>
                            </div>
                            {isUnread && <div className="unread-dot"></div>}
                        </div>
                    );
                 })
                }
            </div>
        </div>

        {/* AREA CHAT (Kanan) */}
        {activeChat ? (
            <div className="chat-main">
                <div className="chat-main-header">
                    <button className="mobile-back" onClick={() => setActiveChat(null)} style={{background:'none', border:'none', cursor:'pointer', marginRight:'10px'}}>
                        <ArrowLeft size={24}/>
                    </button>
                    <div className="avatar" style={{width:35, height:35}}><User size={18}/></div>
                    <div>
                        <div style={{fontWeight:700, marginLeft:'10px'}}>{getPartnerName(activeChat)}</div>
                    </div>
                </div>

                <div className="chat-messages">
                    {messages.map((msg, idx) => (
                        <div key={idx} className={`message-bubble ${msg.senderId === user.uid ? 'msg-own' : 'msg-other'}`}>
                            {msg.text}
                            <div className="msg-time">
                                {msg.createdAt?.seconds 
                                    ? new Date(msg.createdAt.seconds * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) 
                                    : ''}
                            </div>
                        </div>
                    ))}
                    <div ref={dummyScroll}></div>
                </div>

                <form className="chat-input-area" onSubmit={handleSendMessage}>
                    <input 
                        type="text" className="chat-input" placeholder="Ketik pesan..." 
                        value={newMessage} onChange={(e) => setNewMessage(e.target.value)}
                    />
                    <button type="submit" className="btn-send"><Send size={20}/></button>
                </form>
            </div>
        ) : (
            <div className="no-chat-selected hidden-mobile">
                <div style={{background:'#eee', padding:'2rem', borderRadius:'50%', marginBottom:'1rem'}}>
                    <MoreVertical size={40} color="#999" />
                </div>
                <h3>Pilih percakapan untuk memulai</h3>
            </div>
        )}

      </div>
    </>
  );
}