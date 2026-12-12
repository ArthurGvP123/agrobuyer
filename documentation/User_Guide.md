# AgroBuyer User Guide

This guide is structured using the **Diátaxis** framework (*Tutorials, How-To Guides, Reference, Explanation*) to help **Buyers** and **Cooperative Administrators** use the **AgroBuyer** platform effectively.

## 1. Tutorials: Getting Started from Scratch

### A. For Buyers (From Registration to First Purchase)
1. Open AgroBuyer at `https://agrobuyer-c9527.web.app`.
2. Click **Login** (`/login`) or **Register** (`/register`), then select the **Pembeli** (Buyer) role tab.
3. Enter your full name, phone number, email, and password (minimum 6 characters). If you sign in with **Google** for the first time, the system automatically redirects you to `/register` to choose your role and set a password.
4. Navigate to **Pasar Produk** (`/products`) to browse fresh commodities, use the search bar or category/region filters to narrow results, and click any product card to view its full details.
5. Click the cart icon on a product card (or **Masukkan Keranjang** inside the product detail modal), open the cart drawer via the **floating cart button at the bottom-right corner** of the Pasar Produk page (visible after signing in), adjust quantities, and click **Checkout**.
6. Open **Riwayat Pesanan** (`/orders`) to monitor your order progress in real time. (Note: unauthenticated visitors are redirected to `/login` when clicking add-to-cart or chat actions.)

### B. For Cooperative Administrators (From Registration to Publishing Products)
1. Open **Register** (`/register`) and select the **Koperasi** (Cooperative) role tab (or sign in with a new Google account and select Cooperative).
2. Enter your cooperative name, contact number (Phone/WhatsApp), password, and select your hierarchical location from Province, Regency/City, District, Village, and street address.
3. Once signed in, open **Dashboard** (`/dashboard`) from the navigation bar.
4. Click **Add Product** (`/add-product`), upload a harvest photo, fill in the name, price, stock, unit, category, and description, then submit.

## 2. How-To Guides

### How to Search and Filter Commodities in the Catalog
1. Open the **Pasar Produk** page (`/products`).
2. Type a commodity name into the search input to filter results immediately.
3. Select a **Category** or **Cooperative Region** filter to narrow listings.
4. Click a product card to open the detail modal showing variety descriptions and available stock.

### How to Contact a Cooperative for Negotiation or Order Coordination
1. **Before buying (from Catalog):** Open **Pasar Produk** (`/products`), click a commodity card to open the product detail modal, and click the **Chat Koperasi** button.
2. **After ordering (from Order History):** Open **Riwayat Pesanan** (`/orders`) and click the **Chat Koperasi** button on the relevant order card.
3. You will be taken directly to the chat room (`/chat`) with that cooperative to ask about harvest schedules, wholesale pricing, or delivery arrangements.
4. Check the red badge on the **Pesan** (chat) icon in the navigation bar and the **green dot** on unread conversations in the chat list. On mobile screens, use the back arrow at the top left of the chat header to return to the conversation list.

### How a Cooperative Edits Stock, Updates, or Deletes Products
1. Open the cooperative **Dashboard** (`/dashboard`) using a **Koperasi** account (Buyer accounts are redirected back to home) with the products tab active.
2. **Editing stock, price, or photo:** Click the edit button on a product card to open `/edit-product/:id` (accessible only to the owning cooperative), update product fields or replace/remove its photo, and save changes.
3. **Deleting a product:** Click the delete button on a product card and confirm in the modal dialog.

### How a Cooperative Processes Incoming Orders
1. Open the cooperative **Dashboard** (`/dashboard`) and review incoming orders.
2. Check order line items, quantities, and buyer contact details.
3. Update the order status as fulfillment progresses: from **Menunggu Konfirmasi** to **Diproses**, then **Dikirim**, and **Selesai** upon delivery (or **Dibatalkan** if canceled).
4. Use the **Chat Buyer** button on the order card whenever delivery coordination is needed.

### How to Update Profiles, Cooperative Address, and Sign Out
1. Open **Profil Saya** (`/profile`) from the profile menu in the navigation bar.
2. Click Edit Profile: **Buyers** can update their full name and phone number, while **Cooperatives** can update their cooperative name and contact number.
3. Cooperatives can enable address editing to re-select their administrative region from Province to Village along with the street address.
4. To sign out, open the profile menu in the navigation bar and click **Keluar** (Logout).

## 3. Reference

### Commodity Categories
* `Sayuran` (Vegetables)
* `Buah-buahan` (Fruits)
* `Rempah-rempah` (Spices)
* `Daging Hewan` (Meat)
* `Produk Olahan` (Processed Products)

### Order Status Definitions
| Status | Buyer Tab Category | Meaning |
| :--- | :--- | :--- |
| **Menunggu Konfirmasi** | Active (`Sedang Berjalan`) | Order has been placed and awaits cooperative confirmation |
| **Diproses** | Active (`Sedang Berjalan`) | Cooperative is preparing and packing the produce |
| **Dikirim** | Active (`Sedang Berjalan`) | Produce is in transit to the buyer |
| **Selesai** | Completed (`Selesai / Dibatalkan`) | Order has been received and completed |
| **Dibatalkan** | Completed (`Selesai / Dibatalkan`) | Order was canceled |

### Main Navigation and Page Map
* **Beranda (`/`):** Platform introduction and role-adaptive quick action buttons.
* **Login (`/login`) & Register (`/register`):** Email/Password authentication, Google Sign-In Hybrid, and cooperative regional registration.
* **Pasar Produk (`/products`):** Public commodity catalog, search, category/region filters, shopping cart, and checkout.
* **Riwayat Pesanan (`/orders`):** Buyer active order tracking and transaction history (this dropdown menu item is shown specifically to **Buyer** accounts).
* **Pesan (`/chat`):** Two-way real-time messaging between buyers and cooperatives.
* **Dashboard (`/dashboard`):** Cooperative panel (for **Koperasi** accounts) for managing products and incoming orders.
* **Add Product (`/add-product`) & Edit Product (`/edit-product/:id`):** Forms for publishing and updating products owned by the cooperative.
* **Profil Saya (`/profile`):** Account details and cooperative regional address settings.

## 4. Explanation

### Why Are Items from Two Cooperatives Split at Checkout?
Each agricultural cooperative operates from its own warehouse, harvest schedule, and delivery arrangement. When you add items from two different cooperatives into one cart and click **Checkout**, AgroBuyer automatically splits them into separate order documents so each cooperative can process and update its shipment status independently.

### How Do Payment, Delivery, and Stock Updates Work?
AgroBuyer v1.0 focuses on catalog transparency, structured order recording, and direct communication. Payment methods and delivery fleets are arranged directly between buyers and cooperatives via **Chat** or the contact numbers recorded on the order. Because checkout does not automatically decrement product stock, cooperative administrators update stock counts manually via **Edit Product** after confirming or completing orders.
