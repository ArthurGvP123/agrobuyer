# Requirements Traceability Matrix (RTM) for AgroBuyer

This document maps every business requirement (**BRD**), functional requirement (**PRD/FSD**), business process element (**BPMN**), implementation module, and acceptance criteria reference (**User Stories in PRD**).

## 1. End-to-End Traceability Matrix

| Business ID | Functional ID | Requirement Description | BPMN Element | Implementation Module / File | Acceptance Criteria Ref | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BR-01** | **FR-01** | Multi-role email registration and login (Buyer vs Cooperative) | Auth Sub-Process | `Login.jsx`, `Register.jsx`, `users` | **US-01** (`PRD.md`) | Implemented |
| **BR-01** | **FR-01** | Google Sign-In Hybrid flow for first-time users | Google Hybrid Auth Sub-Process | `Login.jsx`, `Register.jsx`, `users` | **US-01** (`PRD.md`) | Implemented |
| **BR-02** | **FR-02** | Cascading cooperative regional selector (Province to Village) | K1 (Register and Select Region) | `Register.jsx`, `Profile.jsx`, EMSIFA API | **US-02** (`PRD.md`) | Implemented |
| **BR-03** | **FR-03** | Add new product and upload harvest photo to Cloudinary | K2 (Add Product and Upload Photo) | `AddProduct.jsx`, `cloudinary.js`, `products` | **US-05** (`PRD.md`) | Implemented |
| **BR-03** | **FR-05** | Edit and delete products from the cooperative dashboard | S2 (Manage Product Catalog) | `Dashboard.jsx`, `EditProduct.jsx`, `products` | **US-05** (`PRD.md`) | Implemented |
| **BR-03** | **FR-03** | Public product catalog browsing for buyers | P2 (Browse Product Catalog) | `Products.jsx`, `products` | **US-03** (`PRD.md`) | Implemented |
| **BR-04** | **FR-04** | Persistent shopping cart (`localStorage`) | P5 (Add to Cart) | `CartContext.jsx`, `Products.jsx` | **US-04** (`PRD.md`) | Implemented |
| **BR-04** | **FR-04** | Multi-seller checkout splitting orders per `sellerId` | S3 (Group Checkout) | `Products.jsx`, `orders` | **US-04** (`PRD.md`) | Implemented |
| **BR-05** | **FR-06** | Real-time P2P buyer-cooperative chat with read indicators | P4 / S4 (Real-Time Chat) | `Chat.jsx`, `chats/{chatId}/messages` | **US-06** (`PRD.md`) | Implemented |
| **BR-01, BR-04** | **FR-05, FR-07** | Cooperative order status updates and buyer order tracking | K8 / P7 (Update and Track Order) | `Dashboard.jsx`, `OrderHistory.jsx`, `orders` | **US-05, US-07** (`PRD.md`) | Implemented |

## 2. Traceability Coverage Summary
* **Total Business Requirements (`BR`):** 5 (`BR-01` to `BR-05`), 100% covered.
* **Total Functional Requirements (`FR`):** 7 (`FR-01` to `FR-07`), all mapped to code modules and `PRD.md` user stories.
* **Total User Stories (`US`):** 7 (`US-01` to `US-07`), all mapped to actual implementation.
