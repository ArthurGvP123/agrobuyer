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
* **Error Handling:** If the response is not OK or configuration variables are missing, the function throws an error and cancels product submission.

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

## 2. Firebase Authentication Contract
Initialized in `src/firebase/firebase.js` using `VITE_API_KEY`, `VITE_AUTH_DOMAIN`, `VITE_PROJECT_ID`, `VITE_STORAGE_BUCKET`, `VITE_MESSAGING_SENDER_ID`, and `VITE_APP_ID`.

| Operation | SDK Method | Input | Behavior / Result |
| :--- | :--- | :--- | :--- |
| Email Login | `signInWithEmailAndPassword` | `email`, `password` | Authenticates session and navigates to `/` |
| Google Login | `signInWithPopup` | `googleProvider` | Checks `users/{uid}`; redirects to `/register` if profile is missing |
| Email Register | `createUserWithEmailAndPassword` | `email`, `password` | Creates Auth user and writes profile to `users/{uid}` |
| Complete Google Hybrid | `updatePassword` | `currentUser`, `password` | Attaches a password to a newly registered Google account |

## 3. Cloud Firestore Operation Contract (CRUD & Real-Time)

| Collection / Path | Operation | Source Module | Description |
| :--- | :--- | :--- | :--- |
| `users/{uid}` | `getDoc` / `setDoc` / `updateDoc` | `Login`, `Register`, `Profile`, `Dashboard`, `Navbar` | Read user role, save new profile, update profile/address |
| `products` | `getDocs` | `Products.jsx` | Fetch all products for the public catalog |
| `products` | `query(where sellerId)` | `Dashboard.jsx` | Fetch products owned by the logged-in cooperative |
| `products` | `addDoc` | `AddProduct.jsx` | Create a new product document with Cloudinary image URL |
| `products/{id}` | `getDoc` / `updateDoc` / `deleteDoc` | `EditProduct.jsx`, `Dashboard.jsx` | Read, update price/stock/details, and delete product |
| `orders` | `addDoc` | `Products.jsx` | Create order documents grouped per `sellerId` with status `Menunggu Konfirmasi` |
| `orders` | `query(where buyerId)` (`onSnapshot`) | `OrderHistory.jsx` | Listen to buyer orders in real time |
| `orders` | `query(where sellerId)` | `Dashboard.jsx` | Fetch incoming orders for the cooperative |
| `orders/{id}` | `updateDoc` | `Dashboard.jsx` | Update order `status` (`Diproses`, `Dikirim`, `Selesai`, `Dibatalkan`) |
| `chats/{chatId}` | `getDoc` / `setDoc` / `updateDoc` | `Chat.jsx` | Initialize chat room, update `lastMessage`, and mark `isRead: true` |
| `chats/{chatId}/messages` | `onSnapshot` / `addDoc` | `Chat.jsx` | Send new text messages and listen for incoming messages ordered by `createdAt asc` |
