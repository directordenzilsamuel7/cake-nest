const express = require("express");
const router = express.Router();
const { run, get, all } = require("../database");
const { verifyToken } = require("../middleware/authMiddleware");

// GET /api/cart
router.get("/", verifyToken, async (req, res) => {
  try {
    const cartItems = await all(
      `SELECT c.id, c.quantity, p.id as product_id, p.name, p.price, p.image, p.stock
       FROM cart c
       JOIN products p ON c.product_id = p.id
       WHERE c.user_id = ?`,
      [req.user.id]
    );

    res.json(cartItems);
  } catch (err) {
    console.error("GET CART ERROR:", err);
    res.status(500).json({ message: "Failed to load cart." });
  }
});

// POST /api/cart/add
router.post("/add", verifyToken, async (req, res) => {
  try {
    const { product_id, quantity = 1 } = req.body;

    if (!product_id) {
      return res.status(400).json({ message: "Product ID is required." });
    }

    const product = await get("SELECT * FROM products WHERE id = ?", [product_id]);

    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    if (product.stock < 1) {
      return res.status(400).json({ message: "Product is out of stock." });
    }

    const existing = await get(
      "SELECT * FROM cart WHERE user_id = ? AND product_id = ?",
      [req.user.id, product_id]
    );

    if (existing) {
      const newQty = Number(existing.quantity) + Number(quantity);

      if (newQty > product.stock) {
        return res.status(400).json({
          message: `Only ${product.stock} units available.`
        });
      }

      await run("UPDATE cart SET quantity = ? WHERE id = ?", [
        newQty,
        existing.id
      ]);
    } else {
      await run(
        "INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)",
        [req.user.id, product_id, quantity]
      );
    }

    res.json({ message: "Added to cart!" });
  } catch (err) {
    console.error("ADD CART ERROR:", err);
    res.status(500).json({ message: "Failed to add to cart." });
  }
});

// PUT /api/cart/update/:id
router.put("/update/:id", verifyToken, async (req, res) => {
  try {
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({ message: "Quantity must be at least 1." });
    }

    const cartItem = await get(
      "SELECT * FROM cart WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );

    if (!cartItem) {
      return res.status(404).json({ message: "Cart item not found." });
    }

    const product = await get("SELECT stock FROM products WHERE id = ?", [
      cartItem.product_id
    ]);

    if (quantity > product.stock) {
      return res.status(400).json({
        message: `Only ${product.stock} units available.`
      });
    }

    await run("UPDATE cart SET quantity = ? WHERE id = ?", [
      quantity,
      req.params.id
    ]);

    res.json({ message: "Cart updated!" });
  } catch (err) {
    console.error("UPDATE CART ERROR:", err);
    res.status(500).json({ message: "Failed to update cart." });
  }
});

// DELETE /api/cart/remove/:id
router.delete("/remove/:id", verifyToken, async (req, res) => {
  try {
    const cartItem = await get(
      "SELECT id FROM cart WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );

    if (!cartItem) {
      return res.status(404).json({ message: "Cart item not found." });
    }

    await run("DELETE FROM cart WHERE id = ?", [req.params.id]);

    res.json({ message: "Item removed from cart." });
  } catch (err) {
    console.error("REMOVE CART ERROR:", err);
    res.status(500).json({ message: "Failed to remove cart item." });
  }
});

// DELETE /api/cart/clear
router.delete("/clear", verifyToken, async (req, res) => {
  try {
    await run("DELETE FROM cart WHERE user_id = ?", [req.user.id]);
    res.json({ message: "Cart cleared." });
  } catch (err) {
    console.error("CLEAR CART ERROR:", err);
    res.status(500).json({ message: "Failed to clear cart." });
  }
});

module.exports = router;