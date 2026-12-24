# لحظة — دليل النشر على Cloudflare Pages (بالعربية)

هذه الحزمة مهيأة للنشر من GitHub إلى Cloudflare Pages مع Pages Functions. لا تحذف أو توقف موقع GitHub Pages الحالي قبل نجاح الاختبارات على رابط `pages.dev`.

## قبل البدء

- احتفظ بنسخة احتياطية من مستودع GitHub الحالي.
- سنستخدم فرعًا مستقلًا باسم `cloudflare-backend` حتى لا يتغير الموقع الحالي المنشور من فرع `main`.
- انسخ **محتويات** مجلد `lahza-site` إلى جذر المستودع، ولا تنسخ مجلد `lahza-site` نفسه كمجلد فرعي.
- لا تضع كلمات مرور أو مفاتيح سرية في ملفات الموقع أو GitHub.

## 1) تجهيز نسخة منفصلة في GitHub

1. نزّل ملف `LAHZA-cloudflare-ready.zip` وفك ضغطه على جهازك.
2. افتح GitHub Desktop وثبّته إن لم يكن موجودًا.
3. من GitHub Desktop اختر `File > Clone repository` واختر مستودع الموقع الحالي.
4. اختر `Current Branch > New Branch` وأنشئ فرعًا اسمه `cloudflare-backend`.
5. افتح مجلد المستودع المحلي من `Show in Finder` أو `Show in Explorer`.
6. انسخ كل الملفات والمجلدات الموجودة داخل مجلد `lahza-site` من الحزمة إلى مجلد المستودع. وافق على استبدال الملفات المتطابقة، ولا تحذف مجلد `.git` المخفي.
7. ارجع إلى GitHub Desktop، اكتب رسالة `Prepare LAHZA Cloudflare backend` ثم اختر `Commit to cloudflare-backend` وبعدها `Push origin`.

بهذا يظل فرع `main` كما هو، ويظل نشر GitHub Pages الحالي دون تغيير.

## 2) إنشاء حساب Cloudflare وربط GitHub

1. أنشئ حسابًا من https://dash.cloudflare.com/sign-up وأكّد بريدك الإلكتروني.
2. افتح `Workers & Pages` ثم `Create application`، وانتقل إلى `Pages` واختر `Import an existing Git repository`.
3. اربط GitHub. عند شاشة الصلاحيات، اختر السماح للمستودع الخاص بموقع لحظة فقط إن أمكن، بدل كل المستودعات.
4. اختر مستودع لحظة ثم `Begin setup`.
5. أدخل الإعدادات التالية:
   - Project name: `lahza-site`
   - Production branch: `cloudflare-backend`
   - Build command: `exit 0`
   - Build output directory: `.`
   - Root directory: اتركه فارغًا إذا كانت ملفات الموقع (مثل `index.html` و`functions/`) في جذر المستودع.
6. اضغط `Save and Deploy`. انتظر اكتمال النشر وافتح رابط `*.pages.dev` الذي يظهر لك.

## 3) إنشاء قاعدة البيانات D1

1. من لوحة Cloudflare افتح `Workers & Pages` ثم `D1`.
2. اختر `Create database` وسمّها `lahza-production`.
3. افتح قاعدة البيانات ثم `Console` أو `SQL Console`.
4. افتح الملف `migrations/0001_initial.sql` من هذه الحزمة، وانسخ محتواه كاملًا إلى الـ Console ثم نفّذه مرة واحدة.

## 4) إنشاء مساحة الصور R2

1. من لوحة Cloudflare افتح `R2`.
2. اختر `Create bucket` وسمّه بالضبط `lahza-media`.

## 5) ربط D1 وR2 بموقع Pages

1. افتح `Workers & Pages` ثم مشروع `lahza-site`.
2. افتح `Settings > Bindings`.
3. اختر `Add` ثم `D1 database`:
   - Variable name: `DB`
   - Database: `lahza-production`
   - احفظ.
4. اختر `Add` ثم `R2 bucket`:
   - Variable name: `MEDIA`
   - Bucket: `lahza-media`
   - احفظ.

الأسماء `DB` و`MEDIA` حساسة لحالة الأحرف؛ اكتبها كما هي.

## 6) إضافة سر لوحة الإدارة

1. أنشئ كلمة سر طويلة وعشوائية باستخدام مدير كلمات المرور لديك.
2. في مشروع Pages افتح `Settings > Variables and Secrets` ثم أضف `Secret`.
3. الاسم: `ADMIN_TOKEN`، والقيمة: السر الذي أنشأته.
4. لا ترسل هذا السر في المحادثة، ولا تضعه في HTML أو JavaScript أو مستودع GitHub.
5. أعد النشر من `Deployments > Retry deployment` أو ادفع تعديلًا صغيرًا إلى فرع `cloudflare-backend`.

## 7) اختبار التشغيل

افتح الرابط التالي مع استبدال النطاق برابط Pages الخاص بك:

`https://YOUR-PROJECT.pages.dev/api/health`

النتيجة المتوقعة:

`{"ok":true,"service":"lahza-api","version":"1.0.0"}`

ثم اختبر بالترتيب:

1. افتح الصفحة الرئيسية وتأكد من تحميل الصور والخطوط.
2. أنشئ هدية تجريبية ببيانات غير حساسة.
3. ارفع صورة واحدة وتأكد من ظهورها في صفحة الهدية.
4. افتح رابط الهدية في نافذة خاصة.
5. افتح `/admin/` وأدخل `ADMIN_TOKEN` وتأكد من ظهور لوحة الإدارة.
6. جرّب طلبًا تجريبيًا وتغيير حالته.
7. اختبر الوصول غير المصرح به إلى `/api/admin/orders`؛ يجب أن يرجع `401`.

## ملاحظات مهمة

- لا توقف GitHub Pages ولا تغيّر DNS أو الدومين الحالي قبل نجاح كل الاختبارات.
- بعد نجاح نسخة `pages.dev` يمكن ربط الدومين من `Workers & Pages > المشروع > Custom domains`، مع مراجعة DNS قبل اعتماد التغيير.
- الدفع الإلكتروني غير مفعّل. نقطة `/api/payments/checkout` ترجع `PAYMENTS_NOT_CONFIGURED` عمدًا حتى نختار مزود دفع وننفّذ التحقق من Webhook بأمان.
- لوحة الإدارة الحالية بسيطة وتعتمد على `ADMIN_TOKEN` واحد؛ لا تعتبرها نظام موظفين وصلاحيات متعدد المستخدمين.
- يجب لاحقًا إضافة سياسة حذف واحتفاظ بالهدايا والصور، ونسخ احتياطي، ومراجعة حدود الطلبات.
