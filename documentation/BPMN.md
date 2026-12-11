# Business Process Model (BPMN) for AgroBuyer

This document compares the food commodity distribution workflow before system implementation (**As-Is**) and after adopting the **AgroBuyer** platform (**To-Be**).

## 1. As-Is Process (Conventional Distribution)
In the conventional workflow, farmers or cooperatives sell harvest produce through multi-layered intermediaries before reaching end buyers. Pricing, stock availability, and harvest origin remain opaque.

```mermaid
flowchart LR
    A["Farmer / Cooperative Harvests Produce"] --> B["Sell to Local Middleman"]
    B --> C["Distribute to Wholesalers"]
    C --> D["Central Market / Retailers"]
    D --> E["Buyer (Households / Restaurants)"]
    E -. "Higher Prices and Lower Freshness" .-> A
```

### Key As-Is Bottlenecks
* **Compressed Margins:** Farm-gate prices remain low due to multiple intermediary markups.
* **Opaque Information:** Buyers lack visibility into real-time stock and exact harvest locations.
* **Slow Negotiation:** Bulk price or harvest schedule discussions require in-person visits or intermediaries.

## 2. To-Be Process (End-to-End AgroBuyer Workflow)
With AgroBuyer, cooperatives connect directly with buyers in a single integrated digital flow.

```mermaid
flowchart TD
    subgraph Cooperative ["Cooperative Admin (Seller)"]
        K1["Register Account and Select Region (EMSIFA)"] --> K2["Add Product and Upload Photo (Cloudinary)"]
        K2 --> K7["Receive Orders and Reply to Chat"]
        K7 --> K8["Update Status (Diproses / Dikirim / Selesai)"]
    end

    subgraph System ["AgroBuyer System (React + Firebase)"]
        S1["Save Profile and Location in Firestore (users)"]
        S2["Publish Product Catalog (products)"]
        S3["Group Checkout by SellerId (orders)"]
        S4["Sync Real-Time Messages (chats)"]
    end

    subgraph Buyer ["Buyer (Consumer / Restaurant)"]
        P1["Register / Login (Email or Google Hybrid)"] --> P2["Browse Product Catalog"]
        P2 --> P3{"Need Negotiation?"}
        P3 -- "Yes" --> P4["Open Real-Time Chat with Cooperative"]
        P4 --> P5["Add Product to Cart (CartContext)"]
        P3 -- "No" --> P5
        P5 --> P6["Checkout Order"]
        P6 --> P7["Track Status in Order History"]
    end

    K1 --> S1
    K2 --> S2
    S2 --> P2
    P4 <--> S4
    S4 <--> K7
    P6 --> S3
    S3 --> K7
    K8 --> P7
```

## 3. Critical Sub-Process: Google Hybrid Authentication
The diagram below maps the decision flow when a user signs in with a Google account.

```mermaid
flowchart TD
    Start["User Clicks Sign in with Google"] --> Auth["Firebase Auth signInWithPopup"]
    Auth --> CheckDB{"Does UID Document Exist in users Collection?"}
    CheckDB -- "Yes" --> Home["Redirect to Home Page"]
    CheckDB -- "No" --> Reg["Redirect to Register Page (Google Hybrid Mode)"]
    Reg --> Role{"Select Role"}
    Role -- "Buyer" --> FillBuyer["Enter Name, Phone Number, Password"]
    Role -- "Cooperative" --> FillCoop["Enter Cooperative Name, Contact, EMSIFA Region, Street, Password"]
    FillBuyer --> Save["updatePassword + setDoc to users"]
    FillCoop --> Save
    Save --> Home
```

## 4. Process Improvement Summary (As-Is to To-Be)
| Process Dimension | As-Is State | To-Be State (AgroBuyer) |
| :--- | :--- | :--- |
| **Cooperative Market Access** | Limited to local middlemen | Direct access to household, restaurant, and trader buyers |
| **Location Verification** | Unstructured or undocumented | Mapped down to village level via the EMSIFA API |
| **Price Negotiation** | Manual and untracked | Real-time P2P chat with persistent message history |
| **Order Recording** | Paper notes or scattered messages | Structured `orders` documents with status tracking |
