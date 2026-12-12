# Business Process Model (BPMN) for AgroBuyer

This document compares the food commodity distribution workflow before system implementation (**As-Is**) and after adopting the **AgroBuyer** platform (**To-Be**), and maps six critical sub-processes within the system.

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
With AgroBuyer, cooperatives connect directly with buyers in a single integrated digital flow featuring catalog search/filters, manual stock updates, unread chat notifications, and order tracking.

```mermaid
flowchart TD
    subgraph Cooperative ["Cooperative Admin (Seller)"]
        K1["Register Account and Manage Regional Profile (EMSIFA)"] --> K2["Manage Products (Add / Edit Stock / Delete) and Photos (Cloudinary)"]
        K2 --> K7["Receive Orders and Reply to Chat"]
        K7 --> K8["Update Status (Diproses / Dikirim / Selesai / Dibatalkan)"]
    end

    subgraph System ["AgroBuyer System (React + Firebase)"]
        S1["Save and Update Profile in Firestore (users)"]
        S2["Publish and Update Product Catalog (products)"]
        S3["Group Checkout by SellerId (orders)"]
        S4["Sync Real-Time Messages (chats) and Navbar Badge"]
    end

    subgraph Buyer ["Buyer (Consumer / Restaurant / Trader)"]
        P1["Register / Login (Email or Google Hybrid)"] --> P2["Search, Filter (Category / Region), and Open Detail Modal"]
        P2 --> P3{"Need Negotiation?"}
        P3 -- "Yes" --> P4["Open Real-Time Chat with Cooperative"]
        P4 --> P5["Add to Persistent Cart (CartContext)"]
        P3 -- "No" --> P5
        P5 --> P6["Checkout Order"]
        P6 --> P7["Track Order Status and Chat Cooperative (/orders)"]
    end

    K1 --> S1
    P1 --> S1
    K2 --> S2
    S2 --> P2
    P4 <--> S4
    P7 -. "Chat from Order Card" .-> P4
    S4 <--> K7
    P6 --> S3
    S3 --> K7
    K8 --> P7
```

## 3. Critical Sub-Process 1: Google Hybrid Authentication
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

## 4. Critical Sub-Process 2: Multi-Seller Split Order Checkout
The diagram below maps how a shopping cart containing items from multiple cooperatives is split into separate order documents at checkout (`Products.jsx`).

```mermaid
flowchart TD
    C1["Buyer Clicks Checkout in Cart"] --> C2{"Is auth.currentUser Active?"}
    C2 -- "No" --> CLogin["Redirect to Login Page"]
    C2 -- "Yes" --> C3["Fetch Buyer Profile from users/{uid}"]
    C3 --> C4{"Profile Exists?"}
    C4 -- "Yes" --> C5["Use username and noTelepon"]
    C4 -- "No" --> C6["Fallback to Email and '-'"]
    C5 --> C7["Group Items by sellerId and Sum totalAmount"]
    C6 --> C7
    C7 --> C8["Write Order Documents in Parallel via Promise.all (orders)"]
    C8 --> C9{"All Orders Saved Successfully?"}
    C9 -- "Yes" --> C10["Clear CartContext Items and Show Success Modal"]
    C9 -- "No" --> C11["Catch Error and Display Alert"]
```

## 5. Critical Sub-Process 3: Real-Time P2P Chat Initialization and Sync
The diagram below maps direct chat entry points (from the Product Detail Modal, Buyer Order History, or Cooperative Dashboard), message persistence across `chats` and `messages`, and `Navbar.jsx` unread badge synchronization.

```mermaid
flowchart TD
    M0["Chat Trigger (Product Modal / OrderHistory / Dashboard)"] --> M1["Open /chat with targetUserId and targetName"]
    M1 --> M2{"Does chats/{chatId} Exist?"}
    M2 -- "No" --> M3["Create New chats Document via setDoc"]
    M2 -- "Yes" --> M4["Merge Latest participantDetails"]
    M3 --> M5["Attach onSnapshot Listener on messages Sub-Collection"]
    M4 --> M5
    M5 --> M6{"Is lastMessage Unread and Sent by Partner?"}
    M6 -- "Yes" --> M7["Update lastMessage.isRead = true and Sync Navbar Badge"]
    M6 -- "No" --> M8["Ready to Send Messages"]
    M7 --> M8
    M8 --> M9["User Submits New Message"]
    M9 --> M10["addDoc to chats/{chatId}/messages"]
    M10 --> M11["setDoc (merge) lastMessage and updatedAt on chats/{chatId}"]
```

## 6. Critical Sub-Process 4: Cloudinary Media Upload and Product Publishing / Editing
The diagram below maps both product creation (`AddProduct.jsx`) and product editing (`EditProduct.jsx`), including `sellerId` ownership verification, optional photo removal, and sequential Cloudinary upload prior to Cloud Firestore persistence.

```mermaid
flowchart TD
    U0{"Create or Edit Mode?"} -- "Edit (/edit-product/:id)" --> UOwn{"Document Exists and sellerId == user.uid?"}
    UOwn -- "No" --> UDeny["Show Alert and Redirect to /dashboard"]
    UOwn -- "Yes" --> U1["Cooperative Submits Product Form"]
    U0 -- "Add (/add-product)" --> U1
    U1 --> U2{"Required Fields (Name, Price, Stock) Filled?"}
    U2 -- "No" --> U3["Show Validation Alert and Abort"]
    U2 -- "Yes" --> U4{"New Image File Selected?"}
    U4 -- "Yes" --> U5["Call uploadToCloudinary (POST multipart/form-data)"]
    U5 --> U6{"Cloudinary Upload Succeeded with secure_url?"}
    U6 -- "No" --> U7["Throw Error and Abort Firestore Write"]
    U6 -- "Yes" --> U8["Save / Update Document in products (Firestore)"]
    U4 -- "No" --> UClear{"Photo Removed During Edit?"}
    UClear -- "Yes" --> UEmpty["Set image = '' and Save (updatedAt)"]
    UClear -- "No" --> U8
    UEmpty --> U9["Show Success Modal"]
    U8 --> U9
```

## 7. Critical Sub-Process 5: Role-Based Access Guard and Order Lifecycle
The diagram below maps route protection for the cooperative dashboard (`/dashboard`) and real-time order status synchronization between cooperatives and buyers (`Dashboard.jsx` & `OrderHistory.jsx`).

```mermaid
flowchart TD
    D1["User Opens /dashboard"] --> D2{"Is onAuthStateChanged Session Active?"}
    D2 -- "No" --> DLogin["Redirect to /login"]
    D2 -- "Yes" --> D3["Fetch users/{uid} Document"]
    D3 --> D4{"Is role == koperasi?"}
    D4 -- "No" --> DReject["Show Alert and Redirect to /"]
    D4 -- "Yes" --> D5["Load Cooperative Products and Incoming Orders (sellerId)"]
    D5 --> D6["Cooperative Updates Status (Diproses / Dikirim / Selesai / Dibatalkan)"]
    D6 --> D7["updateDoc on orders/{orderId}"]
    D7 --> D8["Buyer OrderHistory.jsx onSnapshot Listener"]
    D8 --> D9{"Is Status Selesai or Dibatalkan?"}
    D9 -- "Yes" --> D10["Move Order Card to Completed Tab"]
    D9 -- "No" --> D11["Keep Order Card in Active Tab"]
```

## 8. Critical Sub-Process 6: Cascading Regional Selector and Address Update
The diagram below maps sequential EMSIFA API calls during `Register.jsx` and conditional cooperative profile/address updates (`isEditingAddress`) in `Profile.jsx`.

```mermaid
flowchart TD
    R0{"Action Source (Register vs Profile)?"} -- "Cooperative Profile" --> RMode{"Is Address Edit Mode (isEditingAddress) Enabled?"}
    RMode -- "No" --> RBasic["Update Only namaKoperasi and kontak in users/{uid}"]
    RMode -- "Yes" --> R2["GET /provinces.json (EMSIFA)"]
    R0 -- "Cooperative Register" --> R2
    R2 --> R3["Select Province -> Reset Lower Levels and GET /regencies/{id}.json"]
    R3 --> R4["Select Regency -> Reset Lower Levels and GET /districts/{id}.json"]
    R4 --> R5["Select District -> Reset Village and GET /villages/{id}.json"]
    R5 --> R6["Select Village and Enter Street Address"]
    R6 --> R7{"Are Region and Street Fields Complete?"}
    R7 -- "No" --> R8["Show Alert and Abort Save"]
    R7 -- "Yes" --> R9["Concatenate lokasi String and Save to users/{uid}"]
```

## 9. Process Improvement Summary (As-Is to To-Be)
| Process Dimension | As-Is State | To-Be State (AgroBuyer) |
| :--- | :--- | :--- |
| **Cooperative Market Access** | Limited to local middlemen | Direct access to household, restaurant, and trader buyers |
| **Commodity Search & Discovery** | Manual market visits or word-of-mouth price checks | Instant keyword search, 5 food category filters, and cooperative region filtering |
| **Location Verification** | Unstructured or undocumented | Mapped down to village level via the EMSIFA API |
| **Price Negotiation** | Manual and untracked | Real-time P2P chat with persistent message history and navbar unread badge |
| **Order Recording** | Paper notes or scattered messages | Structured `orders` documents with automatic multi-seller splitting |
| **Buyer Fulfillment Transparency** | Repeated manual delivery inquiries without certainty | Real-time order status tracking (`Menunggu Konfirmasi` to `Selesai`) across active/completed tabs |
| **Onboarding & Profile Management** | Slow manual sign-ups and static records | Quick *Google Sign-In Hybrid* onboarding and self-service profile/address updates |
