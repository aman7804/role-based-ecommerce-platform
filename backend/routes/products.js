const express = require("express");
const mongoose = require("mongoose");
const categories = require("../config/categories");
const Product = require("../models/Product");
const { authenticate, authorize } = require("../middleware/auth");
const { parseImage, uploadToCloudinary } = require("../middleware/upload");
const { HttpError, assertValidId } = require("../utils/httpError");

const router = express.Router();
const SELLER_ROLES = ["admin", "salesperson"];

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { price: 1, createdAt: -1 },
  price_desc: { price: -1, createdAt: -1 },
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const toNum = (v) =>
  v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null;
const canModify = (user, product) =>
  user.role === "admin" || product.seller.equals(user._id);

// Public: list / search / filter / sort
router.get("/", async (req, res) => {
  const { q, category, minPrice, maxPrice, seller, sort } = req.query;
  const filter = {};

  if (typeof q === "string" && q.trim()) {
    const regex = { $regex: escapeRegex(q.trim()), $options: "i" };
    filter.$or = [{ name: regex }, { description: regex }];
  }

  if (typeof category === "string" && category.trim()) {
    filter.category = {
      $regex: `^${escapeRegex(category.trim())}$`,
      $options: "i",
    };
  }

  if (typeof seller === "string" && seller.trim()) {
    if (!mongoose.isValidObjectId(seller.trim())) {
      return res.json([]);
    }
    filter.seller = seller.trim();
  }

  const price = {};
  if (toNum(minPrice) !== null) price.$gte = toNum(minPrice);
  if (toNum(maxPrice) !== null) price.$lte = toNum(maxPrice);
  if (Object.keys(price).length) filter.price = price;

  const sortOrder = SORT_MAP[sort] || SORT_MAP.newest;
  const products = await Product.find(filter)
    .populate("seller", "name")
    .sort(sortOrder);

  res.json(products);
});

router.get("/categories", (req, res) => res.json(categories));

// Public: single product
router.get("/:id", async (req, res) => {
  assertValidId(req.params.id, "Product not found");
  const product = await Product.findById(req.params.id).populate("seller", "name");
  if (!product) throw new HttpError(404, "Product not found");
  res.json(product);
});

// Create: admin + salesperson
router.post("/", authenticate, authorize(...SELLER_ROLES), parseImage, async (req, res) => {
  const { name, description, category } = req.body;
  const price = toNum(req.body.price);

  if (
    typeof name !== "string" ||
    !name.trim() ||
    !categories.includes(category) ||
    price === null ||
    price < 0
  ) {
    throw new HttpError(400, "Name, valid category and non-negative price required");
  }
  if (!req.file) {
    throw new HttpError(400, "Product image required");
  }

  const imageUrl = await uploadToCloudinary(req.file.buffer);
  const product = await Product.create({
    name: name.trim(),
    description: typeof description === "string" ? description.trim() : "",
    price,
    category,
    imageUrl,
    seller: req.user._id, // never taken from the request body
  });

  await product.populate("seller", "name");
  res.status(201).json(product);
});

// Update: admin any, salesperson only own
router.put("/:id", authenticate, authorize(...SELLER_ROLES), parseImage, async (req, res) => {
  assertValidId(req.params.id, "Product not found");
  const product = await Product.findById(req.params.id);
  if (!product) throw new HttpError(404, "Product not found");
  if (!canModify(req.user, product)) {
    throw new HttpError(403, "Forbidden: not your product");
  }

  const { name, description, category } = req.body;
  if (typeof name === "string" && name.trim()) product.name = name.trim();
  if (typeof description === "string") product.description = description.trim();
  if (category !== undefined) {
    if (!categories.includes(category)) {
      throw new HttpError(400, "Invalid category");
    }
    product.category = category;
  }
  if (req.body.price !== undefined) {
    const p = toNum(req.body.price);
    if (p === null || p < 0) {
      throw new HttpError(400, "Invalid price");
    }
    product.price = p;
  }
  if (req.file) {
    product.imageUrl = await uploadToCloudinary(req.file.buffer);
  }

  await product.save();
  await product.populate("seller", "name");
  res.json(product);
});

// Delete: admin any, salesperson only own
router.delete("/:id", authenticate, authorize(...SELLER_ROLES), async (req, res) => {
  assertValidId(req.params.id, "Product not found");
  const product = await Product.findById(req.params.id);
  if (!product) throw new HttpError(404, "Product not found");
  if (!canModify(req.user, product)) {
    throw new HttpError(403, "Forbidden: not your product");
  }

  await product.deleteOne();
  res.json({ message: "Product deleted" });
});

module.exports = router;
