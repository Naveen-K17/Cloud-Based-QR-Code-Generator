# Cloud-Based QR Code Generator

A full-stack, cloud-native SaaS web application for generating, customizing, storing, managing, and sharing scannable QR codes from anywhere with an internet connection.

Built as an academic **Cloud Computing** project demonstrating real-world integration of **React (Vite + Tailwind CSS)**, **Python FastAPI**, **Firebase Authentication**, **Cloud Firestore**, and **Firebase Cloud Storage**.

---

## 1. Project Introduction

**Cloud-Based QR Code Generator (CloudQR)** transforms QR code creation from a stateless, browser-only utility into a persistent multi-device cloud platform. Users authenticate securely via Firebase Authentication, customize QR codes rendered server-side by a Python FastAPI microservice, persist high-resolution PNG and vector SVG artifacts in Firebase Cloud Storage, and manage their records in Cloud Firestore from any device.

---

## 2. Problem Statement

Traditional QR code websites suffer from several limitations:
- **No persistence:** Generated QR codes disappear when the browser tab closes or local storage is cleared.
- **No multi-device access:** Codes created on a laptop cannot be accessed later on a smartphone or another computer.
- **Limited customization & format support:** Many simple generators lack logo embedding, vector SVG export, or structured Wi-Fi / vCard / Location formatting.
- **Security risks:** Client-only tools lack authenticated ownership, cloud access control, and safe sharing controls.

---

## 3. Project Objectives

1. Build a responsive, modern SaaS web application supporting 8 real-world QR code formats.
2. Implement server-side QR matrix generation and image customization using Python `qrcode` and `Pillow`.
3. Integrate **Firebase Authentication** for secure user registration, login, Google Sign-In, and password recovery.
4. Persist structured QR metadata and user profiles in **Cloud Firestore**.
5. Store generated PNG and SVG QR assets in **Firebase Cloud Storage**.
6. Enforce end-to-end cloud security using Bearer token verification, ownership checks, Firestore rules, and Storage rules.
7. Provide a cloud deployment-ready architecture targeting **Vercel** (frontend), **Render** (backend), and **Firebase** (BaaS).

---

## 4. Features

- **8 Scannable QR Code Types:**
  - Website URL (`https://...`)
  - Plain Text
  - Email (`mailto:` with subject & body)
  - Phone Number (`tel:`)
  - WhatsApp Message (`https://wa.me/...`)
  - Wi-Fi Credentials (`WIFI:T:...;S:...;P:...;;`)
  - Contact Information (`vCard 3.0`)
  - GPS Location (`geo:lat,lng`)
- **Advanced Customization:** Foreground & background color pickers with contrast checks, size slider (`150px`–`1024px`), error correction levels (`L`, `M`, `Q`, `H`), and centered logo upload (automatically upgrades error correction to `H` for reliable mobile scanning).
- **Multi-Format Exports:** Download crisp raster **PNG** and lossless vector **SVG** files, or copy raw QR payloads.
- **Cloud Library Management:** Search by title/content, filter by QR type, rename titles inline, view details, and delete with confirmation modal (removes both Firestore record and Storage blobs).
- **Dashboard Analytics:** Real Firestore-backed counters for total generated QR codes, total saved QR codes, 7-day activity chart, category breakdown, and recent QR previews.
- **Public Link Sharing:** Toggle individual QR codes between Private and Public Share Link (`/share/:id`).

---

## 5. Technologies Used

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide React, React Router | Responsive SaaS UI & SPA routing |
| **Backend** | Python 3.10+, FastAPI, Uvicorn, Pydantic | REST API, validation, token verification |
| **QR Engine** | `qrcode`, `Pillow` | Scannable PNG & vector SVG generation with logo overlay |
| **Authentication** | Firebase Authentication | Email/Password, Google Sign-In, password reset |
| **Cloud Database** | Firebase Cloud Firestore | User profiles and QR code metadata |
| **Cloud Storage** | Firebase Cloud Storage | Persistent PNG & SVG QR image object storage |
| **Deployment** | Vercel (Frontend), Render (Backend), Firebase (BaaS) | Production cloud hosting |

---

## 6. System Architecture

```text
+---------------------------+        HTTPS + Bearer ID Token        +------------------------------+
|   React + Vite Frontend   | ------------------------------------> |   FastAPI Backend (Render)   |
|        (Vercel)           |                                       |  qrcode + Pillow + Admin SDK |
+---------------------------+                                       +------------------------------+
              |                                                                 |          |
              | Firebase Web SDK                                                |          |
              v                                                                 v          v
+---------------------------+                                       +----------------+  +------------------+
|  Firebase Authentication  |                                       | Cloud Firestore|  | Firebase Storage |
+---------------------------+                                       | (Metadata DB)  |  | (PNG / SVG Blobs)|
                                                                    +----------------+  +------------------+
```

**Request Flow when Saving a QR Code:**
1. The user authenticates in the React frontend via Firebase Authentication and receives a signed JWT ID token.
2. When clicking **Save QR Code to Cloud Storage**, the frontend sends a `multipart/form-data` request to `POST /api/qr/save` with `Authorization: Bearer <ID_TOKEN>`.
3. FastAPI verifies the token using `firebase_admin.auth.verify_id_token()`, validates inputs, and generates crisp PNG and SVG assets via `qrcode` and `Pillow`.
4. FastAPI uploads the PNG and SVG binaries to Firebase Storage under `qr_codes/{uid}/{qr_id}.png` and `.svg`.
5. FastAPI stores the QR metadata, download URLs, and customization specs in Firestore `qr_codes/{qr_id}` and increments `total_qr_generated` in `users/{uid}`.
6. The user can sign in from any other device later to view, search, download, share, or delete their QR codes.

---

## 7. Folder Structure

```text
cloud-qr-generator/
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── assets/
│   │   │   └── qrTypes.js
│   │   ├── components/
│   │   │   ├── CloudStatusBanner.jsx
│   │   │   ├── ConfirmModal.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── QRTypeForm.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ToastContext.jsx
│   │   ├── hooks/
│   │   │   └── useQRGenerator.js
│   │   ├── layouts/
│   │   │   └── DashboardLayout.jsx
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── ForgotPasswordPage.jsx
│   │   │   ├── GeneratorPage.jsx
│   │   │   ├── LandingPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── MyQRCodesPage.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   ├── QRCodeDetailsPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   └── SharedQRPage.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── downloadHelper.js
│   │   │   ├── firebase.js
│   │   │   └── qrApi.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vercel.json
│   └── vite.config.js
├── backend/
│   ├── app/
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   └── security.py
│   │   ├── models/
│   │   │   └── qr_schemas.py
│   │   ├── routes/
│   │   │   ├── health.py
│   │   │   ├── qr_routes.py
│   │   │   └── user_routes.py
│   │   ├── services/
│   │   │   ├── firebase_service.py
│   │   │   └── qr_service.py
│   │   └── main.py
│   ├── tests/
│   │   ├── test_api.py
│   │   └── test_qr_service.py
│   ├── .env.example
│   └── requirements.txt
├── firebase/
│   ├── firestore.indexes.json
│   ├── firestore.rules
│   └── storage.rules
├── .gitignore
├── render.yaml
└── README.md
```

---

## 8. Prerequisites

- **Node.js** v18+ and **npm** v9+
- **Python** 3.10+ and **pip**
- A free **Google Firebase** account ([console.firebase.google.com](https://console.firebase.google.com/))
- Optional for deployment: **GitHub**, **Vercel**, and **Render** accounts

---

## 9. Installation Instructions

```bash
# 1. Navigate to the project root
cd cloud-qr-generator

# 2. Setup Backend
cd backend
python -m venv .venv

# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt

# 3. Setup Frontend
cd ../frontend
npm install
```

---

## 10. Firebase Project Setup

1. Open [Firebase Console](https://console.firebase.google.com/) and click **Add project**.
2. Name the project (e.g., `cloud-qr-generator`) and complete creation.
3. Register a **Web App** (`</>` icon) in **Project Settings -> General**:
   - Copy the `firebaseConfig` values (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`) for `frontend/.env`.
4. Generate a **Service Account Private Key** for the FastAPI backend:
   - Go to **Project Settings -> Service Accounts -> Generate new private key**.
   - Save the downloaded JSON file as `backend/serviceAccountKey.json` (never commit this file to Git; it is ignored in `.gitignore`).

---

## 11. Firebase Authentication Setup

1. In Firebase Console, open **Build -> Authentication -> Get started**.
2. Under **Sign-in method**, enable **Email/Password**.
3. Optionally enable **Google** provider, select a support email, and save.
4. Under **Authentication -> Settings -> Authorized domains**, ensure `localhost` is present (and add your Vercel domain after deployment).

---

## 12. Firestore Configuration

1. Open **Build -> Firestore Database -> Create database**.
2. Start in **Production mode** and select your preferred region.
3. Open the **Rules** tab, paste the contents of `firebase/firestore.rules`, and click **Publish**.
4. (Optional) Deploy indexes using Firebase CLI (`firebase deploy --only firestore:indexes`) or create them when prompted.

---

## 13. Firebase Storage Configuration

1. Open **Build -> Storage -> Get started**.
2. Start in **Production mode** using the same region as Firestore.
3. Open the **Rules** tab, paste the contents of `firebase/storage.rules`, and click **Publish**.
4. Note your bucket name shown at the top of Storage (e.g., `your-project-id.firebasestorage.app` or `your-project-id.appspot.com`) and set it as `FIREBASE_STORAGE_BUCKET` in `backend/.env`.

---

## 14. Environment Variable Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:
```env
APP_NAME="Cloud-Based QR Code Generator API"
APP_ENV=development
DEBUG=true
HOST=0.0.0.0
PORT=8000
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
FIREBASE_CREDENTIALS_PATH=./serviceAccountKey.json
FIREBASE_STORAGE_BUCKET=your-project-id.firebasestorage.app
MAX_LOGO_SIZE_MB=2
QR_MIN_SIZE=150
QR_MAX_SIZE=1024
```

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:8000
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
VITE_FIREBASE_APP_ID=your-firebase-app-id
```

---

## 15. Backend Execution

```bash
cd backend
.\.venv\Scripts\Activate.ps1   # or: source .venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- **Backend API Base URL:** `http://localhost:8000`
- **Interactive Swagger Docs:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/api/health`

Run automated backend tests:
```bash
pytest -v
```

---

## 16. Frontend Execution

```bash
cd frontend
npm run dev
```

- **Frontend Localhost URL:** `http://localhost:5173`

Build production bundle:
```bash
npm run build
```

---

## 17. Deployment Instructions

### A. Deploy Backend to Render
1. Push your repository to GitHub (verify `.env` and `serviceAccountKey.json` are excluded).
2. On [Render](https://render.com/), create a **New Web Service** connected to your repo (or use `render.yaml` Blueprint).
3. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Add Environment Variables in Render:
   - `APP_ENV=production`
   - `DEBUG=false`
   - `FIREBASE_STORAGE_BUCKET=your-project-id.firebasestorage.app`
   - `FIREBASE_CREDENTIALS_JSON=<paste single-line JSON content of serviceAccountKey.json>`
   - `ALLOWED_ORIGINS=https://your-vercel-app.vercel.app`
5. Copy the deployed Render URL (e.g., `https://cloud-qr-api.onrender.com`).

### B. Deploy Frontend to Vercel
1. On [Vercel](https://vercel.com/), import your GitHub repository.
2. Set **Root Directory** to `frontend` (Framework Preset: **Vite**).
3. Add Environment Variables:
   - `VITE_API_BASE_URL=https://cloud-qr-api.onrender.com`
   - All `VITE_FIREBASE_*` keys from `frontend/.env`.
4. Deploy (`frontend/vercel.json` handles React Router SPA rewrites automatically).
5. Add your Vercel domain to **Firebase Console -> Authentication -> Settings -> Authorized domains** and to `ALLOWED_ORIGINS` on Render.

---

## 18. Screenshots Section

Add screenshots of your running application for your project report and viva presentation:
- `Landing Page` — Hero section, features, and cloud architecture overview
- `Authentication` — Login, Registration, and Google Sign-In
- `Cloud Dashboard` — Real-time Firestore stats, 7-day activity chart, and recent QR codes
- `QR Code Generator` — 8 content types, color/logo customization, PNG & SVG preview
- `My QR Codes & Details` — Search, filter, inline title edit, public share link, and deletion modal

---

## 19. Future Enhancements

- Dynamic short-URL redirects with scan analytics (scan count, device type, geolocation)
- Bulk CSV-to-QR batch generation and ZIP export
- Custom QR module shapes (dots, rounded eyes, gradient fills)
- Team workspaces and role-based access control
