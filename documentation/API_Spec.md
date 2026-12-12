# API and Service Integration Specification for AgroBuyer

This document defines the external REST API integration contracts (**Cloudinary** and **EMSIFA Region API**) as well as the **Firebase Authentication** and **Cloud Firestore** operation contracts used by **AgroBuyer**.

## 1. External REST API Integrations

### A. Cloudinary Image Upload API
Used in `src/utils/cloudinary.js` to upload harvest commodity photos directly from the browser via an *unsigned upload preset*.
* **Endpoint:** `POST https://api.cloudinary.com/v1_1/{CLOUD_NAME}/image/upload`
* **Content-Type:** `multipart/form-data`
* **Environment Variables:** `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`

#### Request Body (FormData)
| Parameter | Type | Required | Value / Description |
| :--- | :--- | :--- | :--- |
| `file` | `File` | Yes | Image file selected by the user |
| `upload_preset` | `string` | Yes | Value from `VITE_CLOUDINARY_UPLOAD_PRESET` |
| `folder` | `string` | Yes | `"agrobuyer"` |

#### Success Response (`200 OK`)
```json
{
  "secure_url": "https://res.cloudinary.com/<cloud_name>/image/upload/v1700000000/agrobuyer/sample.jpg",
  "public_id": "agrobuyer/sample"
}
```
* **Application Mapping:** `uploadToCloudinary(file)` returns `{ url: data.secure_url, publicId: data.public_id }`.

#### Error Responses (Non-200 & Client Validation)
| Condition / HTTP Status | Common Cause | Application Behavior (`src/utils/cloudinary.js`) |
| :--- | :--- | :--- |
| **Empty File Guard** | `file` argument is `null` or `undefined` | Returns `null` immediately before checking env or calling `fetch` |
| **Client Pre-Check** | Missing `VITE_CLOUDINARY_CLOUD_NAME` or `VITE_CLOUDINARY_UPLOAD_PRESET` | Throws `Error("Missing Cloudinary Configuration")` before sending `fetch` |
| **`400 Bad Request`** | Invalid or non-unsigned upload preset, missing file, or unsupported image format | Caught by `if (!response.ok)`, throws `Error("Upload gagal: " + response.statusText)` |
| **`401 Unauthorized`** | Cloud name or upload preset rejected by Cloudinary | Caught by `if (!response.ok)`, throws error and aborts product save |
| **`413 Payload Too Large`** | Image file size exceeds upload limit | Caught by `if (!response.ok)`, triggers alert in `AddProduct.jsx` / `EditProduct.jsx` |
| **`5xx Server Error`** | Temporary Cloudinary server issue | Caught by `if (!response.ok)`, aborts Firestore write |
| **`200 OK` (Missing URL)** | Request succeeded but `secure_url` is absent | Throws `Error("Gagal mendapatkan URL gambar dari respon Cloudinary")` |

### B. Indonesia Region API (EMSIFA)
Used in `Register.jsx` and `Profile.jsx` to populate cascading regional dropdowns for cooperative addresses.
* **Base URL:** `https://www.emsifa.com/api-wilayah-indonesia/api`
* **Authentication:** None required (public API).

| Endpoint | Method | Path Parameter | Purpose |
| :--- | :--- | :--- | :--- |
| `/provinces.json` | `GET` | None | Fetch all Indonesian provinces |
| `/regencies/{provinceId}.json` | `GET` | `provinceId` | Fetch regencies/cities for a province |
| `/districts/{regencyId}.json` | `GET` | `regencyId` | Fetch districts for a regency/city |
| `/villages/{districtId}.json` | `GET` | `districtId` | Fetch villages for a district |

#### Sample Response (`200 OK`)
```json
[
  {
    "id": "32",
    "name": "JAWA BARAT"
  },
  {
    "id": "33",
    "name": "JAWA TENGAH"
  }
]
```

#### Error Responses (Non-200 & Implementation Notes)
* **`404 Not Found`:** Occurs when `{provinceId}`, `{regencyId}`, or `{districtId}` is invalid.
* **`5xx` / Network Timeout:** Occurs when the public `emsifa.com` server is unreachable.
* **Actual Implementation Note:** In `Register.jsx` and `Profile.jsx`, `fetch` calls chain `.then(res => res.json())` directly without an `if (!res.ok)` check or `.catch()` handler. Consequently, non-200 or non-JSON responses fail silently without displaying a dedicated UI error message.

## 2. Firebase Authentication Contract
Initialized in `src/firebase/firebase.js` using `VITE_API_KEY`, `VITE_AUTH_DOMAIN`, `VITE_PROJECT_ID`, `VITE_STORAGE_BUCKET`, `VITE_MESSAGING_SENDER_ID`, and `VITE_APP_ID`.

| Operation | SDK Method | Input | Behavior / Result |
| :--- | :--- | :--- | :--- |
| Observe Auth State | `onAuthStateChanged` | `auth`, callback | Monitors active session in `Home`, `Navbar`, `Profile`, `Dashboard`, `AddProduct`, `EditProduct`, `OrderHistory`, and `Chat` |
| Email Login | `signInWithEmailAndPassword` | `email`, `password` | Authenticates session and navigates to `/` |
| Google Login | `signInWithPopup` | `googleProvider` | Checks `users/{uid}`; redirects to `/register` if profile is missing |
| Email Register | `createUserWithEmailAndPassword` | `email`, `password` | Creates Auth user and writes profile to `users/{uid}` |
| Complete Google Hybrid | `updatePassword` | `currentUser`, `password` | Attaches a password to a newly registered Google account |
| Sign Out | `signOut` | `auth` | Clears active session in `Navbar.jsx` and redirects to `/login` |

## 3. Cloud Firestore Operation Contract (CRUD & Real-Time)

| Collection / Path | Operation | Source Module | Description |
| :--- | :--- | :--- | :--- |
| `users/{uid}` | `getDoc` / `setDoc` / `updateDoc` | `Home`, `Navbar`, `Login`, `Register`, `Profile`, `Dashboard`, `AddProduct` | Read user role/profile, save new profile, update profile/address |
| `products` | `getDocs` | `Products.jsx` | Fetch all products for the public catalog |
| `products` | `query(where sellerId)` | `Dashboard.jsx` | Fetch products owned by the logged-in cooperative |
| `products` | `addDoc` | `AddProduct.jsx` | Create a new product document with Cloudinary image URL |
| `products/{id}` | `getDoc` / `updateDoc` / `deleteDoc` | `EditProduct.jsx`, `Dashboard.jsx` | Read, update price/stock/details, and delete product |
| `orders` | `addDoc` | `Products.jsx` | Create order documents grouped per `sellerId` with status `Menunggu Konfirmasi` |
| `orders` | `query(where buyerId)` (`onSnapshot`) | `OrderHistory.jsx` | Listen to buyer orders in real time |
| `orders` | `query(where sellerId)` | `Dashboard.jsx` | Fetch incoming orders for the cooperative |
| `orders/{id}` | `updateDoc` | `Dashboard.jsx` | Update order `status` (`Diproses`, `Dikirim`, `Selesai`, `Dibatalkan`) |
| `chats` | `query(where participants)` (`onSnapshot`) | `Chat.jsx`, `Navbar.jsx` | Listen to conversation list ordered by `updatedAt desc` (`Chat.jsx`) and count `unreadCount` badge (`Navbar.jsx`) |
| `chats/{chatId}` | `getDoc` / `setDoc` / `updateDoc` | `Chat.jsx` | Initialize chat room, update `lastMessage`, and mark `isRead: true` |
| `chats/{chatId}/messages` | `onSnapshot` / `addDoc` | `Chat.jsx` | Send new text messages and listen for incoming messages ordered by `createdAt asc` |

## 4. Firebase Web SDK Error Handling (Auth & Firestore)
Unlike external REST APIs, **Firebase Authentication** and **Cloud Firestore** are accessed through the **Firebase Web SDK**, which throws `FirebaseError` objects (`error.code` and `error.message`) rather than exposing raw HTTP status codes to application code:
* **Authentication Errors (`Login.jsx`, `Register.jsx`):** Common error codes such as `auth/invalid-credential`, `auth/email-already-in-use`, `auth/weak-password`, and `auth/popup-closed-by-user` are caught via `try / catch` blocks and rendered through UI error state.
* **Firestore Errors (`Products.jsx`, `AddProduct.jsx`, `EditProduct.jsx`, `Profile.jsx`, `Dashboard.jsx`, `Chat.jsx`, `OrderHistory.jsx`):** Errors such as `permission-denied` or `unavailable` are handled via `try / catch` blocks (triggering `alert()` in `Products`, `AddProduct`, `EditProduct`, and `Profile`, or console logging in `Dashboard` and `Chat`) and the second error callback of `onSnapshot` in `OrderHistory.jsx`. Note: `onSnapshot` listeners in `Chat.jsx` and `Navbar.jsx` currently omit an error callback.
