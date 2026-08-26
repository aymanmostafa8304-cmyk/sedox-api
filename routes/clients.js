const express = require("express");
const pool = require("../db");
const asyncHandler = require("../utils/asyncHandler");
const { parseId, cleanText } = require("../utils/validate");
const { LATEST_SUBSCRIPTION, STATUS_EXPRESSION } = require("../sql/latest-subscription");

const router = express.Router();

// =======================
//  GET /api/clients/list
//  بحث + ترقيم صفحات + حالة الاشتراك
//  ?search=&page=1&limit=50
// =======================
router.get(
  "/list",
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const offset = (page - 1) * limit;

    const filter = search ? `WHERE c.name ILIKE $1 OR c.phone ILIKE $1 OR c.agent_name ILIKE $1` : "";
    const filterParams = search ? [`%${search}%`] : [];

    const [rows, total] = await Promise.all([
      pool.query(
        `
        WITH latest AS (${LATEST_SUBSCRIPTION})
        SELECT
          c.id,
          c.name,
          c.phone,
          c.agent_name,
          ls.end_date,
          ${STATUS_EXPRESSION} AS status
        FROM clients c
        LEFT JOIN latest ls ON ls.client_id = c.id
        ${filter}
        ORDER BY c.id DESC
        LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}
      `,
        [...filterParams, limit, offset]
      ),
      pool.query(`SELECT COUNT(*)::int AS count FROM clients c ${filter}`, filterParams),
    ]);

    res.json({
      data: rows.rows,
      pagination: {
        page,
        limit,
        total: total.rows[0].count,
        pages: Math.ceil(total.rows[0].count / limit) || 1,
      },
    });
  })
);

// =======================
//  POST /api/clients/add
// =======================
router.post(
  "/add",
  asyncHandler(async (req, res) => {
    const name = cleanText(req.body.name, 120);
    const phone = cleanText(req.body.phone, 30);
    const agentName = req.body.agent_name ? cleanText(req.body.agent_name, 120) : null;

    if (!name || !phone) {
      return res.status(400).json({ error: "الاسم ورقم الهاتف مطلوبان" });
    }

    const result = await pool.query(
      `
      INSERT INTO clients (name, phone, agent_name)
      VALUES ($1, $2, $3)
      RETURNING id, name, phone, agent_name
    `,
      [name, phone, agentName]
    );

    res.status(201).json({
      message: "تم إضافة العميل بنجاح",
      client: result.rows[0],
    });
  })
);

// =======================
//  GET /api/clients/:id
// =======================
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);

    if (!id) {
      return res.status(400).json({ error: "رقم العميل غير صالح" });
    }

    const result = await pool.query(
      `
      WITH latest AS (${LATEST_SUBSCRIPTION})
      SELECT
        c.id,
        c.name,
        c.phone,
        c.agent_name,
        ls.end_date,
        ${STATUS_EXPRESSION} AS status,
        (ls.end_date - CURRENT_DATE) AS days_left
      FROM clients c
      LEFT JOIN latest ls ON ls.client_id = c.id
      WHERE c.id = $1
    `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "العميل غير موجود" });
    }

    res.json(result.rows[0]);
  })
);

// =======================
//  PUT /api/clients/:id  (جديد)
//  تعديل بيانات العميل — الحقول اختيارية
// =======================
router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);

    if (!id) {
      return res.status(400).json({ error: "رقم العميل غير صالح" });
    }

    const fields = [];
    const values = [];

    if (req.body.name !== undefined) {
      const name = cleanText(req.body.name, 120);
      if (!name) return res.status(400).json({ error: "الاسم غير صالح" });
      values.push(name);
      fields.push(`name = $${values.length}`);
    }

    if (req.body.phone !== undefined) {
      const phone = cleanText(req.body.phone, 30);
      if (!phone) return res.status(400).json({ error: "رقم الهاتف غير صالح" });
      values.push(phone);
      fields.push(`phone = $${values.length}`);
    }

    if (req.body.agent_name !== undefined) {
      const agentName = req.body.agent_name === null ? null : cleanText(req.body.agent_name, 120);
      values.push(agentName);
      fields.push(`agent_name = $${values.length}`);
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: "لا يوجد حقول للتعديل" });
    }

    values.push(id);

    const result = await pool.query(
      `
      UPDATE clients
      SET ${fields.join(", ")}
      WHERE id = $${values.length}
      RETURNING id, name, phone, agent_name
    `,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "العميل غير موجود" });
    }

    res.json({
      message: "تم تعديل بيانات العميل",
      client: result.rows[0],
    });
  })
);

// =======================
//  DELETE /api/clients/:id  (جديد)
//  بيحذف العميل واشتراكاته في معاملة واحدة
// =======================
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);

    if (!id) {
      return res.status(400).json({ error: "رقم العميل غير صالح" });
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      await client.query(`DELETE FROM subscriptions WHERE client_id = $1`, [id]);

      const result = await client.query(`DELETE FROM clients WHERE id = $1 RETURNING id`, [id]);

      if (result.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({ error: "العميل غير موجود" });
      }

      await client.query("COMMIT");
      res.json({ message: "تم حذف العميل" });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  })
);

module.exports = router;
