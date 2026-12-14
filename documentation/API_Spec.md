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
* **Application Mapping:** `uploadToCloudinary(file)` returns `{ url: data.secure_url, publicId: data.public_id }`, while `AddProduct.jsx` and `EditProduct.jsx` only persist `url` into the Firestore `image` field (`publicId` is ignored, so updating or deleting a product does not delete the asset in Cloudinary).

#### Error Responses (Non-200 & Client Validation)
| Condition / HTTP Status | Common Cause | Application Behavior (`src/utils/cloudinary.js`) |
| :--- | :--- | :--- |
| **Empty File Guard** | `file` argument is `null` or `undefined` | Returns `null` immediately before checking env or calling `fetch` |
| **Client Pre-Check** | Missing `VITE_CLOUDINARY_CLOUD_NAME` or `VITE_CLOUDINARY_UPLOAD_PRESET` | Throws `Error("Missing Cloudinary Configuration")` before sending `fetch` |
| **Network Failure** | Client offline, DNS failure, or connection dropped before an HTTP response is received | `fetch` rejects with `TypeError`, goes straight to `catch`, logs via `console.error`, and re-throws to the caller |
| **`400 Bad Request`** | Invalid or non-unsigned upload preset, missing file, or unsupported image format | Caught by `if (!response.ok)`, throws `Error("Upload gagal: " + response.statusText)` and re-throws the error |
| **`401 Unauthorized`** | Cloud name or upload preset rejected by Cloudinary | Caught by `if (!response.ok)`, throws error using `response.statusText` and aborts product save |
| **`413 Payload Too Large`** | Image file size exceeds upload limit | Caught by `if (!response.ok)`, triggers failure `alert` in the caller module |
| **`5xx Server Error`** | Temporary Cloudinary server issue | Caught by `if (!response.ok)`, aborts Firestore write |
| **`200 OK` (Missing URL)** | Request succeeded but `secure_url` is absent | Throws `Error("Gagal mendapatkan URL gambar dari respon Cloudinary")` |

* **Caller Handling & Implementation Notes:**
  * `uploadToCloudinary(file)` reads `response.statusText` without including the numeric `response.status` code and does not parse Cloudinary's JSON error body.
  * `AddProduct.jsx` catches the thrown error via `try / catch`, displays `alert("Gagal menambahkan produk: " + error.message)`, and aborts Firestore `addDoc`.
  * `EditProduct.jsx` catches the thrown error via `try / catch`, displays `alert("Terjadi kesalahan saat menyimpan perubahan.")`, and aborts Firestore `updateDoc`.
  * `src/components/ImageUpload.jsx` catches the thrown error via `try / catch`, displays `alert("Gagal mengupload gambar. Silakan coba lagi.")`, and resets `preview` to `null` (note: this component exists in the codebase but is not currently imported by any active page).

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
* **Actual Implementation Note:** In `Register.jsx` and `Profile.jsx`, `fetch` calls chain `.then(res => res.json())` directly without an `if (!res.ok)` check or `.catch()` handler. When a non-200 response returns HTML or plain text (such as a `404` or `502`/`503` error page), `res.json()` triggers an unhandled `SyntaxError` rejection; when it returns a non-array JSON error object, region state is populated with a non-array value without showing any UI error message.

## 2. Firebase Authentication Contract
Initialized in `src/firebase/firebase.js` using `VITE_API_KEY`, `VITE_AUTH_DOMAIN`, `VITE_PROJECT_ID`, `VITE_STORAGE_BUCKET`, `VITE_MESSAGING_SENDER_ID`, and `VITE_APP_ID`, passed directly into `initializeApp(firebaseConfig)` without an explicit empty-variable pre-check guard like `cloudinary.js`. The Google provider (`googleProvider = new GoogleAuthProvider()`) uses default settings without custom scopes or `setCustomParameters`.

| Operation | SDK Method | Input | Behavior / Result |
| :--- | :--- | :--- | :--- |
| Observe Auth State | `onAuthStateChanged` | `auth`, callback | Monitors active session in `Home`, `Navbar`, `Profile`, `Dashboard`, `AddProduct`, `EditProduct`, `OrderHistory`, and `Chat` |
| Email Login | `signInWithEmailAndPassword` | `email`, `password` | Authenticates session and navigates to `/` |
| Google Login | `signInWithPopup` | `googleProvider` | Checks `users/{uid}`; redirects to `/register` if profile is missing |
| Email Register | `createUserWithEmailAndPassword` | `email`, `password` | Creates Auth user and writes profile to `users/{uid}` |
| Complete Google Hybrid | `updatePassword` | `currentUser`, `password` | Verifies `auth.currentUser` is non-null (throws `Error("Sesi Google hilang.")` if missing), then attaches a password to the Google account |
| Sign Out | `signOut` | `auth` | Clears active session in `Navbar.jsx` and redirects to `/login` |

## 3. Cloud Firestore Operation Contract (CRUD & Real-Time)

| Collection / Path | Operation | Source Module | Description |
| :--- | :--- | :--- | :--- |
| `users/{uid}` | `getDoc` / `setDoc` / `updateDoc` | `Home`, `Navbar`, `Login`, `Register`, `Profile`, `Products`, `Dashboard`, `AddProduct`, `Chat` | Read user role/profile, save new profile, fetch buyer/sender info, and update profile/address |
| `products` | `getDocs` | `Products.jsx` | Fetch all products for the public catalog |
| `products` | `query(where sellerId)` | `Dashboard.jsx` | Fetch products owned by the logged-in cooperative |
| `products` | `addDoc` | `AddProduct.jsx` | Create a new product document with Cloudinary image URL |
| `products/{id}` | `getDoc` / `updateDoc` / `deleteDoc` | `EditProduct.jsx`, `Dashboard.jsx` | Read, update price/stock/details, and delete product |
| `orders` | `addDoc` | `Products.jsx` | Create order documents grouped per `sellerId` in parallel via `Promise.all` (non-atomic) with status `Menunggu Konfirmasi` |
| `orders` | `query(where buyerId)` (`onSnapshot`) | `OrderHistory.jsx` | Listen to buyer orders in real time |
| `orders` | `query(where sellerId)` | `Dashboard.jsx` | Fetch incoming orders for the cooperative |
| `orders/{id}` | `updateDoc` | `Dashboard.jsx` | Update order `status` (`Diproses`, `Dikirim`, `Selesai`, `Dibatalkan`) |
| `chats` | `query(where participants)` (`onSnapshot`) | `Chat.jsx`, `Navbar.jsx` | Listen to conversation list ordered by `updatedAt desc` (`Chat.jsx`) and count `unreadCount` badge (`Navbar.jsx`) |
| `chats/{chatId}` | `getDoc` / `setDoc` / `updateDoc` | `Chat.jsx` | Initialize chat room, update `lastMessage`, and mark `isRead: true` |
| `chats/{chatId}/messages` | `onSnapshot` / `addDoc` | `Chat.jsx` | Send new text messages and listen for incoming messages ordered by `createdAt asc` |

* **Query & Composite Index Notes:**
  * The `chats` query in `Chat.jsx` combines server-side `where("participants", "array-contains", uid)` with `orderBy("updatedAt", "desc")`, requiring a Cloud Firestore composite index.
  * The `orders` queries in `OrderHistory.jsx` (`buyerId`) and `Dashboard.jsx` (`sellerId`) use a single `where` clause without `orderBy`, then sort results client-side by `createdAt` (`.sort(...)`) to avoid requiring composite indexes.

## 4. Firebase Web SDK Error Handling (Auth & Firestore)
Unlike external REST APIs, **Firebase Authentication** and **Cloud Firestore** are accessed through the **Firebase Web SDK**, which throws `FirebaseError` objects (`error.code` and `error.message`) rather than exposing raw HTTP status codes to application code:
* **Authentication Errors (`Login.jsx`, `Register.jsx`):** Calls to `signInWithEmailAndPassword`, `signInWithPopup`, `createUserWithEmailAndPassword`, and `updatePassword` (such as `auth/invalid-credential`, `auth/email-already-in-use`, `auth/weak-password`, and `auth/popup-closed-by-user`) are caught via `try / catch` blocks and rendered through UI `error` state. In `Register.jsx`, a missing Google session throws `Error("Sesi Google hilang.")` into the same `catch` block.
* **Firestore Operations with Explicit Error Handling:**
  * `Products.jsx`:
    * `fetchProducts` (`getDocs` on `products`): errors are logged via `console.error` and `loading` is cleared without a UI error banner (renders an empty catalog state).
    * `handleCheckout`: reading `users/{uid}` uses a dedicated inner `try / catch` (`console.warn`) and falls back automatically to `auth.currentUser.email || "Pembeli"` and `"-"`. Multi-seller writes run via non-atomic `Promise.all(orderPromises)` (partial failures can leave partial `orders` documents), and the outer `catch` displays `alert("Terjadi kesalahan: " + error.message)`.
  * `AddProduct.jsx`, `EditProduct.jsx`, and `Profile.jsx`: catch product and profile read/write errors via `try / catch`, triggering `alert()` and/or console logging.
  * `Dashboard.jsx` and `Chat.jsx`: catch errors on `getDoc`, `getDocs`, `setDoc`, `addDoc`, `updateDoc`, and `deleteDoc` via `try / catch` or `.catch()` with console logging (`console.error` / `console.log`), without displaying a UI alert.
  * `OrderHistory.jsx`: provides the second error callback on its `onSnapshot` listener to log the error and clear the `loading` state.
* **Unhandled Operations & Missing Listener Callbacks:**
  * `Home.jsx` (`getDoc` on `users/{uid}`), `Navbar.jsx` (`getDoc` on `users/{uid}` and `signOut`), and `AddProduct.jsx` (`getDoc` on `users/{uid}` inside `onAuthStateChanged`) are not wrapped in `try / catch` blocks.
  * `onSnapshot` listeners in `Navbar.jsx` (`chats` unread counter) and `Chat.jsx` (both the `where` + `orderBy` `chats` query and the `messages` sub-collection stream) omit the second error callback, leaving errors such as `permission-denied` or `failed-precondition` (missing composite index) unhandled at the listener level.

## 5. Browser Local Storage Contract (`localStorage`)
Used in `src/context/CartContext.jsx` to persist the shopping cart across browser sessions on the client side:
* **Storage Key:** `agroCart` (stored as a JSON-serialized array of product objects).
* **Operations:**
  * State Initialization (`useState`): reads `localStorage.getItem('agroCart')` and parses it via `JSON.parse(localData)` (defaults to `[]` if empty).
  * Synchronization (`useEffect`): writes `localStorage.setItem('agroCart', JSON.stringify(cartItems))` whenever `cartItems` changes.
* **Error Handling Note:** `JSON.parse(localData)` during `CartContext` initialization is not wrapped in `try / catch`, so corrupted JSON in `localStorage` can throw an exception during initial app render.

## 6. External Static Asset Dependencies (Non-API)
In addition to REST APIs and Firebase BaaS, the client UI loads the following public static asset URLs directly:
* **Product Image Placeholders (`https://placehold.co/...`):** Used as fallback image URLs in `Products.jsx`, `Dashboard.jsx`, and `OrderHistory.jsx` when a product or order item `image` field is empty.
* **Google Sign-In Icon (`https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg`):** Rendered on the Google authentication button in `Login.jsx`.
* **Google Fonts (`https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap`):** Loaded via `@import` in `src/index.css` for application typography.