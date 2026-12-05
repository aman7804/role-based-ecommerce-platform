const express = require("express");
const User = require("../models/User");
const { authenticate, authorize } = require("../middleware/auth");
const { HttpError, assertValidId } = require("../utils/httpError");

const router = express.Router();
const ALLOWED_ROLES = ["admin", "salesperson", "user"];

router.use(authenticate, authorize("admin"));

router.get("/", async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json(users);
});

router.patch("/:id/role", async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  assertValidId(id, "User not found");

  if (!ALLOWED_ROLES.includes(role)) {
    throw new HttpError(400, `Role must be one of: ${ALLOWED_ROLES.join(", ")}`);
  }

  if (req.user._id.equals(id)) {
    throw new HttpError(400, "You cannot change your own role");
  }

  const user = await User.findByIdAndUpdate(
    id,
    { role },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new HttpError(404, "User not found");
  }

  res.json(user);
});

module.exports = router;
