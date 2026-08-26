// أدوات تحقق بسيطة من المدخلات

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function parseDays(value) {
  const days = Number(value);
  return Number.isInteger(days) && days > 0 && days <= 3650 ? days : null;
}

// بيقبل التاريخ بصيغة YYYY-MM-DD فقط
function parseDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : value;
}

function cleanText(value, maxLength) {
  if (typeof value !== "string") return null;

  const text = value.trim();
  return text.length === 0 || text.length > maxLength ? null : text;
}

module.exports = { parseId, parseDays, parseDate, cleanText };
