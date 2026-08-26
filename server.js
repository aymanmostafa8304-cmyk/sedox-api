// =======================
//  S E D O X   A P I
// =======================

const express = require("express");
const cors = require("cors");

const config = require("./config");
const pool = require("./db");
const { verifyToken } = require("./middleware/auth");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/auth");
const clientsRoutes = require("./routes/clients");
const subscriptionsRoutes = require("./routes/subscriptions");
const statsRoutes = require("./routes/stats");

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: "1mb" }));

// =======================
//  فحص السيرفر
// =======================
app.get("/", (req, res) => {
  res.json({ message: "Sedox API is running..." });
});

// فحص السيرفر + قاعدة البيانات
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (err) {
    res.status(503).json({ status: "error", database: "disconnected" });
  }
});

// =======================
//  المسارات
// =======================
app.use("/api/auth", authRoutes);

// كل المسارات تحت دي محمية بالتوكن (يمكن تعطيلها مؤقتًا بـ AUTH_ENABLED=false)
app.use("/api/clients", verifyToken, clientsRoutes);
app.use("/api/subscriptions", verifyToken, subscriptionsRoutes);
app.use("/api/stats", verifyToken, statsRoutes);

// =======================
//  معالجة الأخطاء
// =======================
app.use(notFound);
app.use(errorHandler);

// =======================
//  تشغيل السيرفر
// =======================
const server = app.listen(config.port, () => {
  console.log(`API running on http://localhost:${config.port}`);
  console.log(`Auth: ${config.auth.enabled ? "enabled" : "DISABLED"}`);
});

// إغلاق نظيف للسيرفر واتصالات قاعدة البيانات
function shutdown(signal) {
  console.log(`${signal} received, shutting down...`);

  server.close(() => {
    pool.end().then(() => process.exit(0));
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

module.exports = app;
