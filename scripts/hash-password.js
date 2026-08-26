// توليد هاش bcrypt لكلمة مرور جديدة
// الاستخدام: node scripts/hash-password.js "my-password"
const bcrypt = require("bcryptjs");

const password = process.argv[2];

if (!password) {
  console.error('الاستخدام: node scripts/hash-password.js "your-password"');
  process.exit(1);
}

console.log(bcrypt.hashSync(password, 10));
