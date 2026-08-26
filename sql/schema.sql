-- =======================
--  Sedox API — قاعدة البيانات
--  التشغيل: psql -U postgres -d sedox -f sql/schema.sql
-- =======================

CREATE TABLE IF NOT EXISTS clients (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(120) NOT NULL,
  phone      VARCHAR(30)  NOT NULL,
  agent_name VARCHAR(120),
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id         SERIAL PRIMARY KEY,
  client_id  INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  end_date   DATE    NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- فهارس تسرّع استعلامات الاشتراكات والبحث
CREATE INDEX IF NOT EXISTS idx_subscriptions_client_end
  ON subscriptions (client_id, end_date DESC);

CREATE INDEX IF NOT EXISTS idx_subscriptions_end_date
  ON subscriptions (end_date);

CREATE INDEX IF NOT EXISTS idx_clients_phone ON clients (phone);
CREATE INDEX IF NOT EXISTS idx_clients_agent ON clients (agent_name);
