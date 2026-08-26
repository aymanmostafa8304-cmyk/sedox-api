const { Pool, types } = require("pg");
const config = require("./config");

// نرجّع عمود DATE كنص YYYY-MM-DD بدل كائن Date
// عشان التاريخ ما يتزحلقش يوم حسب توقيت السيرفر أو المتصفح
types.setTypeParser(types.builtins.DATE, (value) => value);

// كل بيانات الاتصال بتيجي من ملف .env (شوف .env.example)
const pool = new Pool(
  config.db.connectionString
    ? { connectionString: config.db.connectionString, ssl: config.db.ssl }
    : {
        host: config.db.host,
        port: config.db.port,
        user: config.db.user,
        password: config.db.password,
        database: config.db.database,
        ssl: config.db.ssl,
      }
);

pool.on("error", (err) => {
  console.error("Unexpected database pool error:", err);
});

module.exports = pool;
