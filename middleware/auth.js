const jwt = require("jsonwebtoken");
const config = require("../config");

// بيتحقق من التوكن في هيدر Authorization: Bearer <token>
function verifyToken(req, res, next) {
  if (!config.auth.enabled) {
    return next();
  }

  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "مطلوب تسجيل الدخول" });
  }

  try {
    req.user = jwt.verify(token, config.auth.jwtSecret);
    next();
  } catch (err) {
    res.status(401).json({ error: "التوكن غير صالح أو منتهي" });
  }
}

module.exports = { verifyToken };
