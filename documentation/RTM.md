# Requirements Traceability Matrix (RTM) for AgroBuyer

This document maps every business objective (**OBJ**) and business requirement (**BR**) from `BRD.md`, functional requirement (**FR**) from `PRD.md` and `FSD.md`, business process element (**BPMN**), implementation module, and acceptance criteria reference (**User Stories in PRD**).

## 1. End-to-End Traceability Matrix

| Objective & Business ID | Functional ID | Requirement Description | BPMN Element | Implementation Module / File | Acceptance Criteria Ref | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **OBJ-05, BR-01** | **FR-01** | Multi-role email registration and login (Buyer vs Cooperative) | To-Be Process (P1 / K1) | `Login.jsx`, `Register.jsx`, `users` | **US-01** (`PRD.md`) | Implemented |
| **OBJ-05, BR-01, BR-07** | **FR-01** | Google Sign-In Hybrid flow for first-time users | Sub-Process 1 (Google Hybrid Auth) | `Login.jsx`, `Register.jsx`, `users` | **US-01** (`PRD.md`) | Implemented |
| **OBJ-02, BR-02** | **FR-02** | Cascading cooperative regional selector (Province to Village) | Sub-Process 6 (EMSIFA Region Selector) | `Register.jsx`, `Profile.jsx`, EMSIFA API | **US-02** (`PRD.md`) | Implemented |
| **OBJ-01, OBJ-02, BR-03** | **FR-03** | Add new product and upload harvest photo to Cloudinary | Sub-Process 4 (Cloudinary Upload & Product) | `AddProduct.jsx`, `cloudinary.js`, `products` | **US-05** (`PRD.md`) | Implemented |
| **OBJ-01, BR-03** | **FR-03, FR-05** | Edit product (`sellerId` ownership, replace/remove photo) and delete in dashboard | Sub-Process 4 & 5 (Role Guard & Dashboard) | `Dashboard.jsx`, `EditProduct.jsx`, `products` | **US-05** (`PRD.md`) | Implemented |
| **OBJ-02, BR-01, BR-02, BR-03** | **FR-03, FR-08** | Public catalog browsing, search, 5 category/region filters, detail modal, and guest guard | To-Be Process (P2) | `Products.jsx`, `products` | **US-03** (`PRD.md`) | Implemented |
| **OBJ-01, BR-08** | **FR-04** | Persistent shopping cart (`localStorage`) and floating cart button | To-Be Process (P5) | `CartContext.jsx`, `Products.jsx` | **US-04** (`PRD.md`) | Implemented |
| **OBJ-04, BR-04** | **FR-04** | Multi-seller checkout splitting orders per `sellerId` | Sub-Process 2 (Multi-Seller Checkout) | `Products.jsx`, `orders` | **US-04** (`PRD.md`) | Implemented |
| **OBJ-03, BR-05** | **FR-06** | Real-time P2P chat (from catalog, dashboard, or order card), green dot, and navbar badge | Sub-Process 3 (Real-Time P2P Chat) | `Chat.jsx`, `OrderHistory.jsx`, `Navbar.jsx`, `chats/{chatId}/messages` | **US-06, US-07** (`PRD.md`) | Implemented |
| **OBJ-04, OBJ-06, BR-04, BR-06** | **FR-05, FR-07** | Cooperative order status updates and real-time buyer order tracking | Sub-Process 5 (Role Guard & Order Lifecycle) | `Dashboard.jsx`, `OrderHistory.jsx`, `orders` | **US-05, US-07** (`PRD.md`) | Implemented |
| **OBJ-05, BR-01, BR-07** | **FR-09** | Self-service profile/address updates, role-adaptive home, protected nav, and logout | Sub-Process 6 & Home Navigation | `Profile.jsx`, `Home.jsx`, `Navbar.jsx` | **US-08** (`PRD.md`) | Implemented |

## 2. Traceability Coverage Summary
* **Total Business Objectives (`OBJ`):** 6 (`OBJ-01` to `OBJ-06`), all mapped to business requirements and features.
* **Total Business Requirements (`BR`):** 8 (`BR-01` to `BR-08`), 100% covered.
* **Total Functional Requirements (`FR`):** 9 (`FR-01` to `FR-09`), all mapped to code modules and `PRD.md` user stories.
* **Total User Stories (`US`):** 8 (`US-01` to `US-08`), all mapped to actual implementation.
* **Critical BPMN Sub-Process Coverage:** All 6 critical sub-processes (Sub-Processes 1 to 6) are mapped to implementation modules.

### Traceability Caveats (Known Limitations)
* **Route Guard on `/add-product` (`AddProduct.jsx`):** `BR-01` role separation for `/add-product` is enforced only in `Dashboard`/`Navbar` UI menus, while the route guard checks authentication state (`!currentUser`) without verifying `role === 'koperasi'`.
* **Checkout Stock Deduction & `toggleSelection`:** Per `BRD.md` v1.0 scope and `FSD.md` limitations, `BR-04` (`Products.jsx`) does not auto-deduct product stock at checkout, and `toggleSelection` in `CartContext.jsx` is not wired to the cart drawer UI.
