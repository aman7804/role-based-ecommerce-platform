const express = require("express");
const Wishlist = require("../models/Wishlist");
const Product = require("../models/Product");
const { authenticate, authorize } = require("../middleware/auth");
const { HttpError, assertValidId } = require("../utils/httpError");

const router = express.Router();
router.use(authenticate, authorize("user"));

const getList = async (userId) => {
  const w = await Wishlist.findOne({ user: userId }).populate("products");
  return (w?.products || []).filter(Boolean);
};

router.get("/", async (req, res) => {
  res.json(await getList(req.user._id));
});

router.post("/:productId", async (req, res) => {
  const { productId } = req.params;
  assertValidId(productId, "Product not found");
  if (!(await Product.exists({ _id: productId }))) {
    throw new HttpError(404, "Product not found");
  }

  await Wishlist.updateOne(
    { user: req.user._id },
    { $addToSet: { products: productId } },
    { upsert: true }
  );
  res.json(await getList(req.user._id));
});

router.delete("/:productId", async (req, res) => {
  const { productId } = req.params;
  assertValidId(productId, "Product not found");

  await Wishlist.updateOne(
    { user: req.user._id },
    { $pull: { products: productId } }
  );
  res.json(await getList(req.user._id));
});

module.exports = router;
