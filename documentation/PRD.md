# Product Requirements Document (PRD) for AgroBuyer

This document defines the product vision, user personas, user stories, functional requirements, and non-functional standards for the **AgroBuyer** web application.

## 1. Document Information
* **Product Name:** AgroBuyer
* **Release Version:** 1.0 (Production Live)
* **Core Tech Stack:** React 19, Vite 7, React Router DOM v7, Tailwind CSS v4, Framer Motion, Firebase v12 (Auth, Cloud Firestore, Hosting), Cloudinary, EMSIFA Region API
* **Related Documents:** `(ENG) BRD.md`, `(ENG) FSD.md`, `(ENG) Product_Roadmap.md`, `(ENG) RTM.md`

## 2. Background and Problem Statement
Farmers and agricultural cooperatives often struggle to reach end buyers directly due to limited digital sales channels. At the same time, household and culinary business buyers lack transparent visibility into fresh harvest availability and cooperative locations. AgroBuyer solves this gap through a lightweight, responsive, real-time marketplace interface.

## 3. User Personas
* **Persona 1 (Household / Restaurant Buyer):** Needs fresh food commodities (vegetables, fruits, rice, spices) with transparent pricing, clear cooperative origin, and a direct way to ask questions before purchasing.
* **Persona 2 (Agricultural Cooperative Administrator / Seller):** Needs a straightforward dashboard to upload harvest photos, update prices and stock, reply to buyer inquiries, and update incoming order statuses.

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

### US-03: Commodity Catalog Browsing
As a buyer, I want to view listed agricultural products with price, stock, unit, cooperative name, and location so I can choose the right produce.
* The catalog displays all commodities from the `products` collection.
* Each product card provides an Add to Cart button and a direct Chat button to contact the cooperative.

### US-04: Shopping Cart and Checkout
As a buyer, I want to add multiple products to my cart, adjust quantities, and check out so my orders are recorded for the respective cooperatives.
* The cart persists in `localStorage` (`agroCart`) across page reloads.
* Upon checkout, the system groups items by `sellerId` and creates a separate order document for each cooperative with an initial status of `Menunggu Konfirmasi`.

### US-05: Cooperative Product and Order Management
As a cooperative administrator, I want to add, edit, and delete products as well as update incoming order statuses so sales operations stay organized.
* Cooperatives can upload product images to Cloudinary with an instant preview before saving.
* Cooperatives can update incoming order statuses on the dashboard (`Diproses`, `Dikirim`, `Selesai`, `Dibatalkan`).

### US-06: Real-Time P2P Chat
As a buyer or cooperative, I want to communicate in real time inside a chat room so we can negotiate prices or confirm delivery details.
* Messages are stored in `chats/{chatId}/messages` and appear immediately via `onSnapshot`.
* The conversation list displays `lastMessage` previews and unread indicators (`isRead`).

### US-07: Buyer Order History Tracking
As a buyer, I want to view active and completed orders so I can track the fulfillment progress of my purchases.
* The order history page separates `active` (`Menunggu Konfirmasi`, `Diproses`, `Dikirim`) and `completed` (`Selesai`, `Dibatalkan`) tabs.

## 5. Prioritized Functional Requirements (MoSCoW)
| ID | Requirement Name | Priority | Business Source |
| :--- | :--- | :--- | :--- |
| **FR-01** | Email/Password Authentication & Google Sign-In Hybrid | Must Have | BR-01 |
| **FR-02** | Cascading Cooperative Region Selector (EMSIFA) | Must Have | BR-02 |
| **FR-03** | Product Catalog & Cloudinary Image Upload | Must Have | BR-03 |
| **FR-04** | Persistent Shopping Cart & Multi-Seller Checkout | Must Have | BR-04 |
| **FR-05** | Cooperative Inventory & Order Management Dashboard | Must Have | BR-03, BR-04 |
| **FR-06** | Real-Time P2P Chat System (Firestore Sub-collection) | Must Have | BR-05 |
| **FR-07** | Buyer Order History & Profile Updates | Should Have | BR-01, BR-04 |

## 6. Non-Functional Requirements (NFR)
* **Frontend Performance:** Built as a Single Page Application (SPA) with Vite and React 19 for fast client-side route transitions.
* **Responsiveness:** All pages (including two-panel layouts on Login, Register, and Chat) adapt cleanly to desktop and mobile viewports.
* **Configuration Security:** All Firebase and Cloudinary keys are loaded via `VITE_*` environment variables without hardcoding secrets in the repository.
* **Hosting Availability:** Deployed on Firebase Hosting with automatic HTTPS.
