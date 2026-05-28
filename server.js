// =======================
//  S E D O X   A P I
// =======================

const express = require("express");
const cors = require("cors");
const pool = require("./db"); // اتصال قاعدة البيانات

const app = express();

app.use(cors());
app.use(express.json());

// =======================
//  فحص السيرفر
// =======================
app.get("/", (req, res) => {
  res.json({ message: "Sedox API is running..." });
});


// =======================
//  قائمة العملاء
// =======================
app.get("/api/clients/list", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, phone, agent_name
      FROM clients
      ORDER BY id DESC
    `);

    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});


// =======================
//  إضافة عميل جديد
// =======================
app.post("/api/clients/add", async (req, res) => {
  const { name, phone, agent_name } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ error: "Name and phone are required" });
  }

  try {
    const result = await pool.query(
      `
      INSERT INTO clients (name, phone, agent_name)
      VALUES ($1, $2, $3)
      RETURNING *
    `,
      [name, phone, agent_name || null]
    );

    res.json({
      message: "Client added successfully",
      client: result.rows[0],
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});


// =======================
//  إضافة اشتراك جديد
// =======================
app.post("/api/subscriptions/add", async (req, res) => {
  const { client_id, end_date } = req.body;

  if (!client_id || !end_date) {
    return res.status(400).json({ error: "client_id and end_date are required" });
  }

  try {
    const result = await pool.query(
      `
      INSERT INTO subscriptions (client_id, end_date)
      VALUES ($1, $2)
      RETURNING *
    `,
      [client_id, end_date]
    );

    res.json({
      message: "Subscription added successfully",
      subscription: result.rows[0],
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});


// =======================
//  الاشتراكات: قريبة الانتهاء
// =======================
app.get("/api/subscriptions/expiring-soon", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT COUNT(DISTINCT client_id) AS count
      FROM subscriptions
      WHERE end_date <= CURRENT_DATE + INTERVAL '30 days'
        AND end_date >= CURRENT_DATE
    `);

    res.json({ count: Number(result.rows[0].count) || 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.get("/api/subscriptions/expiring-soon/list", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        c.id AS client_id,
        c.name,
        c.phone,
        c.agent_name,
        s.end_date,
        (s.end_date - CURRENT_DATE) AS days_left
      FROM clients c
      JOIN subscriptions s ON s.client_id = c.id
      WHERE s.end_date <= CURRENT_DATE + INTERVAL '30 days'
        AND s.end_date >= CURRENT_DATE
      ORDER BY s.end_date ASC
    `);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});


// =======================
//  الاشتراكات: المنتهية
// =======================
app.get("/api/subscriptions/expired", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT COUNT(DISTINCT client_id) AS count
      FROM subscriptions
      WHERE end_date < CURRENT_DATE
    `);

    res.json({ count: Number(result.rows[0].count) || 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.get("/api/subscriptions/expired/list", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        c.id AS client_id,
        c.name,
        c.phone,
        c.agent_name,
        s.end_date,
        (CURRENT_DATE - s.end_date) AS days_expired
      FROM clients c
      JOIN subscriptions s ON s.client_id = c.id
      WHERE s.end_date < CURRENT_DATE
      ORDER BY s.end_date ASC
    `);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});


// =======================
//  بيانات عميل واحد
// =======================
app.get("/api/clients/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `
      SELECT 
        c.id,
        c.name,
        c.phone,
        c.agent_name,
        (
          SELECT end_date 
          FROM subscriptions 
          WHERE client_id = c.id
          ORDER BY end_date DESC
          LIMIT 1
        ) AS end_date
      FROM clients c
      WHERE c.id = $1
    `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Client not found" });
    }

    res.json(result.rows[0]);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});


// =======================
//  تجديد الاشتراك
// =======================
app.post("/api/subscriptions/renew", async (req, res) => {
  const { client_id, days } = req.body;

  if (!client_id || !days) {
    return res.status(400).json({ error: "client_id and days are required" });
  }

  try {
    const sub = await pool.query(
      `
      SELECT end_date 
      FROM subscriptions
      WHERE client_id = $1
      ORDER BY end_date DESC
      LIMIT 1
    `,
      [client_id]
    );

    const today = new Date();
    let baseDate;

    if (sub.rows.length === 0) {
      baseDate = today;
    } else {
      const lastEnd = new Date(sub.rows[0].end_date);
      baseDate = lastEnd < today ? today : lastEnd;
    }

    const newEndDate = new Date(baseDate);
    newEndDate.setDate(newEndDate.getDate() + Number(days));

    await pool.query(
      `
      INSERT INTO subscriptions (client_id, end_date)
      VALUES ($1, $2)
    `,
      [client_id, newEndDate]
    );

    res.json({ message: "Subscription renewed" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});


// =======================
//  تشغيل السيرفر
// =======================
const PORT = 5000;

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});
