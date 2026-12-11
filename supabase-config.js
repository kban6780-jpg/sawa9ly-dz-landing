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
window.SUPABASE_ANON_KEY = ""; //https://etyuodugjlojppetdvcs.supabase.co/rest/v1/
window.SUPABASE_TABLE = "orders";

// أسماء الأعمدة في جدولك (14 خانة) — القيم اليمين داخل "" هي أسماء الأعمدة الحقيقية
window.SUPABASE_COLUMNS = {
  name: "name",             // الاسم
  phone: "phone",           // الهاتف
  phone2: "phone2",         // هاتف ثانٍ
  wilaya: "wilaya",         // الولاية
  commune: "commune",       // البلدية
  products: "products",     // المنتجات (نص مفصّل)
  quantity: "quantity",     // الكمية
  total_before: "total_before", // المجموع قبل العمولة
  commission: "commission",       // العمولة
  total_after: "total_after",     // المجموع بعد العمولة
  referral: "referral",           // رابط الإحالة r=114725
  referral_url: "referral_url",   // رابط المنتج الكامل
  status: "status",               // الحالة
  source: "source"                // المصدر
};

// ملاحظة RLS: لكي تدخل الطلبات من الصفحة، جدول orders لازم يقبل إدخال من anon.
// في Supabase → SQL Editor نفّذ مرة واحدة:
//   create policy "allow anon inserts" on public.orders for insert to anon with check (true);
// إذا كان الـ RLS مطفيًا، لا حاجة للسطر أعلاه.
