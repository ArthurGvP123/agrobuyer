# Product Requirements Document (PRD) for AgroBuyer

This document defines the product vision, user personas, user stories, functional requirements, and non-functional standards for the **AgroBuyer** web application.

## 1. Document Information
* **Product Name:** AgroBuyer
* **Release Version:** 1.0 (Production Live)
* **Core Tech Stack:** React 19, Vite 7, React Router DOM v7, Tailwind CSS v4, Framer Motion, Firebase v12 (Auth, Cloud Firestore, Hosting), Cloudinary, EMSIFA Region API
* **Related Documents:** `BRD.md`, `BPMN.md`, `FSD.md`, `ERD.md`, `API_Spec.md`, `RTM.md`

## 2. Background and Problem Statement
Farmers and agricultural cooperatives often struggle to reach end buyers directly due to limited digital sales channels. At the same time, household and culinary business buyers lack transparent visibility into fresh harvest availability and cooperative locations. AgroBuyer solves this gap through a lightweight, responsive, real-time marketplace interface.

## 3. User Personas
* **Persona 1 (Household Buyer / B2C):** Needs fresh food commodities (`Sayuran`, `Buah-buahan`, `Rempah-rempah`, `Daging Hewan`, `Produk Olahan`) with transparent pricing, clear cooperative origin, and real-time order fulfillment tracking.
* **Persona 2 (Agricultural Cooperative Administrator / Seller):** Needs a straightforward dashboard to upload harvest photos, update prices and stock, reply to buyer inquiries, and update incoming order statuses.
* **Persona 3 (Market Trader & Restaurant Buyer / B2B):** Needs bulk commodity sourcing directly from first-hand cooperatives with real-time chat to negotiate wholesale pricing and confirm harvest schedules.
* **Persona 4 (Public / Guest Visitor):** Needs open access to browse `/products`, search listings, and filter by category or region before registering or signing in.

## 4. User Stories and Acceptance Criteria

### US-01: Multi-Role Authentication and Registration
As a new user, I want to register using email or a Google account while choosing either the Buyer or Cooperative role so I receive the right features.
* Users can switch between `Pembeli` (Buyer) and `Koperasi` (Cooperative) tabs on the registration page.
* Users signing in with Google who do not yet have a document in the `users` collection are redirected to registration to complete their role, password, and address (for cooperatives).
* Password must be at least 6 characters, and required fields are validated before saving.

### US-02: Cooperative Administrative Region Selection
As a cooperative administrator, I want to select my cooperative location hierarchically from Province down to Village so my warehouse or farm location is recorded accurately.
* Cascading dropdowns load sequentially from the EMSIFA API: Province, Regency/City, District, and Village.
* Changing an upper-level selection resets all dependent lower-level selections.

### US-03: Commodity Catalog Browsing, Search, and Filtering
As a buyer, I want to browse, search, and filter listed agricultural products with price, stock, unit, cooperative name, and location so I can find the exact produce I need.
* The catalog displays all commodities from the `products` collection and opens a product detail modal when a card is clicked.
* Buyers can search by product name, filter by category (`Semua`, `Sayuran`, `Buah-buahan`, `Rempah-rempah`, `Daging Hewan`, `Produk Olahan`), and filter by cooperative location.
* Each product card provides an Add to Cart button, while the detail modal provides **Chat Koperasi** and **Masukkan Keranjang** buttons; unauthenticated visitors are redirected to `/login` when clicking these actions.

### US-04: Shopping Cart and Checkout
As a buyer, I want to add multiple products to my cart, adjust quantities, and check out so my orders are recorded for the respective cooperatives.
* The cart persists in `localStorage` (`agroCart`) across page reloads, and the cart drawer opens via the bottom-right floating cart button once signed in.
* Upon checkout, the system groups items by `sellerId` and creates a separate order document for each cooperative with an initial status of `Menunggu Konfirmasi`.

### US-05: Cooperative Product and Order Management
As a cooperative administrator, I want to add, edit, and delete products as well as update incoming order statuses so sales operations stay organized.
* Cooperatives can upload product images to Cloudinary with an instant preview before saving, and replace or remove existing photos when editing.
* The edit product page (`/edit-product/:id`) enforces ownership so only the owning cooperative (`sellerId`) can modify a product.
* Cooperatives can update incoming order statuses on the dashboard (`Diproses`, `Dikirim`, `Selesai`, `Dibatalkan`).

### US-06: Real-Time P2P Chat and Unread Notifications
As a buyer or cooperative, I want to communicate in real time inside a chat room and see unread message indicators so I never miss price negotiations or delivery updates.
* Messages are stored in `chats/{chatId}/messages` and appear immediately via `onSnapshot`.
* The conversation list displays `lastMessage` previews, a **green dot** unread indicator (`isRead`), and a mobile back button (`<= 768px`).
* The navigation bar (`Navbar.jsx`) displays a real-time unread conversation count badge (`unreadCount`).

### US-07: Buyer Order History Tracking
As a buyer, I want to view active and completed orders so I can track the fulfillment progress of my purchases.
* The order history page separates `active` (`Menunggu Konfirmasi`, `Diproses`, `Dikirim`) and `completed` (`Selesai`, `Dibatalkan`) tabs.
* Each order card includes a **Chat Koperasi** button to message the corresponding cooperative directly.

### US-08: Self-Service Profile Management and Role-Based Navigation
As a registered user (Buyer or Cooperative), I want to update my profile independently and access role-specific actions from the home page so my account info stays accurate and navigation is fast.
* Buyers can update `username` and `noTelepon`; Cooperatives can update `namaKoperasi`, `kontak`, and optionally re-select their regional address (`Profile.jsx`).
* The home page (`Home.jsx`) adapts hero copy and primary CTA buttons based on user role, and the navigation bar provides a `signOut` action.

## 5. Prioritized Functional Requirements (MoSCoW)
| ID | Requirement Name | Priority | Business Source |
| :--- | :--- | :--- | :--- |
| **FR-01** | Email/Password Authentication & Google Sign-In Hybrid | Must Have | BR-01, BR-07 |
| **FR-02** | Cascading Cooperative Region Selector (EMSIFA) | Must Have | BR-02 |
| **FR-03** | Product Catalog & Cloudinary Image Upload | Must Have | BR-03 |
| **FR-04** | Persistent Shopping Cart & Multi-Seller Checkout | Must Have | BR-04, BR-08 |
| **FR-05** | Cooperative Inventory & Order Management Dashboard | Must Have | BR-03, BR-04 |
| **FR-06** | Real-Time P2P Chat System & Navbar Unread Badge | Must Have | BR-05 |
| **FR-07** | Real-Time Buyer Order History Tracking | Should Have | BR-06 |
| **FR-08** | Catalog Search, Category/Region Filters & Detail Modal | Should Have | BR-03 |
| **FR-09** | Self-Service Profile, Role-Adaptive Home & Logout | Should Have | BR-01, BR-07 |

## 6. Non-Functional Requirements (NFR)
* **Frontend Performance:** Built as a Single Page Application (SPA) with Vite and React 19 for fast client-side route transitions.
* **Responsiveness:** All pages (including two-panel layouts on Login, Register, and Chat) adapt cleanly to desktop and mobile viewports.
* **Real-Time Synchronization:** Message updates in `Chat.jsx`, `unreadCount` notification badges in `Navbar.jsx`, and order status changes in `OrderHistory.jsx` sync immediately via Cloud Firestore `onSnapshot` listeners without page reloads.
* **Session and Local State Persistence:** Authentication sessions are persisted by Firebase Authentication (`onAuthStateChanged`), while shopping cart items persist locally in `localStorage` (`agroCart`).
* **Access Security and Data Validation:** Enforces a minimum 6-character password, `sellerId === uid` ownership checks on product editing, role guard checks on `/dashboard`, and relies on *Firestore Security Rules* to restrict read/write access on `users`, `orders`, and `chats`.
* **Write Integrity and External Error Handling:** If a Cloudinary image upload fails (`!response.ok`), the system aborts the Firestore write to prevent broken image URLs on product records.
* **Indonesian Localization and Formatting:** Interface copy is localized in Indonesian with IDR currency and `id-ID` date formatting, paired with official Indonesian administrative regions via the EMSIFA API.
* **Configuration Security:** All Firebase and Cloudinary keys are loaded via `VITE_*` environment variables without hardcoding secrets in the repository.
* **Hosting Availability:** Deployed on Firebase Hosting with automatic HTTPS.
