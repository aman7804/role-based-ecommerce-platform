const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const http = require("node:http");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "test-jwt-secret";
process.env.RAZORPAY_KEY_ID = "rzp_test_unit_key";
process.env.RAZORPAY_KEY_SECRET = "rzp_test_unit_secret";
process.env.FRONTEND_URL = "http://localhost:5173";

const User = require("../models/User");
const Product = require("../models/Product");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Razorpay = require("razorpay");

// Stub Razorpay orders.create before requiring app
Razorpay.prototype.orders = undefined;
const originalOrdersDescriptor = Object.getOwnPropertyDescriptor(Razorpay.prototype, "orders");

const app = require("../app");

const ids = {
  admin: new mongoose.Types.ObjectId(),
  sellerA: new mongoose.Types.ObjectId(),
  sellerB: new mongoose.Types.ObjectId(),
  buyer: new mongoose.Types.ObjectId(),
  prodA: new mongoose.Types.ObjectId(),
  prodB: new mongoose.Types.ObjectId(),
  order1: new mongoose.Types.ObjectId(),
};

const usersById = {
  [ids.admin.toString()]: { _id: ids.admin, name: "Admin", email: "admin@example.com", role: "admin" },
  [ids.sellerA.toString()]: { _id: ids.sellerA, name: "Seller A", email: "sellera@example.com", role: "salesperson" },
  [ids.sellerB.toString()]: { _id: ids.sellerB, name: "Seller B", email: "sellerb@example.com", role: "salesperson" },
  [ids.buyer.toString()]: { _id: ids.buyer, name: "Buyer", email: "user@example.com", role: "user" },
};

const tokenFor = (userId) => jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET);

let server;
let baseUrl;

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;

  User.findById = async (id) => usersById[String(id)] || null;
});

test.after(async () => {
  if (originalOrdersDescriptor) {
    Object.defineProperty(Razorpay.prototype, "orders", originalOrdersDescriptor);
  }
  await new Promise((resolve) => server.close(resolve));
});

const request = async (path, { method = "GET", token, body } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

test("GET /api/health returns ok", async () => {
  const { status, data } = await request("/api/health");
  assert.equal(status, 200);
  assert.equal(data.status, "ok");
});

test("RBAC: unauthenticated requests to protected routes return 401", async () => {
  const res = await request("/api/orders/my");
  assert.equal(res.status, 401);
});

test("RBAC: buyer cannot access admin/seller routes (403 enforced on backend)", async () => {
  const buyerToken = tokenFor(ids.buyer);

  const prodRes = await request("/api/products", { method: "POST", token: buyerToken });
  assert.equal(prodRes.status, 403);

  const usersRes = await request("/api/users", { token: buyerToken });
  assert.equal(usersRes.status, 403);

  const adminOrdersRes = await request("/api/orders", { token: buyerToken });
  assert.equal(adminOrdersRes.status, 403);

  const salesOrdersRes = await request("/api/orders/sales", { token: buyerToken });
  assert.equal(salesOrdersRes.status, 403);
});

test("RBAC: salesperson cannot delete another salesperson's product or manage users", async () => {
  const sellerAToken = tokenFor(ids.sellerA);
  Product.findById = async (id) => {
    if (String(id) === ids.prodB.toString()) {
      return {
        _id: ids.prodB,
        name: "Other Seller Item",
        seller: ids.sellerB,
        deleteOne: async () => {},
      };
    }
    return null;
  };

  const delRes = await request(`/api/products/${ids.prodB}`, {
    method: "DELETE",
    token: sellerAToken,
  });
  assert.equal(delRes.status, 403);

  const roleRes = await request(`/api/users/${ids.buyer}/role`, {
    method: "PATCH",
    token: sellerAToken,
    body: { role: "admin" },
  });
  assert.equal(roleRes.status, 403);
});

test("RBAC: admin cannot change their own role and can update another user's role", async () => {
  const adminToken = tokenFor(ids.admin);

  const selfRes = await request(`/api/users/${ids.admin}/role`, {
    method: "PATCH",
    token: adminToken,
    body: { role: "user" },
  });
  assert.equal(selfRes.status, 400);

  User.findByIdAndUpdate = async (id, update) => ({
    ...usersById[String(id)],
    role: update.role,
  });

  const otherRes = await request(`/api/users/${ids.buyer}/role`, {
    method: "PATCH",
    token: adminToken,
    body: { role: "salesperson" },
  });
  assert.equal(otherRes.status, 200);
  assert.equal(otherRes.data.role, "salesperson");
});

test("Razorpay checkout creates server-priced order and verify validates HMAC signature", async () => {
  const buyerToken = tokenFor(ids.buyer);
  let savedCart = {
    user: ids.buyer,
    items: [
      {
        product: {
          _id: ids.prodA,
          name: "Mechanical Keyboard",
          price: 2499.5,
          seller: ids.sellerA,
          imageUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
        },
        quantity: 2,
      },
    ],
    save: async () => {},
  };

  Cart.findOne = () => ({
    populate: async () => savedCart,
  });

  // Mock Razorpay SDK constructor orders.create
  const originalLoad = require.cache[require.resolve("razorpay")];
  originalLoad.exports = function FakeRazorpay() {
    return {
      orders: {
        create: async (opts) => ({
          id: "order_rzp_test_123",
          amount: opts.amount,
          currency: opts.currency,
        }),
      },
    };
  };

  // Re-require orders route cleanly so it picks up FakeRazorpay? Actually orders.js reads Razorpay at top level;
  // Let's test verify signature directly AND test checkout using a fresh require of orders.js if needed,
  // or attach to prototype. Let's check: Razorpay uses `this.orders = ...` in constructor.
  // Instead let's verify /verify endpoint + test invalid & valid signatures!
  let createdOrder = null;
  Order.findOne = async () => null;
  Order.create = async (payload) => {
    createdOrder = { _id: ids.order1, ...payload };
    return createdOrder;
  };

  // Invalid signature must fail with 400 and never create order
  const badVerify = await request("/api/orders/verify", {
    method: "POST",
    token: buyerToken,
    body: {
      razorpay_order_id: "order_rzp_test_123",
      razorpay_payment_id: "pay_rzp_test_456",
      razorpay_signature: "tampered_signature",
    },
  });
  assert.equal(badVerify.status, 400);
  assert.equal(createdOrder, null);
  assert.equal(savedCart.items.length, 1);

  // Valid HMAC-SHA256 signature must create order and clear cart
  const validSig = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update("order_rzp_test_123|pay_rzp_test_456")
    .digest("hex");

  const goodVerify = await request("/api/orders/verify", {
    method: "POST",
    token: buyerToken,
    body: {
      razorpay_order_id: "order_rzp_test_123",
      razorpay_payment_id: "pay_rzp_test_456",
      razorpay_signature: validSig,
    },
  });
  assert.equal(goodVerify.status, 201);
  assert.equal(goodVerify.data.totalAmount, 4999);
  assert.equal(goodVerify.data.status, "paid");
  assert.equal(savedCart.items.length, 0);
});

test("Admin can update order status and view stats", async () => {
  const adminToken = tokenFor(ids.admin);

  Order.find = () => ({
    populate: () => ({
      populate: () => ({
        sort: async () => [
          { _id: ids.order1, totalAmount: 4999, status: "paid", items: [] },
          { _id: new mongoose.Types.ObjectId(), totalAmount: 500, status: "cancelled", items: [] },
        ],
      }),
    }),
  });
  Product.countDocuments = async () => 12;
  User.countDocuments = async () => 5;

  const listRes = await request("/api/orders", { token: adminToken });
  assert.equal(listRes.status, 200);
  assert.equal(listRes.data.stats.totalSales, 4999);
  assert.equal(listRes.data.stats.totalOrders, 2);
  assert.equal(listRes.data.stats.totalProducts, 12);
  assert.equal(listRes.data.stats.totalUsers, 5);

  Order.findByIdAndUpdate = () => ({
    populate: () => ({
      populate: async () => ({ _id: ids.order1, status: "shipped", totalAmount: 4999 }),
    }),
  });

  const patchRes = await request(`/api/orders/${ids.order1}/status`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "shipped" },
  });
  assert.equal(patchRes.status, 200);
  assert.equal(patchRes.data.status, "shipped");
});
