const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// مستخدم تجريبي (بدون قاعدة بيانات)
const user = {
  id: 1,
  username: "admin",
  password: "$2b$10$TW12lkl4czGfDhI5dijz4.EiTXiDnst7tIexsX81JFmPWGh1EU2Fq"
};


// تسجيل الدخول
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (username !== user.username) {
    return res.status(400).json({ message: "اسم المستخدم غير صحيح" });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(400).json({ message: "كلمة المرور غير صحيحة" });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username },
    "SECRET_KEY",
    { expiresIn: "1d" }
  );

  res.json({
    message: "تم تسجيل الدخول بنجاح",
    token
  });
});

module.exports = router;
