const config = require("../config");

function notFound(req, res) {
  res.status(404).json({ error: `المسار غير موجود: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error(`[${req.method} ${req.originalUrl}]`, err);

  // أخطاء PostgreSQL المعروفة
  if (err.code === "23505") {
    return res.status(409).json({ error: "البيانات مسجلة بالفعل" });
  }

  if (err.code === "23503") {
    return res.status(400).json({ error: "العنصر المرتبط غير موجود" });
  }

  if (err.code === "23502") {
    return res.status(400).json({ error: "بيانات ناقصة" });
  }

  const status = err.status || 500;

  res.status(status).json({
    error: status === 500 ? "Server error" : err.message,
    ...(config.isProduction ? {} : { detail: err.message }),
  });
}

module.exports = { notFound, errorHandler };
