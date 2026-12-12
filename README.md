# AgroBuyer

A web-based agricultural commodity marketplace connecting farmers and agricultural cooperatives directly with households, restaurants, and market traders.

* **Live Application:** `https://agrobuyer-c9527.web.app`
* **Repository:** `https://github.com/ArthurGvP123/agrobuyer`

## About
AgroBuyer digitalizes the harvest supply chain by providing a transparent commodity catalog, Indonesian administrative region verification for cooperatives, a multi-seller shopping cart, order status tracking, and direct negotiation via real-time P2P chat.

## Key Features
* **Multi-Role Auth & Google Hybrid:** Role separation for `pembeli` (buyer) and `koperasi` (cooperative) supporting Email/Password and Google Sign-In.
* **Cascading Regional Selector:** Maps cooperative physical addresses from Province down to Village using the Indonesia Region API (EMSIFA).
* **Commodity Catalog & Media Upload:** Allows cooperatives to publish harvest listings with automated photo uploads to Cloudinary.
* **Shopping Cart & Multi-Seller Checkout:** Persistent cart in `localStorage` with automatic order splitting per cooperative at checkout.
* **Cooperative Dashboard:** Inventory management and incoming order status updates.
* **Real-Time P2P Chat:** Direct two-way messaging between buyers and cooperatives built on Cloud Firestore sub-collections.
* **Order History:** Real-time tracking of active and completed orders for buyers.

## Tech Stack
* **Frontend:** React 19, Vite 7, React Router DOM v7
* **Styling & Animation:** Tailwind CSS v4, Framer Motion, Lucide React
* **Backend as a Service:** Firebase v12 (Authentication, Cloud Firestore, Firebase Hosting)
* **External Services:** Cloudinary REST API, Indonesia Region API (EMSIFA)

## Prerequisites and Environment Configuration
Ensure Node.js (v18 or higher recommended) is installed, then create a `.env` file in the project root with the following placeholders:

```env
VITE_API_KEY="your-firebase-api-key"
VITE_AUTH_DOMAIN="your-project.firebaseapp.com"
VITE_PROJECT_ID="your-project-id"
VITE_STORAGE_BUCKET="your-project.appspot.com"
VITE_MESSAGING_SENDER_ID="your-sender-id"
VITE_APP_ID="your-app-id"
VITE_CLOUDINARY_CLOUD_NAME="your-cloudinary-cloud-name"
VITE_CLOUDINARY_UPLOAD_PRESET="your-unsigned-upload-preset"
```

## Installation and Local Development
```bash
# Clone the repository
git clone https://github.com/ArthurGvP123/agrobuyer.git

# Navigate to the project directory
cd agrobuyer

# Install dependencies
npm install

# Start the local development server
npm run dev
```

## Available Scripts
```bash
# Build for production (outputs to dist/)
npm run build

# Preview the production build locally
npm run preview

# Run ESLint code checks
npm run lint
```

## Directory Structure
```text
src/
├── components/     # Shared components (Navbar, ImageUpload)
├── context/        # Global state (CartContext)
├── firebase/       # Firebase Auth and Firestore initialization
├── pages/          # Application pages (Home, Products, Dashboard, Chat, etc.)
└── utils/          # Cloudinary media upload helper
```

## Documentation
Explore the complete project documentation in the `documentation/` directory for business context, system architecture, data design, and user instructions:
* [BRD (Business Requirements Document)](./documentation/BRD.md): Review business objectives, project scope, stakeholder RACI matrix, and business constraints.
* [PRD (Product Requirements Document)](./documentation/PRD.md): Understand user personas, user stories, prioritized functional requirements, and non-functional standards.
* [BPMN (Business Process Model)](./documentation/BPMN.md): Inspect *As-Is* vs *To-Be* workflows and diagrams for six critical system sub-processes.
* [FSD (Functional Specification Document)](./documentation/FSD.md): Explore the SPA architecture, RBAC route map, module specifications, error handling, and known limitations.
* [ERD & Data Dictionary](./documentation/ERD.md): Reference the Cloud Firestore schema, collection relationships, `localStorage` cart model, and composite index requirements.
* [API Specification](./documentation/API_Spec.md): Check integration contracts for Cloudinary, EMSIFA Region API, Firebase Auth, Cloud Firestore, and non-200 error handling.
* [RTM (Requirements Traceability Matrix)](./documentation/RTM.md): Trace end-to-end alignment across business objectives, requirements, BPMN flows, code modules, and acceptance criteria.
* [User Guide](./documentation/User_Guide.md): Follow step-by-step tutorials and how-to guides for both Buyers and Agricultural Cooperatives.

## Screenshots

**Landing Page**

![Landing](./documentation/screenshots/Landing.webp)

---

**Product Market (Commodity Catalog)**

![Product Market](<./documentation/screenshots/Product Market.webp>)

---

**Order Cart**

![Order Cart](<./documentation/screenshots/Order Cart.webp>)

---

**Real-Time Chatroom**

![Chatroom](./documentation/screenshots/Chatroom.webp)

---

**Seller Dashboard (Cooperative Inventory)**

![Seller Dashboard](<./documentation/screenshots/Seller Dashboard.webp>)

---

**Order Dashboard (Incoming Orders)**

![Order Dashboard](<./documentation/screenshots/Order Dashboard.webp>)
