const express = require("express");
const router = express.Router();
const { run, get, all } = require("../database");
const { verifyAdmin } = require("../middleware/authMiddleware");

// GET all products
router.get("/", async (req, res) => {
  try {
    const { category, search } = req.query;

    let query = "SELECT * FROM products WHERE 1=1";
    const params = [];

    if (category && category !== "All") {
      query += " AND category = ?";
      params.push(category);
    }

    if (search) {
      query += " AND (name LIKE ? OR description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    query += " ORDER BY created_at DESC";

    const products = await all(query, params);
    res.json(products);
  } catch (err) {
    console.error("PRODUCTS ERROR:", err);
    res.status(500).json({ message: "Failed to load products." });
  }
});

// GET single product
router.get("/:id", async (req, res) => {
  try {
    const product = await get("SELECT * FROM products WHERE id = ?", [req.params.id]);

    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    res.json(product);
  } catch (err) {
    console.error("PRODUCT DETAIL ERROR:", err);
    res.status(500).json({ message: "Failed to load product." });
  }
});

// ADD product - admin only
router.post("/", verifyAdmin, async (req, res) => {
  try {
    const { name, description, price, category, image, stock } = req.body;

    if (!name || !price || !category) {
      return res.status(400).json({ message: "Name, price and category are required." });
    }

    const result = await run(
      "INSERT INTO products (name, description, price, category, image, stock) VALUES (?, ?, ?, ?, ?, ?)",
      [name, description || "", price, category, image || "", stock || 10]
    );

    const product = await get("SELECT * FROM products WHERE id = ?", [result.lastID]);

    res.status(201).json({
      message: "Product added successfully!",
      product
    });
  } catch (err) {
    console.error("ADD PRODUCT ERROR:", err);
    res.status(500).json({ message: "Failed to add product." });
  }
});

// UPDATE product - admin only
router.put("/:id", verifyAdmin, async (req, res) => {
  try {
    const { name, description, price, category, image, stock } = req.body;

    const product = await get("SELECT * FROM products WHERE id = ?", [req.params.id]);

    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    await run(
      "UPDATE products SET name = ?, description = ?, price = ?, category = ?, image = ?, stock = ? WHERE id = ?",
      [
        name || product.name,
        description || product.description,
        price || product.price,
        category || product.category,
        image || product.image,
        stock ?? product.stock,
        req.params.id
      ]
    );

    const updatedProduct = await get("SELECT * FROM products WHERE id = ?", [req.params.id]);

    res.json({
      message: "Product updated successfully!",
      product: updatedProduct
    });
  } catch (err) {
    console.error("UPDATE PRODUCT ERROR:", err);
    res.status(500).json({ message: "Failed to update product." });
  }
});

// DELETE product - admin only
router.delete("/:id", verifyAdmin, async (req, res) => {
  try {
    const product = await get("SELECT * FROM products WHERE id = ?", [req.params.id]);

    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    await run("DELETE FROM products WHERE id = ?", [req.params.id]);

    res.json({ message: "Product deleted successfully!" });
  } catch (err) {
    console.error("DELETE PRODUCT ERROR:", err);
    res.status(500).json({ message: "Failed to delete product." });
  }
});

module.exports = router;