# Entity-Relationship Diagram (ERD) and Data Dictionary for AgroBuyer

This document defines the **Cloud Firestore (NoSQL)** database schema and client local storage structure for **AgroBuyer**, including collection relationships, sub-collections, field structures, data types, denormalization behavior, and query indexes.

## 1. Firestore Collection Relationship Diagram
```mermaid
erDiagram
    USERS ||--o{ PRODUCTS : "sells (sellerId)"
    USERS ||--o{ ORDERS : "buys (buyerId)"
    USERS ||--o{ ORDERS : "receives (sellerId)"
    USERS ||--o{ CHATS : "participates (participants)"
    CHATS ||--|{ MESSAGES : "contains sub-collection"
    PRODUCTS ||--o{ ORDERS : "referenced in (items.productId)"

    USERS {
        string uid PK
        string email
        string role "pembeli | koperasi"
        string registerMethod "email_manual | google_hybrid"
        timestamp createdAt
        string username "buyer only"
        string noTelepon "buyer only"
        string namaKoperasi "cooperative only"
        string lokasi "cooperative only"
        string kontak "cooperative only"
    }

    PRODUCTS {
        string id PK
        string sellerId FK
        string name
        number price
        number stock
        string unit
        string category
        string description
        string image
        string coopName
        string location
        string createdAt
        string updatedAt "optional on edit"
    }

    ORDERS {
        string id PK
        string buyerId FK
        string buyerName
        string buyerPhone
        string sellerId FK
        string sellerName
        array items
        number totalAmount
        string status "Menunggu Konfirmasi | Diproses | Dikirim | Selesai | Dibatalkan"
        string createdAt
    }

    CHATS {
        string chatId PK
        string id "copy of chatId"
        array participants
        map participantDetails
        map lastMessage
        timestamp updatedAt
    }

    MESSAGES {
        string messageId PK
        string senderId FK
        string text
        timestamp createdAt
    }
```

## 2. Data Dictionary

### Collection `users/{uid}`
Stores account profiles for both roles (`pembeli` and `koperasi`). Document IDs match the Firebase Authentication `uid`.

| Field | Data Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `uid` | `string` | Yes | Primary key, identical to Firebase Auth UID |
| `email` | `string` | Yes | Registered email address |
| `role` | `string` | Yes | Valid values: `pembeli` or `koperasi` |
| `registerMethod` | `string` | Yes | Valid values: `email_manual` or `google_hybrid` |
| `createdAt` | `timestamp` | Yes | Account creation timestamp |
| `username` | `string` | Conditional | Buyer full name (required when `role == pembeli`) |
| `noTelepon` | `string` | Conditional | Buyer phone number (required when `role == pembeli`) |
| `namaKoperasi` | `string` | Conditional | Cooperative name (required when `role == koperasi`) |
| `lokasi` | `string` | Conditional | Full address from street to province (required when `role == koperasi`) |
| `kontak` | `string` | Conditional | Cooperative phone/WhatsApp number (required when `role == koperasi`) |

### Collection `products/{productId}`
Stores agricultural commodities published by cooperatives.

| Field | Data Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string` | Yes | Commodity name (e.g., Beras Organik Cianjur) |
| `price` | `number` | Yes | Unit price in IDR |
| `stock` | `number` | Yes | Available stock quantity |
| `unit` | `string` | Yes | Sales unit (defaults to `kg`, or ikat, karung, pcs) |
| `category` | `string` | Yes | Valid values: `Sayuran`, `Buah-buahan`, `Rempah-rempah`, `Daging Hewan`, `Produk Olahan` |
| `description` | `string` | No | Harvest variety and quality description |
| `image` | `string` | No | Cloudinary `secure_url` for the product image (or `''` if removed) |
| `sellerId` | `string` | Yes | Foreign key referencing cooperative `users.uid` |
| `coopName` | `string` | Yes | Denormalized cooperative name for fast catalog rendering |
| `location` | `string` | Yes | Denormalized cooperative location |
| `createdAt` | `string` | Yes | Creation timestamp in ISO 8601 format |
| `updatedAt` | `string` | No | Last update timestamp in ISO 8601 format (written on edit in `EditProduct.jsx`) |

### Collection `orders/{orderId}`
Stores transaction records grouped per `sellerId` during checkout.

| Field | Data Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `buyerId` | `string` | Yes | Foreign key referencing buyer `users.uid` |
| `buyerName` | `string` | Yes | Buyer name captured at checkout (falls back to email if profile is missing) |
| `buyerPhone` | `string` | Yes | Buyer contact number (falls back to `'-'`) |
| `sellerId` | `string` | Yes | Foreign key referencing cooperative `users.uid` |
| `sellerName` | `string` | Yes | Cooperative seller name |
| `items` | `array<map>` | Yes | Snapshot line items: `{ productId, name, price, qty, unit, image }` |
| `totalAmount` | `number` | Yes | Total order amount in IDR |
| `status` | `string` | Yes | `Menunggu Konfirmasi`, `Diproses`, `Dikirim`, `Selesai`, `Dibatalkan` |
| `createdAt` | `string` | Yes | Timestamp in ISO 8601 format |

### Collection `chats/{chatId}` and Sub-Collection `messages/{messageId}`
Stores P2P chat rooms and real-time messages. Each `chatId` is deterministically generated from the two sorted UIDs: `[uidA, uidB].sort().join("_")`.

**Parent Document (`chats/{chatId}`):**

| Field (`chats`) | Data Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | No | Copy of `chatId` stored when a new conversation document is initialized |
| `participants` | `array<string>` | Yes | Array containing exactly 2 UIDs (`[uidA, uidB]`) |
| `participantDetails` | `map` | Yes | Display name map: `{ [uid]: { name: string } }` |
| `lastMessage` | `map` | Yes | `{ text: string, senderId: string, createdAt: timestamp, isRead: boolean }` (initial state: `senderId: "system"`, `text: "Memulai percakapan..."`, `isRead: true`) |
| `updatedAt` | `timestamp` | Yes | Server timestamp of the latest message |

**Sub-Collection (`chats/{chatId}/messages/{messageId}`):**

| Field (`messages`) | Data Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `text` | `string` | Yes | Message text content |
| `senderId` | `string` | Yes | Sender UID |
| `createdAt` | `timestamp` | Yes | Server timestamp when sent |

### Client Local Storage (`localStorage` Key: `agroCart`)
Stores the browser-persisted shopping cart snapshot managed by `CartContext.jsx` prior to checkout (`BR-08`).

| Item Property | Data Type | Description |
| :--- | :--- | :--- |
| `id`, `sellerId` | `string` | Product ID and cooperative seller UID |
| `name`, `unit`, `category`, `image`, `coopName`, `location` | `string` | Product metadata snapshot when added to cart |
| `price`, `stock`, `qty` | `number` | Unit price, snapshot stock, and cart quantity (minimum 1) |
| `selected` | `boolean` | Selection flag (defaults to `true`, currently not wired to checkout UI checkboxes) |

### NoSQL Denormalization Notes
* Denormalized fields such as `coopName` and `location` on `products`, as well as `buyerName`, `buyerPhone`, `sellerName`, and `items` on `orders`, are point-in-time snapshots. Updating a profile in `users` (`Profile.jsx`) or editing/deleting a product (`EditProduct.jsx`, `Dashboard.jsx`) does not automatically propagate to existing records.

## 3. Indexes and Primary Query Patterns
* `products`: `where("sellerId", "==", uid)` in `Dashboard.jsx` (automatic single-field index).
* `orders`: `where("sellerId", "==", uid)` in `Dashboard.jsx` and `where("buyerId", "==", uid)` in `OrderHistory.jsx` (client-side sorting by `createdAt`).
* `chats` (`Navbar.jsx` pattern): `where("participants", "array-contains", uid)` to calculate the `unreadCount` badge.
* `chats` (`Chat.jsx` pattern, **Requires Composite Index**): `where("participants", "array-contains", uid)` combined with `orderBy("updatedAt", "desc")` requires a **Composite Index** in Cloud Firestore (`participants`: Arrays, `updatedAt`: Descending).
* `chats/{chatId}/messages`: `orderBy("createdAt", "asc")` to render chronological message history.
