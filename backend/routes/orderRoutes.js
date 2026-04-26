const express = require("express");
const router = express.Router();
const { run, get, all } = require("../database");
const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");

const VALID_STATUSES = [
  "Pending",
  "Confirmed",
  "Preparing",
  "Out for Delivery",
  "Delivered",
  "Cancelled"
];

// PLACE ORDER
router.post("/place", verifyToken, async (req, res) => {
  try {
    const { customer_name, phone, address, payment_method } = req.body;

    if (!customer_name || !phone || !address) {
      return res.status(400).json({ message: "Name, phone and address are required." });
    }

    const cartItems = await all(
      `SELECT c.quantity, p.id as product_id, p.name, p.price, p.stock
       FROM cart c
       JOIN products p ON c.product_id = p.id
       WHERE c.user_id = ?`,
      [req.user.id]
    );

    if (cartItems.length === 0) {
      return res.status(400).json({ message: "Your cart is empty." });
    }

    for (const item of cartItems) {
      if (item.quantity > item.stock) {
        return res.status(400).json({ message: `Insufficient stock for ${item.name}.` });
      }
    }

    const totalAmount = cartItems.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    );

    await run("BEGIN TRANSACTION");

    const orderResult = await run(
      `INSERT INTO orders 
       (user_id, customer_name, phone, address, payment_method, total_amount, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        customer_name,
        phone,
        address,
        payment_method || "Cash on Delivery",
        totalAmount,
        "Pending"
      ]
    );

    const orderId = orderResult.lastID;

    for (const item of cartItems) {
      await run(
        `INSERT INTO order_items (order_id, product_id, quantity, price)
         VALUES (?, ?, ?, ?)`,
        [orderId, item.product_id, item.quantity, item.price]
      );

      await run(
        "UPDATE products SET stock = stock - ? WHERE id = ?",
        [item.quantity, item.product_id]
      );
    }

    await run("DELETE FROM cart WHERE user_id = ?", [req.user.id]);

    await run("COMMIT");

    const order = await get("SELECT * FROM orders WHERE id = ?", [orderId]);

    res.status(201).json({
      message: "Order placed successfully! 🎂",
      order
    });
  } catch (err) {
    await run("ROLLBACK").catch(() => {});
    console.error("PLACE ORDER ERROR:", err);
    res.status(500).json({ message: "Failed to place order. Please try again." });
  }
});

// MY ORDERS
router.get("/my-orders", verifyToken, async (req, res) => {
  try {
    const orders = await all(
      "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC",
      [req.user.id]
    );

    const ordersWithItems = [];

    for (const order of orders) {
      const items = await all(
        `SELECT oi.quantity, oi.price, p.name, p.image
         FROM order_items oi
         JOIN products p ON oi.product_id = p.id
         WHERE oi.order_id = ?`,
        [order.id]
      );

      ordersWithItems.push({ ...order, items });
    }

    res.json(ordersWithItems);
  } catch (err) {
    console.error("MY ORDERS ERROR:", err);
    res.status(500).json({ message: "Failed to load orders." });
  }
});

// ADMIN ALL ORDERS
router.get("/admin/all", verifyAdmin, async (req, res) => {
  try {
    const orders = await all(
      `SELECT o.*, u.name as user_name, u.email as user_email
       FROM orders o
       JOIN users u ON o.user_id = u.id
       ORDER BY o.created_at DESC`
    );

    const ordersWithItems = [];

    for (const order of orders) {
      const items = await all(
        `SELECT oi.quantity, oi.price, p.name, p.image
         FROM order_items oi
         JOIN products p ON oi.product_id = p.id
         WHERE oi.order_id = ?`,
        [order.id]
      );

      ordersWithItems.push({ ...order, items });
    }

    res.json(ordersWithItems);
  } catch (err) {
    console.error("ADMIN ORDERS ERROR:", err);
    res.status(500).json({ message: "Failed to load admin orders." });
  }
});

// ADMIN UPDATE ORDER STATUS
router.put("/admin/status/:id", verifyAdmin, async (req, res) => {
  try {
    const { status } = req.body;

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status value." });
    }

    const order = await get("SELECT id FROM orders WHERE id = ?", [req.params.id]);

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    await run("UPDATE orders SET status = ? WHERE id = ?", [
      status,
      req.params.id
    ]);

    res.json({ message: `Order status updated to "${status}"` });
  } catch (err) {
    console.error("UPDATE ORDER STATUS ERROR:", err);
    res.status(500).json({ message: "Failed to update order status." });
  }
});

module.exports = router;