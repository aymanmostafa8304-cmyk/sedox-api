# Sedox API

API لإدارة العملاء والاشتراكات — Express + PostgreSQL.

## التشغيل

```bash
npm install
cp .env.example .env      # وعدّل القيم
psql -U postgres -d sedox -f sql/schema.sql
npm start                 # أو npm run dev للتشغيل مع إعادة التحميل التلقائي
```

كل الإعدادات في ملف `.env` (شوف `.env.example`). لتوليد هاش كلمة مرور جديدة للأدمن:

```bash
npm run hash-password "كلمة-المرور-الجديدة"
```

## الحماية

كل مسارات `/api/clients` و `/api/subscriptions` و `/api/stats` محمية بتوكن JWT.
ابعت التوكن في كل طلب:

```
Authorization: Bearer <token>
```

لو الواجهة لسه مش جاهزة تبعت التوكن، حط `AUTH_ENABLED=false` في `.env` مؤقتًا.

## المسارات

### فحص

| الطريقة | المسار | الوصف |
|---|---|---|
| GET | `/` | رسالة تشغيل |
| GET | `/health` | حالة السيرفر وقاعدة البيانات |

### تسجيل الدخول

| الطريقة | المسار | الوصف |
|---|---|---|
| POST | `/api/auth/login` | `{ username, password }` → توكن |
| GET | `/api/auth/me` | بيانات المستخدم من التوكن |

### العملاء

| الطريقة | المسار | الوصف |
|---|---|---|
| GET | `/api/clients/list?search=&page=1&limit=50` | قائمة العملاء مع حالة الاشتراك |
| POST | `/api/clients/add` | `{ name, phone, agent_name? }` |
| GET | `/api/clients/:id` | بيانات عميل + آخر اشتراك |
| PUT | `/api/clients/:id` | تعديل `name` / `phone` / `agent_name` (كلها اختيارية) |
| DELETE | `/api/clients/:id` | حذف العميل وكل اشتراكاته |

`status` بيرجع بواحدة من: `active` / `expiring_soon` / `expired` / `no_subscription`.

### الاشتراكات

| الطريقة | المسار | الوصف |
|---|---|---|
| POST | `/api/subscriptions/add` | `{ client_id, end_date }` بصيغة `YYYY-MM-DD` |
| POST | `/api/subscriptions/renew` | `{ client_id, days }` — بيبني على الاشتراك الساري أو من النهاردة لو منتهي |
| GET | `/api/subscriptions/expiring-soon?days=30` | عدد العملاء القريبين من الانتهاء |
| GET | `/api/subscriptions/expiring-soon/list?days=30` | قائمتهم |
| GET | `/api/subscriptions/expired` | عدد العملاء المنتهيين |
| GET | `/api/subscriptions/expired/list` | قائمتهم |
| GET | `/api/subscriptions/client/:id` | سجل اشتراكات عميل |
| DELETE | `/api/subscriptions/:id` | حذف اشتراك |

### الإحصائيات

| الطريقة | المسار | الوصف |
|---|---|---|
| GET | `/api/stats/summary` | أرقام لوحة التحكم في طلب واحد |
| GET | `/api/stats/by-agent` | توزيع العملاء على المندوبين |

## هيكل المشروع

```
config/      إعدادات من .env
middleware/  التحقق من التوكن + معالجة الأخطاء
routes/      auth, clients, subscriptions, stats
sql/         schema.sql + استعلامات مشتركة
utils/       asyncHandler + التحقق من المدخلات
scripts/     أدوات مساعدة
```
