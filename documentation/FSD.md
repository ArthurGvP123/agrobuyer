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
| Route               | Page               | Public | Buyer       | Cooperative | Notes                                                              |
| :------------------ | :----------------- | :----- | :---------- | :---------- | :----------------------------------------------------------------- |
| `/`                 | `Home.jsx`         | Yes    | Yes         | Yes         | Landing page and role-adaptive primary navigation                  |
| `/login`            | `Login.jsx`        | Yes    | Yes         | Yes         | Email/Password and Google login page                               |
| `/register`         | `Register.jsx`     | Yes    | Yes         | Yes         | New registration and Google Hybrid completion                      |
| `/products`         | `Products.jsx`     | Yes    | Yes         | Yes         | Public catalog; cart and chat actions require authentication       |
| `/profile`          | `Profile.jsx`      | No     | Yes         | Yes         | View and edit buyer or cooperative profile                         |
| `/orders`           | `OrderHistory.jsx` | No     | Yes         | Restricted* | Buyer order history (`Navbar` renders link for Buyer role only)    |
| `/chat`             | `Chat.jsx`         | No     | Yes         | Yes         | Two-panel real-time chat room                                      |
| `/dashboard`        | `Dashboard.jsx`    | No     | No          | Yes         | Enforced by role guard (`role === 'koperasi'`)                     |
| `/add-product`      | `AddProduct.jsx`   | No     | Restricted* | Yes         | UI entry restricted to Cooperatives; route checks login only       |
| `/edit-product/:id` | `EditProduct.jsx`  | No     | No          | Yes         | Enforced by product ownership check (`sellerId === uid`)           |

*\*Note: For `/orders` and `/add-product`, role separation is handled in `Navbar` and `Dashboard` UI navigation, while the route guard itself only checks `auth` state (`!currentUser`).*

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
* **New Product Validation (`AddProduct.jsx`):** Product name, price (`Number`), and stock (`Number`) are required before saving to Firestore.
* **Product Editing & Ownership (`EditProduct.jsx`):** On loading `/edit-product/:id`, verifies document existence and `data.sellerId === userId` (redirects to `/dashboard` on mismatch or missing product). Cooperatives can replace the photo via Cloudinary or clear it (`handleRemoveImage` sets `image: ''`), and saves `updatedAt`.

### Module FR-04: Shopping Cart and Multi-Seller Checkout (`CartContext.jsx`, `Products.jsx`)
* **Cart Persistence:** `cartItems` state automatically syncs to `localStorage` under the `agroCart` key.
* **Cart Operations & Drawer:** Supports `addToCart`, `removeFromCart`, `updateQty` (minimum 1), `toggleSelection`, and `totalItems` calculation. The cart drawer opens via the floating cart button rendered when `auth.currentUser` is active. Note: although `toggleSelection` exists in `CartContext`, the `Products.jsx` UI checks out all `cartItems` without partial checkbox filtering.
* **Checkout Flow:**
  * Checks `auth.currentUser`. Redirects to `/login` if unauthenticated.
  * Fetches buyer details (`username`, `noTelepon`) from `users/{uid}`.
  * Groups cart items by `sellerId`.
  * Creates one document in `orders` per `sellerId` with initial status `'Menunggu Konfirmasi'`, `totalAmount` summed from `price * qty`, and an ISO timestamp `createdAt`.
  * Clears checked-out items from the cart and displays a success modal.

### Module FR-05: Cooperative Inventory and Order Dashboard (`Dashboard.jsx`)
* **Role Guard:** Checks `onAuthStateChanged` session. Unauthenticated users are redirected to `/login`. If `role !== 'koperasi'`, the app displays an alert and redirects to `/`.
* Queries products with `where("sellerId", "==", uid)` and incoming orders with `where("sellerId", "==", uid)`, sorted newest first (`createdAt` descending).
* Cooperative administrators can update the `status` field on `orders/{orderId}` and delete products from `products/{productId}` after modal confirmation.

### Module FR-06: Real-Time P2P Chat and Navbar Notifications (`Chat.jsx`, `Navbar.jsx`)
* **Conversation Initialization:** Clicking **Chat Koperasi** from the product detail modal or order card (or **Chat Pembeli** from the dashboard) navigates to `/chat` with `targetUserId` and `targetName`. If `chats/{chatId}` does not exist, the app creates it in Firestore.
* **Real-Time Sync:** Subscribes via `onSnapshot` to `chats/{chatId}/messages` ordered by `createdAt` ascending.
* **Sending Messages:** Adds a new document to `messages`, then updates `lastMessage` (`text`, `senderId`, `createdAt`, `isRead: false`) and `updatedAt` on `chats/{chatId}` using `setDoc(..., { merge: true })`.
* **Read Receipts & Mobile View:** When a chat is opened and `lastMessage.senderId !== user.uid` with `!lastMessage.isRead`, the app sets `lastMessage.isRead` to `true`. Unread threads display a green dot (`unread-dot`) in the conversation list, and mobile viewports (`<= 768px`) provide a `mobile-back` button to return to the list.
* **Global Unread Badge (`Navbar.jsx`):** An `onSnapshot` listener on `chats` (`where("participants", "array-contains", currentUser.uid)`) calculates `unreadCount` and displays the notification badge across all pages.

### Module FR-07: Real-Time Buyer Order History (`OrderHistory.jsx`)
* Subscribes via `onSnapshot` to `orders` filtered by `where("buyerId", "==", currentUser.uid)`.
* Orders are split into `active` (`Menunggu Konfirmasi`, `Diproses`, `Dikirim`) and `completed` (`Selesai`, `Dibatalkan`) tabs.
* Each order card provides a **Chat Koperasi** button navigating to `/chat` with `state: { targetUserId: order.sellerId, targetName: order.sellerName }`.

### Module FR-08: Catalog Search, Multi-Criteria Filters, and Detail Modal (`Products.jsx`)
* **Client-Side Search & Filtering:** Buyers can filter `products` by product name (`searchQuery`), 5 commodity categories (`Sayuran`, `Buah-buahan`, `Rempah-rempah`, `Daging Hewan`, `Produk Olahan`), and cooperative location (`selectedRegion` derived from unique `location` values).
* **Detail Modal & Action Auth Guard:** Clicking a product card opens a detail modal (`selectedProduct`). If an unauthenticated visitor (`!auth.currentUser`) clicks Add to Cart or Chat, the app redirects to `/login`.

### Module FR-09: Self-Service Profile, Role-Adaptive Home, and Navigation (`Profile.jsx`, `Home.jsx`, `Navbar.jsx`)
* **Profile Updates (`Profile.jsx`):** Buyers can update `username` and `noTelepon`; cooperatives can update `namaKoperasi`, `kontak`, and optionally re-select their regional address via `isEditingAddress`.
* **Role-Adaptive Home (`Home.jsx`):** `renderHeroContent()`, `handleMainAction()`, and `handleSecondaryAction()` dynamically adapt hero copy and primary CTA buttons for guests, `pembeli`, and `koperasi`.
* **Navigation & Logout (`Navbar.jsx`):** `handleProtectedNav` redirects guests to `/login` for protected routes, displays the cart item badge (`totalItems`), and provides `handleLogout` (`signOut(auth)` followed by navigation to `/login`).

## 4. Error Handling and Security Notes
* **Cloudinary Error Handling (`src/utils/cloudinary.js`, `AddProduct.jsx`, `EditProduct.jsx`):** If Cloudinary environment variables are missing, `uploadToCloudinary` throws `Missing Cloudinary Configuration`. It also checks `!response.ok` and verifies `data.secure_url`; upload failures trigger an `alert()` in the UI and abort the Firestore write.
* **EMSIFA API Error Handling (`Register.jsx`, `Profile.jsx`):** `fetch` calls to `emsifa.com` currently do not check `!res.ok` or attach `.catch()` handlers, meaning network failures or non-200 responses fail silently without a UI error message.
* **Firebase Auth & Firestore Error Handling:**
  * `Login.jsx` and `Register.jsx` catch `FirebaseError` inside `try / catch` blocks and display inline errors via React state.
  * `Products.jsx`, `AddProduct.jsx`, `EditProduct.jsx`, and `Profile.jsx` surface Firestore write errors via `alert()`.
  * `OrderHistory.jsx` handles real-time listener errors through the second callback of `onSnapshot` (logging to console and stopping loading state), while `Dashboard.jsx` and `Chat.jsx` log errors to the console.
* **Client-Side Price Integrity & Unsigned Upload Exposure:** Order item `price` and `totalAmount` values are computed and submitted from browser state (`CartContext` / `localStorage`), and Cloudinary's unsigned upload preset exposes `CLOUD_NAME` and `UPLOAD_PRESET` in the client bundle without pre-upload JavaScript file size validation (`file.size`).
* **Recommended Firestore Security Rules:**
  * `users`: writable only by the owner (`request.auth.uid == userId`).
  * `products`: publicly readable, writable/deletable only when `sellerId == request.auth.uid` and user role is `koperasi`.
  * `orders`: readable only by the associated `buyerId` or `sellerId`; status updates restricted to `sellerId`.
  * `chats` and `messages`: accessible only to UIDs listed in the `participants` array.

## 5. Current Implementation Limitations (Known Limitations)
* **Stock Synchronization at Checkout (`Products.jsx`):** The checkout flow currently creates new order documents in the `orders` collection without automatically or atomically decrementing the `stock` field in the `products` collection. Stock adjustments are currently managed manually by cooperative administrators via `/edit-product/:id`.
* **No Maximum Stock Cap & Stale Cart Snapshots (`CartContext.jsx`):** `updateQty` enforces only a minimum of 1 (`Math.max(1, item.qty + amount)`) without capping `qty <= stock`. Because `agroCart` stores full product snapshots in `localStorage`, price changes or product deletions by cooperatives do not automatically sync items already sitting in a buyer's cart.
* **`toggleSelection` Disconnected from Checkout UI (`CartContext.jsx`, `Products.jsx`):** While `toggleSelection` and the `selected` property exist in `CartContext`, the `Products.jsx` cart drawer renders no item checkboxes and always checks out every item in `cartItems`.
* **No Pagination on Catalog or Dashboard (`Products.jsx`, `Dashboard.jsx`):** Fetching `products` and `orders` loads all matching documents into client memory (`getDocs`) for browser-side filtering and sorting, which may degrade performance as data volume grows.
* **No Self-Service Order Cancellation for Buyers (`OrderHistory.jsx`):** `/orders` is read-only for order statuses; order cancellation (`Dibatalkan`) or status transitions can only be triggered by cooperatives in `/dashboard`.
* **Orphaned Cloudinary Media (`EditProduct.jsx`, `Dashboard.jsx`):** Deleting a product or replacing/removing its photo updates or deletes only the Firestore record; old image assets remain in Cloudinary because deletions via the Cloudinary Admin API require a server-side API secret.
* **Role Guard Enforcement on `/add-product` (`AddProduct.jsx`):** Although navigation links to `/add-product` are shown only to Cooperatives inside `/dashboard`, `AddProduct.jsx` currently checks only authentication (`!currentUser`) without explicitly enforcing `role !== 'koperasi'` at the page guard level.
* **SPA Routing Rewrite Configuration (`firebase.json`):** The current `firebase.json` configuration only defines `public: "dist"` without a `rewrites` rule pointing to `/index.html`, meaning direct URL access or browser refreshes on sub-routes (such as `/products` or `/dashboard`) in production depend on default hosting fallback behavior.
