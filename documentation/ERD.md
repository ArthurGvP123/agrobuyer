# Entity-Relationship Diagram (ERD) and Data Dictionary for AgroBuyer

This document defines the **Cloud Firestore (NoSQL)** database schema for **AgroBuyer**, including collection relationships, sub-collections, field structures, data types, and query indexes.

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
| `unit` | `string` | Yes | Sales unit (e.g., kg, ikat, karung, pcs) |
| `category` | `string` | Yes | Product category (e.g., Sayuran, Buah, Beras, Rempah) |
| `description` | `string` | No | Harvest variety and quality description |
| `image` | `string` | No | Cloudinary `secure_url` for the product image |
| `sellerId` | `string` | Yes | Foreign key referencing cooperative `users.uid` |
| `coopName` | `string` | Yes | Denormalized cooperative name for fast catalog rendering |
| `location` | `string` | Yes | Denormalized cooperative location |
| `createdAt` | `string` | Yes | ISO 8601 timestamp string |

### Collection `orders/{orderId}`
Stores transaction records grouped per `sellerId` during checkout.
| Field | Data Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `buyerId` | `string` | Yes | Foreign key referencing buyer `users.uid` |
| `buyerName` | `string` | Yes | Buyer name captured at checkout |
| `buyerPhone` | `string` | Yes | Buyer contact number |
| `sellerId` | `string` | Yes | Foreign key referencing cooperative `users.uid` |
| `sellerName` | `string` | Yes | Cooperative seller name |
| `items` | `array<map>` | Yes | Line items: `{ productId, name, price, qty, unit, image }` |
| `totalAmount` | `number` | Yes | Total order amount in IDR |
| `status` | `string` | Yes | `Menunggu Konfirmasi`, `Diproses`, `Dikirim`, `Selesai`, `Dibatalkan` |
| `createdAt` | `string` | Yes | ISO 8601 timestamp string |

### Collection `chats/{chatId}` and Sub-Collection `messages/{messageId}`
Stores P2P chat rooms and real-time messages.
| Field (`chats`) | Data Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `participants` | `array<string>` | Yes | Array containing exactly 2 UIDs (`[buyerUid, sellerUid]`) |
| `participantDetails` | `map` | Yes | Display name map: `{ [uid]: { name: string } }` |
| `lastMessage` | `map` | Yes | `{ text: string, senderId: string, createdAt: timestamp, isRead: boolean }` |
| `updatedAt` | `timestamp` | Yes | Server timestamp of the latest message |

| Field (`messages`) | Data Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `text` | `string` | Yes | Message text content |
| `senderId` | `string` | Yes | Sender UID |
| `createdAt` | `timestamp` | Yes | Server timestamp when sent |

## 3. Indexes and Primary Query Patterns
* `products`: `where("sellerId", "==", uid)` in `Dashboard.jsx`.
* `orders`: `where("sellerId", "==", uid)` in `Dashboard.jsx` and `where("buyerId", "==", uid)` in `OrderHistory.jsx` (client-side sorting by `createdAt`).
* `chats`: `where("participants", "array-contains", uid)` to list user conversations.
* `chats/{chatId}/messages`: `orderBy("createdAt", "asc")` to render chronological message history.
