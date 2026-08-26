const express = require("express");
const pool = require("../db");
const asyncHandler = require("../utils/asyncHandler");
const { LATEST_SUBSCRIPTION, STATUS_EXPRESSION } = require("../sql/latest-subscription");

const router = express.Router();

// =======================
//  GET /api/stats/summary  (جديد)
//  كل أرقام لوحة التحكم في طلب واحد
// =======================
router.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const result = await pool.query(`
      WITH latest AS (${LATEST_SUBSCRIPTION}),
      statuses AS (
        SELECT ${STATUS_EXPRESSION} AS status
        FROM clients c
        LEFT JOIN latest ls ON ls.client_id = c.id
      )
      SELECT
        COUNT(*)::int AS total_clients,
        COUNT(*) FILTER (WHERE status = 'active')::int AS active,
        COUNT(*) FILTER (WHERE status = 'expiring_soon')::int AS expiring_soon,
        COUNT(*) FILTER (WHERE status = 'expired')::int AS expired,
        COUNT(*) FILTER (WHERE status = 'no_subscription')::int AS no_subscription
      FROM statuses
    `);

    res.json(result.rows[0]);
  })
);

// =======================
//  GET /api/stats/by-agent  (جديد)
//  توزيع العملاء على المندوبين
// =======================
router.get(
  "/by-agent",
  asyncHandler(async (req, res) => {
    const result = await pool.query(`
      WITH latest AS (${LATEST_SUBSCRIPTION}),
      statuses AS (
        SELECT
          COALESCE(c.agent_name, 'بدون مندوب') AS agent_name,
          ${STATUS_EXPRESSION} AS status
        FROM clients c
        LEFT JOIN latest ls ON ls.client_id = c.id
      )
      SELECT
        agent_name,
        COUNT(*)::int AS total_clients,
        COUNT(*) FILTER (WHERE status = 'active')::int AS active,
        COUNT(*) FILTER (WHERE status = 'expiring_soon')::int AS expiring_soon,
        COUNT(*) FILTER (WHERE status = 'expired')::int AS expired
      FROM statuses
      GROUP BY agent_name
      ORDER BY total_clients DESC
    `);

    res.json(result.rows);
  })
);

module.exports = router;
