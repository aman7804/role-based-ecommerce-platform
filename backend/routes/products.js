const express = require("express");
const mongoose = require("mongoose");
const categories = require("../config/categories");
const Product = require("../models/Product");
const { authenticate, authorize } = require("../middleware/auth");
const { parseImage, uploadToCloudinary } = require("../middleware/upload");

const router = express.Router();
const sellerRoles = ["admin", "salesperson"];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const num = (v) => (v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
const canModify = (user, product) =>
  user.role === "admin" || product.seller.equals(user._id);

// Public: list / search / filter
router.get("/", async (req, res) => {
  try {
    const { q, category, minPrice, maxPrice } = req.query;
    const filter = {};
    if (typeof q === "string" && q.trim()) {
      filter.name = { $regex: escapeRegex(q.trim()), $options: "i" };
    }
    if (typeof category === "string" && category.trim()) {
      filter.category = {
        $regex: `^${escapeRegex(category.trim())}$`,
        $options: "i",
      };
    }
    const price = {};
    if (num(minPrice) !== null) price.$gte = num(minPrice);
    if (num(maxPrice) !== null) price.$lte = num(maxPrice);
    if (Object.keys(price).length) filter.price = price;

    const products = await Product.find(filter)
      .populate("seller", "name")
      .sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/categories", (req, res) => res.json(categories));

// Public: single product
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Product not found" });
    }
    const product = await Product.findById(req.params.id).populate("seller", "name");
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Create: admin + salesperson
router.post("/", authenticate, authorize(...sellerRoles), parseImage, async (req, res) => {
  try {
    const { name, description, category } = req.body;
    const price = num(req.body.price);
    if (
      typeof name !== "string" || !name.trim() ||
      !categories.includes(category) ||
      price === null || price < 0
    ) {
      return res.status(400).json({ message: "Name, category and valid price required" });
    }
    if (!req.file) {
      return res.status(400).json({ message: "Product image required" });
    }
    const imageUrl = await uploadToCloudinary(req.file.buffer);
    const product = await Product.create({
      name: name.trim(),
      description: typeof description === "string" ? description : "",
      price,
      category,
      imageUrl,
      seller: req.user._id, // never taken from the request body
    });
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Update: admin any, salesperson only own
router.put("/:id", authenticate, authorize(...sellerRoles), parseImage, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Product not found" });
    }
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (!canModify(req.user, product)) {
      return res.status(403).json({ message: "Forbidden: not your product" });
    }

    const { name, description, category } = req.body;
    if (typeof name === "string" && name.trim()) product.name = name.trim();
    if (typeof description === "string") product.description = description;
    if (category !== undefined) {
        if (!categories.includes(category)) {
            return res.status(400).json({ message: "Invalid category" });
        }
        product.category = category;
    }
    if (req.body.price !== undefined) {
      const p = num(req.body.price);
      if (p === null || p < 0) {
        return res.status(400).json({ message: "Invalid price" });
      }
      product.price = p;
    }
    if (req.file) product.imageUrl = await uploadToCloudinary(req.file.buffer);

    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Delete: admin any, salesperson only own
router.delete("/:id", authenticate, authorize(...sellerRoles), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Product not found" });
    }
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (!canModify(req.user, product)) {
      return res.status(403).json({ message: "Forbidden: not your product" });
    }
    await product.deleteOne();
    res.json({ message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;