require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

const accounts = [
  { name: "Admin", email: "admin@example.com", role: "admin" },
  { name: "Sales Person", email: "sales@example.com", role: "salesperson" },
  { name: "Test User", email: "user@example.com", role: "user" },
];

(async () => {
  if (!process.env.SEED_PASSWORD) {
    console.error("Set SEED_PASSWORD in .env");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  const password = await bcrypt.hash(process.env.SEED_PASSWORD, 10);
  for (const a of accounts) {
    await User.findOneAndUpdate(
      { email: a.email },
      { ...a, password },
      { upsert: true }
    );
  }
  console.log("Seeded 3 accounts");
  await mongoose.disconnect();
})();