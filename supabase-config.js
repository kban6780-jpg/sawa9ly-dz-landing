// ============================================================
// Sawa9ly DZ — Supabase config (توصيل الطلبات بالجدول)
// ============================================================
// 1) افتح لوحة Supabase → Project Settings → API
// 2) انسخ:  Project URL  +  anon public key
// 3) الصقهم هنا (المفتاح العام anon آمن للنشر — هو مصمم للعموم
//    مع RLS، لا تبعثه في الشات، الصقه هنا فقط)
// 4) تأكد أن أسماء الأعمدة أدناه مطابقة لجدول public.orders
//    (Supabase → Table Editor → orders) — عدّل اليمين فقط
// ============================================================
window.SUPABASE_URL = "https://etyuodugjlojppetdvcs.supabase.co";
window.SUPABASE_ANON_KEY = "sb_publishable_ncZgM8Hll3fv2r2ebOiPPg_yCXFfJ3y"; // <<<< Karim: الصق هنا anon public key من اللوحة
window.SUPABASE_TABLE = "orders";

// أسماء الأعمدة في جدولك (14 خانة) — القيم اليمين داخل "" هي أسماء الأعمدة الحقيقية
window.SUPABASE_COLUMNS = {
  name: "customer_name",            // الاسم
  phone: "phone",                   // الهاتف
  wilaya: "wilaya",                 // الولاية
  commune: "commune",               // البلدية
  products: "items",                // المنتجات (نص مفصّل)
  quantity: "quantity",             // الكمية
  total_before: "total_before_commission", // المجموع قبل العمولة
  commission: "commission",         // العمولة
  total_after: "total_after_commission",   // المجموع بعد العمولة
  referral: "referral",             // رابط الإحالة r=114725
  status: "status",                 // الحالة
  source: "source"                  // المصدر
};

// ملاحظة RLS: لكي تدخل الطلبات من الصفحة، جدول orders لازم يقبل إدخال من anon.
// في Supabase → SQL Editor نفّذ مرة واحدة:
//   create policy "allow anon inserts" on public.orders for insert to anon with check (true);
// إذا كان الـ RLS مطفيًا، لا حاجة للسطر أعلاه.
