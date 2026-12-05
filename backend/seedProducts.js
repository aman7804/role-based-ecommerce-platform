require("dotenv").config();
const mongoose = require("mongoose");
const cloudinary = require("./config/cloudinary");
const User = require("./models/User");
const Product = require("./models/Product");

const products = [
  { name: "Wireless Earbuds", category: "Electronics", price: 1499, seller: "sales@example.com", description: "Bluetooth 5.3 earbuds with charging case." },
  { name: "Smart Watch", category: "Electronics", price: 2999, seller: "sales@example.com", description: "Fitness tracking with heart-rate monitor." },
  { name: "Bluetooth Speaker", category: "Electronics", price: 1799, seller: "sales@example.com", description: "Portable waterproof speaker." },
  { name: "Cotton T-Shirt", category: "Clothing", price: 499, seller: "sales@example.com", description: "Soft everyday crew-neck tee." },
  { name: "Denim Jacket", category: "Clothing", price: 1999, seller: "sales@example.com", description: "Classic fit denim jacket." },
  { name: "Running Shoes", category: "Sports", price: 2499, seller: "sales@example.com", description: "Lightweight breathable running shoes." },
  { name: "Yoga Mat", category: "Sports", price: 799, seller: "admin@example.com", description: "Non-slip 6mm yoga mat." },
  { name: "Steel Water Bottle", category: "Home", price: 399, seller: "admin@example.com", description: "1 litre insulated bottle." },
  { name: "Desk Lamp", category: "Home", price: 899, seller: "admin@example.com", description: "Adjustable LED desk lamp." },
  { name: "Coffee Mug Set", category: "Home", price: 599, seller: "admin@example.com", description: "Set of 4 ceramic mugs." },
  { name: "Travel Backpack", category: "Accessories", price: 1299, seller: "admin@example.com", description: "25L backpack with laptop sleeve." },
  { name: "Notebook Pack", category: "Stationery", price: 249, seller: "admin@example.com", description: "Pack of 3 ruled notebooks." },
];

const uploadFromUrl = async (url, publicId) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Image download failed: ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        { folder: "ecommerce-products", public_id: publicId, overwrite: true },
        (err, result) => (err ? reject(err) : resolve(result.secure_url))
      )
      .end(buffer);
  });
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const sellers = {};
  for (const email of ["admin@example.com", "sales@example.com"]) {
    const user = await User.findOne({ email });
    if (!user) {
      console.error(`Missing ${email}. Run node seed.js first.`);
      process.exit(1);
    }
    sellers[email] = user;
  }

  let added = 0;
  for (const p of products) {
    const seller = sellers[p.seller];
    if (await Product.exists({ name: p.name, seller: seller._id })) {
      console.log(`skip: ${p.name}`);
      continue;
    }
    const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const imageUrl = await uploadFromUrl(
      `https://picsum.photos/seed/${slug}/600/600`,
      slug
    );
    await Product.create({
      name: p.name,
      description: p.description,
      price: p.price,
      category: p.category,
      imageUrl,
      seller: seller._id,
    });
    added++;
    console.log(`added: ${p.name}`);
  }

  console.log(`Done. Added ${added} products.`);
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});