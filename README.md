# RoleMart — Role-Based E-Commerce Platform

A full-stack role-based e-commerce web application built with **React**, **Node.js / Express**, **MongoDB**, **Cloudinary**, and **Razorpay (Test Mode)**, featuring strict backend-enforced RBAC across **Admin**, **Sales Person**, and **User** roles.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, React Router 7, Vite 8, Modern CSS (light/dark color scheme, CSS Grid & Subgrid, native `<dialog>`, container-query responsive tables) |
| **Backend** | Node.js, Express 5, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `multer`, `razorpay` SDK |
| **Database** | MongoDB + Mongoose 9 |
| **Image Uploads** | Cloudinary (`cloudinary` v2 stream upload via `multer` memory storage) |
| **Payments** | Razorpay Checkout (Test Mode) with server-side HMAC-SHA256 signature verification |
| **Deployment** | Backend → Render · Frontend → Vercel |

---

## Live URLs

> Replace these placeholders after deploying to Render and Vercel:

- **Live Frontend (Vercel):** `https://<your-vercel-app>.vercel.app`
- **Live Backend (Render):** `https://<your-render-service>.onrender.com`
- **Health Check:** `https://<your-render-service>.onrender.com/api/health`

---

## Environment Variables

All required keys are listed without secrets in `.env.example`, `backend/.env.example`, and `frontend/.env.example`.

### Backend (`backend/.env`)

| Variable | Description |
| --- | --- |
| `PORT` | Server port (default `5000`) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key used to sign/verify JWTs |
| `FRONTEND_URL` | Allowed CORS origin(s), e.g. `http://localhost:5173` or your Vercel URL (comma-separated for multiple) |
| `SEED_PASSWORD` | Password assigned when running `node seed.js` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `RAZORPAY_KEY_ID` | Razorpay Test Key ID (`rzp_test_...`) |
| `RAZORPAY_KEY_SECRET` | Razorpay Test Key Secret |

### Frontend (`frontend/.env`)

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Base URL of the backend API (e.g. `http://localhost:5000` or your Render URL) |

---

## Setup & Local Installation

### 1. Clone & Configure Environment

```bash
git clone https://github.com/aman7804/role-based-ecommerce-platform.git
cd role-based-ecommerce-platform
```

Create `backend/.env` from `backend/.env.example` and `frontend/.env` from `frontend/.env.example` with your local/test values.

### 2. Install & Run Backend

```bash
cd backend
npm install
node seed.js   # Seeds Admin, Sales Person, and User accounts using SEED_PASSWORD
npm run dev    # Runs with watch mode on http://localhost:5000
```

Run backend API & RBAC unit tests:

```bash
npm test
```

### 3. Install & Run Frontend

```bash
cd ../frontend
npm install
npm run dev    # Starts Vite dev server on http://localhost:5173
```

Lint and build frontend:

```bash
npm run lint
npm run build
```

---

## Test Login Credentials

Run `node backend/seed.js` (with `SEED_PASSWORD` set in `backend/.env`) to create or update the three role accounts:

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@example.com` | Value of `SEED_PASSWORD` |
| **Sales Person** | `sales@example.com` | Value of `SEED_PASSWORD` |
| **User** | `user@example.com` | Value of `SEED_PASSWORD` |

---

## Roles & Backend Permissions Matrix

| Role | Capabilities (Enforced by `authenticate` + `authorize` Middleware) |
| --- | --- |
| **Admin** | Full product CRUD on any listing, view all users & update user roles (`PATCH /api/users/:id/role`), view all orders & sales stats (`GET /api/orders`), update order status (`PATCH /api/orders/:id/status`). |
| **Sales Person** | Create products, edit/delete **only their own** products (owner check on backend), view seller dashboard & orders containing their products (`GET /api/orders/sales`). |
| **User** | Browse/search/filter/sort products, manage wishlist & cart, complete Razorpay Test Checkout, view own order history (`GET /api/orders/my`). |

---

## Feature Completion Summary

| Feature | Implementation Summary |
| --- | --- |
| **Authentication** | JWT-based authentication (`POST /api/auth/register`, `/login`, `/me`) with `bcryptjs` password hashing (`select: false` on password field). Public registration always defaults role to `"user"`. |
| **Role-Based Access** | Backend `authenticate` & `authorize(...roles)` middleware plus resource ownership checks (`product.seller.equals(req.user._id)`), paired with role-aware navigation & protected routes on the frontend. |
| **Product CRUD & Cloudinary** | Full CRUD (`GET/POST/PUT/DELETE /api/products`) with keyword (`name` + `description`), category, price range, seller, and sort filters. Images are parsed via `multer` memory storage and streamed directly to Cloudinary; only `secure_url` is saved in MongoDB. |
| **Wishlist & Cart** | Dedicated `/api/wishlist` and `/api/cart` endpoints restricted to `"user"`, with quantity steppers (`1–99`), deleted-product filtering, and live navbar badge counts. |
| **Razorpay Checkout** | Two-step backend payment flow: `POST /api/orders/checkout` computes the cart total server-side and creates a Razorpay order; `POST /api/orders/verify` validates the HMAC-SHA256 signature with `crypto.timingSafeEqual`, creates the `Order`, and clears the cart. |
| **Role Dashboards & Orders** | Buyer Order History (`/orders`), Sales Person Dashboard (`/seller` with own products + orders containing their items), and Admin Dashboard (`/admin` with total sales/orders/products/users KPIs, order status updates, and user role management). |
| **Deployment Config** | `render.yaml` + `backend/package.json` `start` script for Render, and `frontend/vercel.json` SPA rewrite rules for Vercel. |

---

## Implementation Report

### 1. What Was Implemented
- **Database Schema (`backend/models/`)**: `User`, `Product` (with `seller` reference), `Cart`, `Wishlist`, and `Order` (storing item snapshots including `seller`, `price`, `quantity`, `imageUrl`, plus `razorpayOrderId`, unique `razorpayPaymentId`, and `status`).
- **Backend API & Security (`backend/routes/`, `backend/middleware/`)**: Centralized Express 5 error handler, `HttpError` & `assertValidId` helpers, normalized multi-origin CORS configuration, strict RBAC guards, Cloudinary image streaming, and Razorpay Test Mode order creation & cryptographic signature verification.
- **Frontend SPA (`frontend/src/`)**: Modular context providers (`AuthContext`, `ShopContext`, `ToastContext`), semantic accessible components (`Navbar`, `ProductCard`, `ProductDetailDialog`, `ConfirmDialog`, `StatusBadge`), responsive CSS architecture with automatic light/dark mode support, and role-tailored pages (`ProductList`, `ProductForm`, `Cart`, `WishList`, `OrdersPage`, `SalesDashboard`, `AdminDashboard`).

### 2. How Each Feature Works
- **Auth & RBAC**: Login/register returns a 7-day JWT stored in `localStorage`. Every protected API request verifies the JWT, loads the fresh user record from MongoDB, and enforces role/ownership rules before executing mutations.
- **Image Upload**: `ProductForm` sends `multipart/form-data`; `multer` buffers the image in memory (`5 MB` limit, image MIME check) and `uploadToCloudinary` streams it to Cloudinary without writing raw files to disk.
- **Checkout & Verification**: Clicking **Pay with Razorpay** in `Cart` calls `POST /api/orders/checkout` to get a server-priced Razorpay order ID, opens the Razorpay Test modal, and submits the payment ID + signature to `POST /api/orders/verify`. Only after HMAC verification succeeds does the backend create the `Order` and clear the `Cart`.

### 3. Challenges Faced & Solutions
- **Preventing client-side price/role tampering**: Registration ignores any `role` field in the payload, product creation sets `seller` from `req.user._id`, and Razorpay checkout calculates order amounts solely from the database `Cart` and `Product` prices.
- **Deleted products lingering in Cart/Wishlist**: Added null-filtering after `.populate()` in both `cart.js` and `wishlist.js` so removed catalog items never break totals or UI rendering.
- **React 19 strict ESLint (`react-hooks/set-state-in-effect` & `react-refresh`)**: Separated shared contexts/hooks into `src/context/store.js`, derived buyer cart/wishlist state cleanly, and moved loading/object-URL state transitions into event handlers.

### 4. Known Limitations & Deployment Notes
- **Razorpay Test Credentials**: `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` must be populated in `backend/.env` (and Render environment variables) with your Razorpay Test Mode keys before live checkout can open the Razorpay modal.
- **Deployment Steps**:
  1. **Render (Backend)**: Connect the GitHub repo, set Root Directory to `backend`, Build Command `npm install`, Start Command `npm start` (or import `render.yaml`), and configure all backend environment variables.
  2. **Vercel (Frontend)**: Import the GitHub repo with Root Directory `frontend` (`vercel.json` is already included for client-side routing), set `VITE_API_URL` to your Render backend URL, and update `FRONTEND_URL` on Render to your Vercel URL.

---

## Screenshots

> Add screenshots of the live deployed application in `docs/screenshots/` before final submission:
> 1. Product Catalog & Role-Based Navbar
> 2. Cart & Razorpay Test Checkout
> 3. Admin / Seller Dashboard
