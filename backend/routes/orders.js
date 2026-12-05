const crypto = require("crypto");
const express = require("express");
const Razorpay = require("razorpay");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const { authenticate, authorize } = require("../middleware/auth");
const { HttpError, assertValidId } = require("../utils/httpError");

const router = express.Router();
const ORDER_STATUSES = ["paid", "shipped", "delivered", "cancelled"];

const getRazorpayConfig = () => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    throw new HttpError(
      503,
      "Razorpay test credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured"
    );
  }
  return {
    keyId,
    keySecret,
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
  };
};

const loadValidCartItems = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate("items.product");
  const validItems = (cart?.items || []).filter((i) => i.product);
  if (validItems.length === 0) {
    throw new HttpError(400, "Your cart is empty");
  }
  const totalAmount =
    Math.round(
      validItems.reduce((sum, i) => sum + i.product.price * i.quantity, 0) * 100
    ) / 100;

  if (totalAmount <= 0) {
    throw new HttpError(400, "Order total must be greater than zero");
  }
  return { cart, validItems, totalAmount };
};

const verifySignature = (orderId, paymentId, signature, secret) => {
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const receivedBuf = Buffer.from(signature, "utf8");
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
};

// User: Create Razorpay order from current cart (server computes total)
router.post("/checkout", authenticate, authorize("user"), async (req, res) => {
  const { keyId, client } = getRazorpayConfig();
  const { totalAmount } = await loadValidCartItems(req.user._id);

  const rzpOrder = await client.orders.create({
    amount: Math.round(totalAmount * 100),
    currency: "INR",
    receipt: `rcpt_${req.user._id.toString().slice(-8)}_${Date.now()}`,
  });

  res.json({
    razorpayOrderId: rzpOrder.id,
    amount: rzpOrder.amount,
    currency: rzpOrder.currency,
    keyId,
    totalAmount,
  });
});

// User: Verify Razorpay payment signature, create order, and clear cart
router.post("/verify", authenticate, authorize("user"), async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (
    typeof razorpay_order_id !== "string" ||
    !razorpay_order_id.trim() ||
    typeof razorpay_payment_id !== "string" ||
    !razorpay_payment_id.trim() ||
    typeof razorpay_signature !== "string" ||
    !razorpay_signature.trim()
  ) {
    throw new HttpError(400, "Missing Razorpay payment verification fields");
  }

  const { keySecret } = getRazorpayConfig();
  const isValid = verifySignature(
    razorpay_order_id.trim(),
    razorpay_payment_id.trim(),
    razorpay_signature.trim(),
    keySecret
  );
  if (!isValid) {
    throw new HttpError(400, "Invalid payment signature");
  }

  const existing = await Order.findOne({ razorpayPaymentId: razorpay_payment_id.trim() });
  if (existing) {
    return res.json(existing);
  }

  const { cart, validItems, totalAmount } = await loadValidCartItems(req.user._id);
  const order = await Order.create({
    user: req.user._id,
    items: validItems.map((i) => ({
      product: i.product._id,
      seller: i.product.seller,
      name: i.product.name,
      price: i.product.price,
      quantity: i.quantity,
      imageUrl: i.product.imageUrl || "",
    })),
    totalAmount,
    razorpayOrderId: razorpay_order_id.trim(),
    razorpayPaymentId: razorpay_payment_id.trim(),
    status: "paid",
  });

  cart.items = [];
  await cart.save();

  res.status(201).json(order);
});

// User: View own order history
router.get("/my", authenticate, authorize("user"), async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
});

// Sales Person (and Admin): View orders containing their products
router.get("/sales", authenticate, authorize("salesperson", "admin"), async (req, res) => {
  const orders = await Order.find({ "items.seller": req.user._id })
    .populate("user", "name email")
    .sort({ createdAt: -1 });

  const sellerOrders = orders.map((order) => {
    const sellerItems = order.items.filter((item) => item.seller.equals(req.user._id));
    const sellerSubtotal =
      Math.round(
        sellerItems.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100
      ) / 100;
    return {
      _id: order._id,
      user: order.user,
      status: order.status,
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: order.razorpayPaymentId,
      createdAt: order.createdAt,
      sellerItems,
      sellerSubtotal,
      orderTotal: order.totalAmount,
    };
  });

  res.json(sellerOrders);
});

// Admin: View all orders + sales stats summary
router.get("/", authenticate, authorize("admin"), async (req, res) => {
  const [orders, totalProducts, totalUsers] = await Promise.all([
    Order.find()
      .populate("user", "name email")
      .populate("items.seller", "name")
      .sort({ createdAt: -1 }),
    Product.countDocuments(),
    User.countDocuments(),
  ]);

  const statusCounts = { paid: 0, shipped: 0, delivered: 0, cancelled: 0 };
  let totalSales = 0;

  for (const order of orders) {
    statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
    if (order.status !== "cancelled") {
      totalSales += order.totalAmount;
    }
  }

  res.json({
    orders,
    stats: {
      totalSales: Math.round(totalSales * 100) / 100,
      totalOrders: orders.length,
      totalProducts,
      totalUsers,
      statusCounts,
    },
  });
});

// Admin: Update order status
router.patch("/:id/status", authenticate, authorize("admin"), async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  assertValidId(id, "Order not found");
  if (!ORDER_STATUSES.includes(status)) {
    throw new HttpError(400, `Status must be one of: ${ORDER_STATUSES.join(", ")}`);
  }

  const order = await Order.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true }
  )
    .populate("user", "name email")
    .populate("items.seller", "name");

  if (!order) throw new HttpError(404, "Order not found");
  res.json(order);
});

module.exports = router;
