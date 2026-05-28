const { Pool } = require("pg");

const pool = new Pool({
  user: "postgres",       // اسم المستخدم في PostgreSQL
  host: "localhost",      // السيرفر
  database: "sedox",      // اسم قاعدة البيانات
  password: "password",   // كلمة المرور
  port: 5432,             // المنفذ الافتراضي
});

module.exports = pool;
