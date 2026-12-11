# Business Requirements Document (BRD) for AgroBuyer

This document defines the business objectives, food supply chain pain points, project scope, stakeholder analysis, and core business requirements for the **AgroBuyer** agricultural commodity marketplace.

## 1. Document Control and Metadata
* **Project Name:** AgroBuyer (Agricultural Commodity Marketplace and Harvest Distribution Platform)
* **Document Version:** 1.0
* **Status:** Approved (Aligned with Production Release)
* **Initial Development Period:** December 19, 2025 to December 22, 2025
* **Production URL:** `https://agrobuyer-c9527.web.app`
* **Source Repository:** `https://github.com/ArthurGvP123/agrobuyer`

## 2. Executive Summary
Conventional agricultural distribution chains in Indonesia rely heavily on multi-layered middlemen. This structure compresses profit margins for farmers and agricultural cooperatives while increasing prices and reducing product freshness for households, restaurants, and market traders.

**AgroBuyer** is a web marketplace platform that connects farmers and cooperative administrators directly with buyers. It provides a transparent fresh commodity catalog, cooperative location mapping across Indonesian administrative regions, a multi-seller shopping cart, structured order tracking, and direct negotiation via real-time P2P chat.

## 3. Business Objectives and Success Metrics
| Objective ID | Business Objective | Success Indicator |
| :--- | :--- | :--- |
| **OBJ-01** | Reduce distribution intermediaries in food trade | Agricultural cooperatives sell harvest produce directly to buyers through a digital catalog |
| **OBJ-02** | Increase price and stock transparency | Every listing displays price per unit/kg, available stock quantity, and cooperative location |
| **OBJ-03** | Facilitate bulk and retail transaction negotiation | Real-time P2P chat channel is available between buyers and cooperative administrators |
| **OBJ-04** | Digitize cooperative order recording | Cooperatives receive structured orders and update fulfillment statuses directly |

## 4. Project Scope

### In-Scope
* Multi-role registration and authentication (`pembeli` and `koperasi`) via Email/Password and Google Sign-In Hybrid.
* Cooperative physical location verification using a cascading Indonesian regional selector (Province, Regency/City, District, Village) and street address.
* Cooperative catalog management (add, edit, delete products, and upload harvest photos to Cloudinary).
* Public catalog browsing, persistent shopping cart (`localStorage`), and checkout that automatically splits orders by seller (*multi-seller split order*).
* Two-way real-time communication between buyers and cooperatives via chat.
* Order history tracking for buyers and incoming order management dashboard for cooperatives.

### Out-of-Scope
* Automated payment gateway integration or escrow accounts.
* Automated third-party logistics API integration for live shipment tracking.
* Native mobile applications (Android/iOS) and product rating/review systems.

## 5. Stakeholder Analysis and RACI Matrix
| Role | Actor Description | Core System Responsibilities |
| :--- | :--- | :--- |
| **Buyer (`pembeli`)** | Households, restaurant owners, market traders | Register account, browse commodities, negotiate via chat, checkout cart, track order status |
| **Cooperative (`koperasi`)** | Cooperative administrators or farmer producer groups | Register with complete regional address, manage catalog prices and stock, respond to chat, process order statuses |
| **Developer & System Owner** | Fullstack WebApp Developer / Product Owner | Maintain Firebase, Cloudinary, and Firebase Hosting production infrastructure |

## 6. Business Requirements
* **BR-01 (Role Separation):** The system must distinguish between Buyer and Cooperative accounts during registration so catalog access, sales dashboards, and profile forms match each role.
* **BR-02 (Producer Location Transparency):** Every Cooperative account must provide a complete administrative location (Province to Village and street address) to build buyer trust and support logistics coordination.
* **BR-03 (Digital Harvest Catalog and Media):** Cooperatives must be able to publish harvest commodities with actual photos, price, unit, category, and stock quantity that can be updated at any time.
* **BR-04 (Multi-Cooperative Structured Ordering):** Buyers must be able to combine items from multiple cooperatives in one cart, with the system splitting orders per cooperative automatically upon checkout.
* **BR-05 (Direct Buyer-Cooperative Communication):** The system must provide direct messaging so buyers and cooperatives can negotiate wholesale prices, confirm harvest schedules, and agree on delivery without intermediaries.

## 7. Business Constraints and Assumptions
* **Payment and Delivery Assumption:** Payment settlement and delivery fleet arrangements are agreed upon directly between buyers and cooperatives through chat or registered contact numbers.
* **External Service Dependencies:** Regional data depends on the public EMSIFA API, media storage depends on Cloudinary, and database/auth services depend on Google Firebase.
* **Connectivity:** Users require active internet access to synchronize catalogs, orders, and real-time chat messages.
