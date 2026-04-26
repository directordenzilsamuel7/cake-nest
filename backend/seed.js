const bcrypt = require("bcryptjs");
const { run, get, initDB } = require("./database");

async function seed() {
  console.log("🌱 Seeding database...");

  await initDB();

  const adminEmail = "admin@cakenest.com";
  const adminPassword = await bcrypt.hash("admin123", 10);

  const existingAdmin = await get(
    "SELECT id FROM users WHERE email = ?",
    [adminEmail]
  );

  if (!existingAdmin) {
    await run(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
      ["Admin", adminEmail, adminPassword, "admin"]
    );
    console.log("✅ Admin created: admin@cakenest.com / admin123");
  } else {
    await run(
      "UPDATE users SET password = ?, role = ? WHERE email = ?",
      [adminPassword, "admin", adminEmail]
    );
    console.log("ℹ️ Admin already exists. Password reset to admin123");
  }

  const products = [
    ["Classic Red Velvet Cake", "Soft red velvet cake with cream cheese frosting.", 1299, "Classic", "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600", 15],
    ["Belgian Chocolate Truffle", "Rich chocolate cake with smooth ganache.", 1599, "Chocolate", "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600", 12],
    ["Fresh Strawberry Cake", "Vanilla cake with fresh strawberries and cream.", 1199, "Fruit", "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=600", 20],
    ["Butterscotch Caramel Cake", "Butterscotch cake with caramel drizzle.", 1399, "Classic", "https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=600", 10]
  ];

  await run("DELETE FROM products");

  for (const p of products) {
    await run(
      "INSERT INTO products (name, description, price, category, image, stock) VALUES (?, ?, ?, ?, ?, ?)",
      p
    );
  }

  console.log("🎂 Products seeded successfully");
  console.log("✅ Database seeding complete!");
}

seed().catch((err) => {
  console.error("❌ Seed error:", err);
});