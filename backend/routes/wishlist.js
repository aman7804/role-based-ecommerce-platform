const express = require("express");
const mongoose = require("mongoose");
const Wishlist = require("../models/Wishlist");
const Product = require("../models/Product");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate, authorize("user"));

const getList = async (userId) => {
  const w = await Wishlist.findOne({ user: userId }).populate("products");
  return w ? w.products : [];
};

router.get("/", async (req, res) => {
  try {
    res.json(await getList(req.user._id));
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/:productId", async (req, res) => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId) || !(await Product.exists({ _id: productId }))) {
      return res.status(404).json({ message: "Product not found" });
    }
    await Wishlist.updateOne(
      { user: req.user._id },
      { $addToSet: { products: productId } },
      { upsert: true }
    );
    res.json(await getList(req.user._id));
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.delete("/:productId", async (req, res) => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(404).json({ message: "Product not found" });
    }
    await Wishlist.updateOne(
      { user: req.user._id },
      { $pull: { products: productId } }
    );
    res.json(await getList(req.user._id));
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;