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

- **Live Frontend (Vercel):** `<add-your-vercel-url>`
- **Live Backend (Render):** `<add-your-render-url>`
- **Health Check:** `<add-your-render-url>/api/health`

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

Run `node backend/seed.js` (with `SEED_PASSWORD=Demo@12345` in `backend/.env`) to create or update the three role accounts:

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@example.com` | `Demo@12345` |
| **Sales Person** | `sales@example.com` | `Demo@12345` |
| **User** | `user@example.com` | `Demo@12345` |

---

## API Endpoints & RBAC Overview

| Area | Endpoint | Access |
| --- | --- | --- |
| **Health** | `GET /api/health` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Public (`register`/`login`), Authenticated (`me`) |
| **Users** | `GET /api/users`, `PATCH /api/users/:id/role` | `admin` only |
| **Products** | `GET /api/products`, `GET /api/products/categories`, `GET /api/products/:id` | Public |
| **Products (Write)** | `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` | `admin` (any), `salesperson` (own products only) |
| **Wishlist** | `GET /api/wishlist`, `POST /api/wishlist/:productId`, `DELETE /api/wishlist/:productId` | `user` only |
| **Cart** | `GET /api/cart`, `POST /api/cart`, `PUT /api/cart/:productId`, `DELETE /api/cart/:productId` | `user` only |
| **Orders & Payments** | `POST /api/orders/checkout`, `POST /api/orders/verify`, `GET /api/orders/my` | `user` only |
| **Seller Orders** | `GET /api/orders/sales` | `salesperson`, `admin` |
| **Admin Orders & Stats** | `GET /api/orders`, `PATCH /api/orders/:id/status` | `admin` only |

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
- **Enforcing permissions on the backend, not just in the UI**: Added `authenticate` and `authorize(...roles)` middleware plus explicit seller ownership checks (`product.seller.equals(req.user._id)`) across product, cart, wishlist, order, and user-role routes so unauthorized requests fail with `401`/`403` even when called directly outside the frontend.
- **Securing registration, product ownership, and payment totals**: Registration ignores any `role` sent in the request body, product creation derives `seller` from the verified JWT user, and Razorpay checkout calculates order totals strictly on the server before verifying the HMAC-SHA256 payment signature (`crypto.timingSafeEqual`) to prevent fake payment callbacks.
- **Stale references when products are deleted**: Deleting a product left `null` entries in populated `Cart` and `Wishlist` documents; added filtering in `backend/routes/cart.js` and `backend/routes/wishlist.js` so removed items never break totals or rendering.
- **React 19 ESLint rules (`set-state-in-effect` and `react-refresh`)**: Fixed lint errors during refactoring by separating context hooks into `frontend/src/context/store.js`, deriving non-buyer empty state instead of resetting state synchronously in `useEffect`, and managing object-URL previews and search loading state in event handlers.

### 4. Known Limitations
- Cloudinary images aren't deleted when a product is deleted (`DELETE /api/products/:id` removes the MongoDB document without calling Cloudinary's destroy API).
- There's no stock tracking (products do not track or decrement available inventory on checkout).
- The JWT is stored in `localStorage` rather than an `HttpOnly` cookie.

### 5. Deployment Notes
- **Render (Backend)**: Connect the GitHub repo, set Root Directory to `backend`, Build Command `npm install`, Start Command `npm start` (or import `render.yaml`), and configure all backend environment variables.
- **Vercel (Frontend)**: Import the GitHub repo with Root Directory `frontend` (`vercel.json` is already included for client-side routing), set `VITE_API_URL` to your Render backend URL, and update `FRONTEND_URL` on Render to your Vercel URL.

---

## Screenshots

![Product grid](docs/screenshots/grid.png)
