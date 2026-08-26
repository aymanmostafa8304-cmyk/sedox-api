const express = require("express");
const pool = require("../db");
const asyncHandler = require("../utils/asyncHandler");
const { parseId, parseDays, parseDate } = require("../utils/validate");
const { LATEST_SUBSCRIPTION } = require("../sql/latest-subscription");

const router = express.Router();

// نافذة التنبيه بالانتهاء (بالأيام) — يمكن تمريرها ?days=15
const DEFAULT_WINDOW_DAYS = 30;

function windowDays(req) {
  return parseDays(req.query.days) || DEFAULT_WINDOW_DAYS;
}

// =======================
//  POST /api/subscriptions/add
// =======================
router.post(
  "/add",
  asyncHandler(async (req, res) => {
    const clientId = parseId(req.body.client_id);
    const endDate = parseDate(req.body.end_date);

    if (!clientId) {
      return res.status(400).json({ error: "رقم العميل غير صالح" });
    }

    if (!endDate) {
      return res.status(400).json({ error: "تاريخ الانتهاء مطلوب بصيغة YYYY-MM-DD" });
    }

    const exists = await pool.query(`SELECT id FROM clients WHERE id = $1`, [clientId]);

    if (exists.rows.length === 0) {
      return res.status(404).json({ error: "العميل غير موجود" });
    }

    const result = await pool.query(
      `
      INSERT INTO subscriptions (client_id, end_date)
      VALUES ($1, $2)
      RETURNING id, client_id, end_date
    `,
      [clientId, endDate]
    );

    res.status(201).json({
      message: "تم إضافة الاشتراك بنجاح",
      subscription: result.rows[0],
    });
  })
);

// =======================
//  POST /api/subscriptions/renew
//  الحساب بيتم داخل قاعدة البيانات لتفادي مشاكل التوقيت
// =======================
router.post(
  "/renew",
  asyncHandler(async (req, res) => {
    const clientId = parseId(req.body.client_id);
    const days = parseDays(req.body.days);

    if (!clientId) {
      return res.status(400).json({ error: "رقم العميل غير صالح" });
    }

    if (!days) {
      return res.status(400).json({ error: "عدد الأيام يجب أن يكون رقمًا صحيحًا موجبًا" });
    }

    const exists = await pool.query(`SELECT id FROM clients WHERE id = $1`, [clientId]);

    if (exists.rows.length === 0) {
      return res.status(404).json({ error: "العميل غير موجود" });
    }

    // لو الاشتراك القديم لسه ساري: نبني عليه، ولو منتهي: نبدأ من النهاردة
    const result = await pool.query(
      `
      INSERT INTO subscriptions (client_id, end_date)
      SELECT
        $1::int,
        (GREATEST(COALESCE(MAX(end_date), CURRENT_DATE), CURRENT_DATE)::date + $2::int)
      FROM subscriptions
      WHERE client_id = $1::int
      RETURNING id, client_id, end_date
    `,
      [clientId, days]
    );

    res.status(201).json({
      message: "تم تجديد الاشتراك",
      subscription: result.rows[0],
    });
  })
);

// =======================
//  GET /api/subscriptions/expiring-soon
// =======================
router.get(
  "/expiring-soon",
  asyncHandler(async (req, res) => {
    const result = await pool.query(
      `
      WITH latest AS (${LATEST_SUBSCRIPTION})
      SELECT COUNT(*)::int AS count
      FROM latest
      WHERE end_date >= CURRENT_DATE
        AND end_date <= CURRENT_DATE + ($1::int * INTERVAL '1 day')
    `,
      [windowDays(req)]
    );

    res.json({ count: result.rows[0].count });
  })
);

router.get(
  "/expiring-soon/list",
  asyncHandler(async (req, res) => {
    const result = await pool.query(
      `
      WITH latest AS (${LATEST_SUBSCRIPTION})
      SELECT
        c.id AS client_id,
        c.name,
        c.phone,
        c.agent_name,
        ls.end_date,
        (ls.end_date - CURRENT_DATE) AS days_left
      FROM clients c
      JOIN latest ls ON ls.client_id = c.id
      WHERE ls.end_date >= CURRENT_DATE
        AND ls.end_date <= CURRENT_DATE + ($1::int * INTERVAL '1 day')
      ORDER BY ls.end_date ASC
    `,
      [windowDays(req)]
    );

    res.json(result.rows);
  })
);

// =======================
//  GET /api/subscriptions/expired
// =======================
router.get(
  "/expired",
  asyncHandler(async (req, res) => {
    const result = await pool.query(`
      WITH latest AS (${LATEST_SUBSCRIPTION})
      SELECT COUNT(*)::int AS count
      FROM latest
      WHERE end_date < CURRENT_DATE
    `);

    res.json({ count: result.rows[0].count });
  })
);

router.get(
  "/expired/list",
  asyncHandler(async (req, res) => {
    const result = await pool.query(`
      WITH latest AS (${LATEST_SUBSCRIPTION})
      SELECT
        c.id AS client_id,
        c.name,
        c.phone,
        c.agent_name,
        ls.end_date,
        (CURRENT_DATE - ls.end_date) AS days_expired
      FROM clients c
      JOIN latest ls ON ls.client_id = c.id
      WHERE ls.end_date < CURRENT_DATE
      ORDER BY ls.end_date ASC
    `);

    res.json(result.rows);
  })
);

// =======================
//  GET /api/subscriptions/client/:id  (جديد)
//  كل اشتراكات العميل (سجل التجديدات)
// =======================
router.get(
  "/client/:id",
  asyncHandler(async (req, res) => {
    const clientId = parseId(req.params.id);

    if (!clientId) {
      return res.status(400).json({ error: "رقم العميل غير صالح" });
    }

    const result = await pool.query(
      `
      SELECT id, client_id, end_date, (end_date - CURRENT_DATE) AS days_left
      FROM subscriptions
      WHERE client_id = $1
      ORDER BY end_date DESC, id DESC
    `,
      [clientId]
    );

    res.json(result.rows);
  })
);

// =======================
//  DELETE /api/subscriptions/:id  (جديد)
// =======================
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);

    if (!id) {
      return res.status(400).json({ error: "رقم الاشتراك غير صالح" });
    }

    const result = await pool.query(`DELETE FROM subscriptions WHERE id = $1 RETURNING id`, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "الاشتراك غير موجود" });
    }

    res.json({ message: "تم حذف الاشتراك" });
  })
);

module.exports = router;
