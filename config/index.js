require("dotenv").config();

function required(name, fallback) {
  const value = process.env[name] ?? fallback;

  if (value === undefined || value === "") {
    throw new Error(
      `Missing required environment variable: ${name}. راجع ملف .env.example`
    );
  }

  return value;
}

const isProduction = process.env.NODE_ENV === "production";

const jwtSecret = required("JWT_SECRET", isProduction ? undefined : "dev_secret_change_me");

if (isProduction && jwtSecret.startsWith("change_me")) {
  throw new Error("JWT_SECRET must be changed before running in production");
}

module.exports = {
  isProduction,
  port: Number(process.env.PORT || 5000),

  db: {
    connectionString: process.env.DATABASE_URL || undefined,
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "password",
    database: process.env.DB_NAME || "sedox",
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
  },

  auth: {
    enabled: process.env.AUTH_ENABLED !== "false",
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
    adminUsername: process.env.ADMIN_USERNAME || "admin",
    adminPasswordHash:
      process.env.ADMIN_PASSWORD_HASH ||
      "$2b$10$TW12lkl4czGfDhI5dijz4.EiTXiDnst7tIexsX81JFmPWGh1EU2Fq",
  },

  corsOrigin: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
    : "*",
};
