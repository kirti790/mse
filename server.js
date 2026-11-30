require("dotenv").config();

const express = require("express");
const mysql = require("mysql2/promise");

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10
});

async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_state (
      id TINYINT UNSIGNED PRIMARY KEY,
      budget DECIMAL(12, 2) NOT NULL DEFAULT 2000.00,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  await pool.query(`
    INSERT INTO app_state (id, budget)
    VALUES (1, 2000.00)
    ON DUPLICATE KEY UPDATE id = VALUES(id)
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS expenses (
      id VARCHAR(80) PRIMARY KEY,
      name VARCHAR(60) NOT NULL,
      amount DECIMAL(12, 2) NOT NULL,
      category ENUM('Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Other') NOT NULL,
      expense_date VARCHAR(20) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT amount_positive CHECK (amount > 0)
    )
  `);
}

app.get("/api/state", async (req, res, next) => {
  try {
    const [[state]] = await pool.query("SELECT budget FROM app_state WHERE id = 1");
    const [rows] = await pool.query(`
      SELECT id, name, amount, category, expense_date AS date
      FROM expenses
      ORDER BY created_at DESC
    `);
    res.json({
      budget: state ? Number(state.budget) : 2000,
      expenses: rows.map((row) => ({ ...row, amount: Number(row.amount) }))
    });
  } catch (error) {
    next(error);
  }
});

app.put("/api/budget", async (req, res, next) => {
  try {
    const budget = Number(req.body.budget);
    if (!Number.isFinite(budget) || budget < 0) {
      return res.status(400).json({ error: "Budget must be zero or greater." });
    }
    await pool.execute("UPDATE app_state SET budget = ? WHERE id = 1", [budget]);
    res.json({ budget });
  } catch (error) {
    next(error);
  }
});

app.post("/api/expenses", async (req, res, next) => {
  try {
    const { id, name, amount, category, date } = req.body;
    const categories = ["Food", "Transport", "Shopping", "Bills", "Health", "Other"];
    if (
      typeof id !== "string" ||
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 60 ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !categories.includes(category) ||
      typeof date !== "string"
    ) {
      return res.status(400).json({ error: "Invalid expense data." });
    }
    await pool.execute(
      "INSERT INTO expenses (id, name, amount, category, expense_date) VALUES (?, ?, ?, ?, ?)",
      [id, name.trim(), amount, category, date]
    );
    res.status(201).json({ id, name: name.trim(), amount, category, date });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/expenses/:id", async (req, res, next) => {
  try {
    const [result] = await pool.execute("DELETE FROM expenses WHERE id = ?", [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Expense not found." });
    }
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.use(express.static(__dirname));

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ error: "Database service unavailable." });
});

initializeDatabase()
  .then(() => app.listen(port, "0.0.0.0", () => {
    console.log(`Pennywise is running on port ${port}`);
  }))
  .catch((error) => {
    console.error("Could not initialize the database.", error);
    process.exit(1);
  });
