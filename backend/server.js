const { initDB } = require("./database");
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Correct public folder path
const publicPath = path.join(__dirname, "../public");

// Serve frontend files
app.use(express.static(publicPath));

// API Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/cart", require("./routes/cartRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "🎂 Cake Nest BakeShop API is running!"
  });
});

// Serve HTML pages
const pages = [
  "index",
  "products",
  "product-detail",
  "cart",
  "checkout",
  "login",
  "register",
  "my-orders",
  "admin-login",
  "admin-dashboard"
];

pages.forEach((page) => {
  app.get(`/${page === "index" ? "" : page}`, (req, res) => {
    const file = page === "index" ? "index.html" : `${page}.html`;
    res.sendFile(path.join(publicPath, file));
  });

  if (page !== "index") {
    app.get(`/${page}.html`, (req, res) => {
      res.sendFile(path.join(publicPath, `${page}.html`));
    });
  }
});

// 404 fallback
app.use((req, res) => {
  res.status(404).sendFile(path.join(publicPath, "index.html"));
});

initDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log("\n🎂 ================================");
      console.log("   Cake Nest BakeShop is running!");
      console.log(`   http://localhost:${PORT}`);
      console.log("🎂 ================================\n");
    });
  })
  .catch((err) => {
    console.error("Database initialization failed:", err);
  });