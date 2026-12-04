const express = require("express");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { authenticate, authorize } = require("../middleware/auth");
const { HttpError, assertValidId } = require("../utils/httpError");

const router = express.Router();
router.use(authenticate, authorize("user"));

const MAX_QTY = 99;
const validQty = (q) => Number.isInteger(q) && q >= 1 && q <= MAX_QTY;

const getCartView = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate("items.product");
  // Drop items whose product was deleted
  const items = (cart?.items || []).filter((i) => i.product);
  const total = items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  return {
    items: items.map((i) => ({ product: i.product, quantity: i.quantity })),
    count: items.reduce((n, i) => n + i.quantity, 0),
    total: Math.round(total * 100) / 100,
  };
};

router.get("/", async (req, res) => {
  res.json(await getCartView(req.user._id));
});

router.post("/", async (req, res) => {
  const { productId } = req.body;
  const quantity = req.body.quantity === undefined ? 1 : Number(req.body.quantity);
  assertValidId(productId, "Valid productId required");
  if (!validQty(quantity)) {
    throw new HttpError(400, "Valid quantity (1-99) required");
  }
  if (!(await Product.exists({ _id: productId }))) {
    throw new HttpError(404, "Product not found");
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = new Cart({ user: req.user._id, items: [] });

  const existing = cart.items.find((i) => i.product.equals(productId));
  if (existing) {
    existing.quantity = Math.min(existing.quantity + quantity, MAX_QTY);
  } else {
    cart.items.push({ product: productId, quantity });
  }

  await cart.save();
  res.json(await getCartView(req.user._id));
});

router.put("/:productId", async (req, res) => {
  const { productId } = req.params;
  const quantity = Number(req.body.quantity);
  assertValidId(productId, "Item not in cart");
  if (!validQty(quantity)) {
    throw new HttpError(400, "Quantity must be an integer from 1 to 99");
  }

  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.find((i) => i.product.equals(productId));
  if (!item) throw new HttpError(404, "Item not in cart");

  item.quantity = quantity;
  await cart.save();
  res.json(await getCartView(req.user._id));
});

router.delete("/:productId", async (req, res) => {
  const { productId } = req.params;
  assertValidId(productId, "Item not in cart");

  await Cart.updateOne(
    { user: req.user._id },
    { $pull: { items: { product: productId } } }
  );
  res.json(await getCartView(req.user._id));
});

module.exports = router;
