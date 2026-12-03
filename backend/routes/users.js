const express = require("express");
const User = require("../models/User");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticate, authorize("admin"), async (req, res) => {
  const users = await User.find();
  res.json(users);
});

module.exports = router;