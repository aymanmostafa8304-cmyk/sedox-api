// آخر اشتراك لكل عميل (أحدث end_date)
// بنستخدمه في كل الاستعلامات عشان العميل ما يتكررش لو عنده أكتر من اشتراك
const LATEST_SUBSCRIPTION = `
  SELECT DISTINCT ON (client_id) client_id, id AS subscription_id, end_date
  FROM subscriptions
  ORDER BY client_id, end_date DESC, id DESC
`;

// حالة العميل بناءً على آخر اشتراك
const STATUS_EXPRESSION = `
  CASE
    WHEN ls.end_date IS NULL THEN 'no_subscription'
    WHEN ls.end_date < CURRENT_DATE THEN 'expired'
    WHEN ls.end_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'expiring_soon'
    ELSE 'active'
  END
`;

module.exports = { LATEST_SUBSCRIPTION, STATUS_EXPRESSION };
