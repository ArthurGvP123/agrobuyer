# Functional Specification Document (FSD) for AgroBuyer

This document specifies the frontend architecture, access control matrix, functional module behavior, and error handling for the **AgroBuyer** web application.

## 1. Overview and System Architecture
AgroBuyer is built as a Single Page Application (SPA) using **React 19** and **Vite 7**, connected directly to **Google Firebase v12** serverless services alongside external integrations for **Cloudinary** and the **Indonesia Region API (EMSIFA)**.

```mermaid
flowchart TD
    User["User (Buyer / Cooperative)"] --> SPA["React 19 SPA (Vite + React Router v7)"]
    SPA --> State["CartContext (localStorage agroCart)"]
    SPA --> FBAuth["Firebase Authentication (Email/Password and Google)"]
    SPA --> Firestore[("Cloud Firestore (users, products, orders, chats)")]
    SPA --> Cloudinary["Cloudinary REST API (Image Upload)"]
    SPA --> EMSIFA["EMSIFA Region API (Province to Village Data)"]
```

## 2. Route Map and Role-Based Access Control (RBAC)
| Route | Page | Public | Buyer | Cooperative | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/` | `Home.jsx` | Yes | Yes | Yes | Landing page and primary navigation |
| `/login` | `Login.jsx` | Yes | Yes | Yes | Email/Password and Google login page |
| `/register` | `Register.jsx` | Yes | Yes | Yes | New registration and Google Hybrid completion |
| `/products` | `Products.jsx` | Yes | Yes | Yes | Public catalog, shopping cart, and checkout |
| `/profile` | `Profile.jsx` | No | Yes | Yes | View and edit buyer or cooperative profile |
| `/orders` | `OrderHistory.jsx` | No | Yes | Yes | Buyer order history |
| `/chat` | `Chat.jsx` | No | Yes | Yes | Two-panel real-time chat room |
| `/dashboard` | `Dashboard.jsx` | No | No | Yes | Cooperative inventory and incoming order management |
| `/add-product` | `AddProduct.jsx` | No | No | Yes | New product creation form |
| `/edit-product/:id` | `EditProduct.jsx` | No | No | Yes | Edit existing cooperative product details |

## 3. Functional Module Specifications

### Module FR-01: Multi-Role Authentication and Registration (`Login.jsx`, `Register.jsx`)
* **Email/Password Login:** Calls `signInWithEmailAndPassword(auth, email.trim(), password)`. Redirects to `/` on success.
* **Google Hybrid Login:** Calls `signInWithPopup(auth, googleProvider)`. The system checks `users/{uid}`:
  * If the document exists, the user is redirected to `/`.
  * If missing, the user is redirected to `/register` with `googleUser: { email, uid }` state. On submission, the system calls `updatePassword` and saves the profile with `registerMethod: 'google_hybrid'`.
* **Input Validation:** Password must be at least 6 characters. For `koperasi` accounts, province selection and street address are required.

### Module FR-02: Cascading Regional Selector (`Register.jsx`, `Profile.jsx`)
* On mount (or when address editing is enabled in `Profile.jsx`), the app fetches provinces from the EMSIFA API.
* Selecting a province fetches regencies (`regencies`), selecting a regency fetches districts (`districts`), and selecting a district fetches villages (`villages`).
* The cooperative address is stored as a formatted string: `"{jalan}, {kelurahan}, {kecamatan}, {kabupaten}, {provinsi}"`.

### Module FR-03: Product Catalog and Media Upload (`Products.jsx`, `AddProduct.jsx`, `EditProduct.jsx`)
* **Catalog Display:** Fetches all documents from the `products` collection with price, stock, unit, cooperative name, and location.
* **Image Upload (`src/utils/cloudinary.js`):** Sends a `FormData` payload containing `file`, `upload_preset`, and `folder: "agrobuyer"` to the Cloudinary upload endpoint. The returned `secure_url` is stored in the product's `image` field.
* **Product Validation:** Product name, price (`Number`), and stock (`Number`) are required before saving to Firestore.

### Module FR-04: Shopping Cart and Multi-Seller Checkout (`CartContext.jsx`, `Products.jsx`)
* **Cart Persistence:** `cartItems` state automatically syncs to `localStorage` under the `agroCart` key.
* **Cart Operations:** Supports `addToCart`, `removeFromCart`, `updateQty` (minimum 1), `toggleSelection`, and `totalItems` calculation.
* **Checkout Flow:**
  * Checks `auth.currentUser`. Redirects to `/login` if unauthenticated.
  * Fetches buyer details (`username`, `noTelepon`) from `users/{uid}`.
  * Groups cart items by `sellerId`.
  * Creates one document in `orders` per `sellerId` with initial status `'Menunggu Konfirmasi'`, `totalAmount` summed from `price * qty`, and an ISO timestamp `createdAt`.
  * Clears checked-out items from the cart and displays a success modal.

### Module FR-05: Cooperative Inventory and Order Dashboard (`Dashboard.jsx`)
* Queries products with `where("sellerId", "==", uid)` and incoming orders with `where("sellerId", "==", uid)`, sorted newest first (`createdAt` descending).
* Cooperative administrators can update the `status` field on `orders/{orderId}` and delete products from `products/{productId}` after modal confirmation.

### Module FR-06: Real-Time P2P Chat (`Chat.jsx`)
* **Conversation Initialization:** Clicking Chat on a product or order navigates to `/chat` with `targetUserId` and `targetName`. If `chats/{chatId}` does not exist, the app creates it in Firestore.
* **Real-Time Sync:** Subscribes via `onSnapshot` to `chats/{chatId}/messages` ordered by `createdAt` ascending.
* **Sending Messages:** Adds a new document to `messages`, then updates `lastMessage` (`text`, `senderId`, `createdAt`, `isRead: false`) and `updatedAt` on `chats/{chatId}` using `setDoc(..., { merge: true })`.
* **Read Receipts:** When a chat is opened and `lastMessage.senderId !== user.uid` with `!lastMessage.isRead`, the app sets `lastMessage.isRead` to `true`.

### Module FR-07: Order History and Profile Management (`OrderHistory.jsx`, `Profile.jsx`)
* **Order History:** Subscribes via `onSnapshot` to `orders` filtered by `where("buyerId", "==", currentUser.uid)`. Orders are split into `active` (`Menunggu Konfirmasi`, `Diproses`, `Dikirim`) and `completed` (`Selesai`, `Dibatalkan`) tabs.
* **Profile Updates:** Buyers can update `username` and `noTelepon`; cooperatives can update `namaKoperasi`, `kontak`, and optionally their regional address.

## 4. Error Handling and Security Notes
* **Network / Config Errors:** If Cloudinary environment variables are missing, `uploadToCloudinary` throws `Missing Cloudinary Configuration` and aborts product creation.
* **Recommended Firestore Security Rules:**
  * `users`: writable only by the owner (`request.auth.uid == userId`).
  * `products`: publicly readable, writable/deletable only when `sellerId == request.auth.uid` and user role is `koperasi`.
  * `orders`: readable only by the associated `buyerId` or `sellerId`; status updates restricted to `sellerId`.
  * `chats` and `messages`: accessible only to UIDs listed in the `participants` array.

## 5. Current Implementation Limitations (Known Limitations)
* **Stock Synchronization at Checkout (`Products.jsx`):** The checkout flow currently creates new order documents in the `orders` collection without automatically or atomically decrementing the `stock` field in the `products` collection. Stock adjustments are currently managed manually by cooperative administrators via `/edit-product/:id`.
* **SPA Routing Rewrite Configuration (`firebase.json`):** The current `firebase.json` configuration only defines `public: "dist"` without a `rewrites` rule pointing to `/index.html`, meaning direct URL access or browser refreshes on sub-routes (such as `/products` or `/dashboard`) in production depend on default hosting fallback behavior.
