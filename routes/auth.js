const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const config = require("../config");
const asyncHandler = require("../utils/asyncHandler");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

// المستخدم بييجي من ملف .env (بدون قاعدة بيانات حاليًا)
const user = {
  id: 1,
  username: config.auth.adminUsername,
  passwordHash: config.auth.adminPasswordHash,
};

// =======================
//  POST /api/auth/login
// =======================
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { username, password } = req.body || {};

    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "اسم المستخدم وكلمة المرور مطلوبان" });
    }

    const isMatch =
      username === user.username && (await bcrypt.compare(password, user.passwordHash));

    // رسالة واحدة للحالتين عشان ما نكشفش اسم المستخدم الصحيح
    if (!isMatch) {
      return res.status(401).json({ error: "اسم المستخدم أو كلمة المرور غير صحيحة" });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, config.auth.jwtSecret, {
      expiresIn: config.auth.jwtExpiresIn,
    });

    res.json({
      message: "تم تسجيل الدخول بنجاح",
      token,
      user: { id: user.id, username: user.username },
    });
  })
);

// =======================
//  GET /api/auth/me  (جديد)
//  للتأكد إن التوكن لسه صالح
// =======================
router.get("/me", verifyToken, (req, res) => {
  res.json({ user: req.user || { id: user.id, username: user.username } });
});

module.exports = router;
