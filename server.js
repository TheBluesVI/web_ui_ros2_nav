import express from "express";
import cors from "cors";
import mysql from "mysql2/promise";

const app = express();

app.use(cors());
app.use(express.json());

const db = await mysql.createPool({
  host: "localhost",
  user: "tb3user",
  password: "Anhminh882004@",
  database: "amr_db",
});

app.get("/stations", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT name, status, position FROM stations"
    );
    res.json(rows);
  } catch (error) {
    console.error("GET /stations error:", error);
    res.status(500).json({ error: "Database error" });
  }
});

app.patch("/stations/set-position", async (req, res) => {
  const conn = await db.getConnection();

  try {
    const { name, position } = req.body;

    if (!name || !position) {
      return res.status(400).json({ error: "Missing name or position" });
    }

    const trimmedName = String(name).trim();
    const trimmedPosition = String(position).trim();

    if (!trimmedName || !trimmedPosition) {
      return res.status(400).json({ error: "Invalid name or position" });
    }

    await conn.beginTransaction();

    const [existingRows] = await conn.query(
      "SELECT name FROM stations WHERE name = ?",
      [trimmedName]
    );

    if (existingRows.length > 0) {
      await conn.query(
        "UPDATE stations SET position = ? WHERE name = ?",
        [trimmedPosition, trimmedName]
      );
    } else {
      await conn.query(
        "INSERT INTO stations (name, status, position) VALUES (?, ?, ?)",
        [trimmedName, "off", trimmedPosition]
      );
    }

    await conn.commit();

    const [rows] = await conn.query(
      "SELECT name, status, position FROM stations WHERE name = ?",
      [trimmedName]
    );

    res.json(rows[0]);
  } catch (error) {
    await conn.rollback();
    console.error("PATCH /stations/set-position error:", error);
    res.status(500).json({ error: "Database error" });
  } finally {
    conn.release();
  }
});

app.patch("/stations/go", async (req, res) => {
  const conn = await db.getConnection();

  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Missing station name" });
    }

    await conn.beginTransaction();

    await conn.query("UPDATE stations SET status = 'off'");

    const [result] = await conn.query(
      "UPDATE stations SET status = 'on' WHERE name = ?",
      [name]
    );

    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ error: "Station not found" });
    }

    await conn.commit();

    const [rows] = await conn.query(
      "SELECT name, status, position FROM stations"
    );

    res.json(rows);
  } catch (error) {
    await conn.rollback();
    console.error("PATCH /stations/go error:", error);
    res.status(500).json({ error: "Database error" });
  } finally {
    conn.release();
  }
});

app.patch("/stations/reset-status", async (req, res) => {
  try {
    await db.query("UPDATE stations SET status = 'off'");

    const [rows] = await db.query(
      "SELECT name, status, position FROM stations"
    );

    res.json(rows);
  } catch (error) {
    console.error("PATCH /stations/reset-status error:", error);
    res.status(500).json({ error: "Database error" });
  }
});

app.delete("/stations/:name", async (req, res) => {
  const conn = await db.getConnection();

  try {
    const { name } = req.params;

    await conn.beginTransaction();

    const [result] = await conn.query(
      "DELETE FROM stations WHERE name = ?",
      [name]
    );

    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ error: "Station not found" });
    }

    await conn.commit();

    const [rows] = await db.query(
      "SELECT name, status, position FROM stations"
    );

    res.json(rows);
  } catch (error) {
    await conn.rollback();
    console.error("DELETE /stations/:name error:", error);
    res.status(500).json({ error: "Database error" });
  } finally {
    conn.release();
  }
});

app.delete("/stations", async (req, res) => {
  try {
    await db.query("DELETE FROM stations");
    res.json({ message: "All stations deleted" });
  } catch (error) {
    console.error("DELETE /stations error:", error);
    res.status(500).json({ error: "Database error" });
  }
});

app.listen(3001, () => {
  console.log("Backend running at http://localhost:3001");
});