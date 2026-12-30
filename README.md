# منصة د. محمود محمد ضيف

منصة تعليمية لطلاب المرحلة الثانوية: العلوم المتكاملة للصف الأول الثانوي، والأحياء والجيولوجيا
للصفين الثاني والثالث الثانوي. المنصة فيها كورسات وفيديوهات وبنك أسئلة وامتحانات، ولوحة شرف،
ومنافذ شحن كروت، ومحفظة رصيد، ولوحة إدارة.

المشروع جزئين:

1. **واجهة ثابتة** — HTML و CSS و JavaScript من غير أي build step ومن غير أي مكتبة خارجية.
2. **باك إند** — Node.js + Express + SQLite (عبر `node:sqlite`) بيقدّم `/api` وبيخدم ملفات الواجهة
   من نفس المجلد، ومعاه لوحة إدارة.

---

## هيكل المشروع

```
index.html            الصفحة الرئيسية
login.html register.html
year-1.html year-2.html year-3.html
courses.html course.html my-course.html
honor-board.html store-locator.html
dashboard.html account.html recharge.html
suggestions.html question-bank.html personal-exam.html
community.html favorites.html
admin.html            لوحة الإدارة
css/style.css         كل التنسيقات + متغيرات التصميم
js/main.js            تفاعلات الواجهة + نداءات الـ API
js/admin.js           منطق لوحة الإدارة
logo.png              شعار المنصة (يُستخدم في الهيدر وكـ favicon)
pv.png                صورة الدكتور بخلفية شفافة
assets/               صور الهيرو وكروت الكورسات
server/index.js       تطبيق Express: الـ API + خدمة ملفات الواجهة
server/db.js          قاعدة البيانات (SQLite) والجداول
server/auth.js        تشفير كلمات السر والجلسات والصلاحيات
server/seed.js        تعبئة البيانات الأولية
package.json          أوامر التشغيل والاعتماديات
```

---

## الصفحات

| الملف | الصفحة |
|---|---|
| `index.html` | الرئيسية: الهيرو، الإحصائيات، نبذة عن الدكتور، كروت الصفوف، الكورسات المميزة، المميزات، لوحة الشرف، الفوتر |
| `login.html` | تسجيل الدخول (رقم التليفون + كلمة السر) |
| `register.html` | إنشاء حساب (٣ خطوات: البيانات → كلمة السر والكود → تأكيد) |
| `year-1.html` | كورسات الصف الأول الثانوي (العلوم المتكاملة) بفلاتر |
| `year-2.html` | كورسات الصف الثاني الثانوي (الأحياء والجيولوجيا) بفلاتر |
| `year-3.html` | كورسات الصف الثالث الثانوي (الأحياء والجيولوجيا) بفلاتر |
| `courses.html` | كل الكورسات بتصنيفاتها |
| `course.html` | تفاصيل الكورس: الغلاف، الفيديو، السعر، عن الكورس، الدروس |
| `my-course.html` | الكورس المشترك فيه: المشغل وقائمة الدروس |
| `honor-board.html` | لوحة الشرف: تبويبات الصفوف + فئات ماسي/ذهبي/فضي + بحث |
| `store-locator.html` | منافذ بيع كروت الشحن + بحث |
| `dashboard.html` | لوحة المستخدم: التقدم، الكورسات، لوحة الشرف، المقترحات |
| `account.html` | الحساب والمحفظة: الرصيد، الفواتير، الإحصائيات، البيانات |
| `recharge.html` | الشحن بكود الكارت |
| `suggestions.html` | مقترحاتي: إرسال رسالة ومتابعة الردود |
| `question-bank.html` | بنك الأسئلة: تبويبات وفلاتر وحل الأسئلة |
| `personal-exam.html` | مراجعة الأخطاء |
| `community.html` | المنتدى |
| `favorites.html` | الفيديوهات المفضلة |
| `admin.html` | لوحة الإدارة |

كل الصفحات RTL ومتجاوبة، والهيدر والفوتر والقائمة الجانبية موحّدين في كل صفحة.

---

## الأصول (assets)

| الملف | الاستخدام |
|---|---|
| `logo.png` | شعار المنصة (مربع، خلفية شفافة). محطوط كـ favicon في كل صفحة، و`js/main.js` بيركّبه جوه الهيدر مكان `.logo-ph` |
| `pv.png` | صورة الدكتور بخلفية شفافة، مستخدمة في الهيرو وفي كارت النبذة في الرئيسية |
| `assets/hero-biology.jpg` | صورة خلفية/بوستر الهيرو |
| `assets/course-skeleton.jpg` | صورة كارت كورس الدعامة والحركة |
| `assets/course-hormones.jpg` | صورة كارت كورس التنسيق الهرموني |
| `assets/course-geology.jpg` | صورة كارت كورس الجيولوجيا |

الهيرو فيه عنصر `<video>` خلفي بيشاور على `assets/hero-science.mp4`؛ الملف ده لسه مش موجود في
الريبو، فالبوستر (`hero-biology.jpg`) هو اللي بيظهر.

---

## التنسيقات والسكربتات

**`css/style.css`** — كل التنسيقات في ملف واحد، ومتغيرات الهوية البصرية في `:root`
(كحلي غامق، سماوي، أخضر، ذهبي). فيه تخطيط RTL، شبكات الكروت، الهيدر والفوتر، القائمة الجانبية،
الحركات والانتقالات، والاستجابة لثلاث نقاط: موبايل من ٣٢٠ بكسل، تابلت/ديسكتوب من ٧٦٨،
ديسكتوب كبير من ١٠٢٤.

**`js/main.js`** — تفاعلات الواجهة: القائمة الجانبية، التبويبات، الأكورديون، الكاروسيل، المودالات،
خطوات التسجيل، البحث الفوري في القوائم، تركيب اللوجو والأيقونات، والتحقق من الفورمات.
وكمان نداءات الـ API: تسجيل الدخول، إنشاء حساب، الشحن بكود الكارت، إرسال المقترحات، وجلب
بيانات المستخدم الحالي.

**`js/admin.js`** — لوحة الإدارة: تسجيل دخول الأدمن، الإحصائيات، إدارة الكورسات والدروس،
توليد كروت الشحن، قائمة المستخدمين، المقترحات، لوحة الشرف، ومنافذ الشحن.

**الخطوط** — Almarai و Tajawal و IBM Plex Sans Arabic، محمّلة من Google Fonts في كل صفحة.

---

## الباك إند

Node.js + Express 5 + SQLite عن طريق وحدة `node:sqlite` المدمجة، فمحتاج **Node 22.5 أو أحدث**.
الملفات في `server/`:

- **`index.js`** — تطبيق Express. بيقرأ JSON، وبيخدم ملفات الواجهة من جذر المشروع
  (`express.static` مع `extensions: ['html']`)، وبيقدّم مسارات الـ API على `PORT` (افتراضيًا 3000).
  الجلسة بتتقرأ من كوكي `deif_session`.
  السيرفر بيمنع الوصول لأي مسار تحت `server/` أو `data/` أو `node_modules/` أو `.git`، ولـ
  `package.json` و`package-lock.json` (بيرجّع 403)، وأي مسار `/api` غير معروف بيرجّع 404 بصيغة JSON.
- **`db.js`** — يفتح قاعدة البيانات على `data/platform.db` (أو `DB_PATH`)، بيفعّل WAL والمفاتيح
  الأجنبية، وبيعمل الجداول لو مش موجودة: `users`, `sessions`, `courses`, `lessons`, `enrollments`,
  `lesson_progress`, `favorites`, `recharge_cards`, `transactions`, `suggestions`, `honor_board`,
  `stores`, `questions`, `exam_attempts`, `community_posts`.
- **`auth.js`** — تشفير كلمات السر بـ scrypt، إنشاء الجلسات (١٤ يوم)، وmiddleware للتحقق من
  المستخدم (`requireAuth`) ومن صلاحية الأدمن (`requireAdmin`).
- **`seed.js`** — بيعبّي البيانات الأولية لو الجداول فاضية: الكورسات ودروسها، كروت الشحن،
  حساب الأدمن، وبنك أسئلة مبدئي.

### مسارات الـ API

| المجموعة | المسارات |
|---|---|
| الحالة | `GET /api/health` |
| الحساب | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` |
| الكورسات | `GET /api/courses` · `GET /api/courses/:idOrSlug` · `POST /api/courses/:id/enroll` · `GET /api/my/courses` |
| الدروس | `GET /api/lessons/:id/playback` · `POST /api/lessons/:id/complete` |
| المفضلة | `GET /api/favorites` · `POST /api/favorites/:lessonId` |
| المحفظة | `GET /api/wallet` · `POST /api/wallet/recharge` |
| المحتوى | `GET /api/honor-board` · `GET /api/stores` · `GET /api/suggestions` · `POST /api/suggestions` · `GET /api/community` · `POST /api/community` |
| الأسئلة | `GET /api/questions` · `POST /api/questions/:id/answer` · `GET /api/my/mistakes` |
| الإدارة | `GET /api/admin/stats` · `GET /api/admin/users` · `POST /api/admin/courses` · `DELETE /api/admin/courses/:id` · `POST /api/admin/courses/:courseId/lessons` · `PUT /api/admin/lessons/:id` · `DELETE /api/admin/lessons/:id` · `GET /api/admin/cards` · `POST /api/admin/cards` · `GET /api/admin/suggestions` · `POST /api/admin/honor` · `POST /api/admin/stores` |

مسارات `/api/admin/*` محتاجة حساب أدمن. أي مسار `/api` غير معروف بيرجّع خطأ JSON.

---

## التشغيل محليًا

### الواجهة لوحدها (من غير باك إند)

افتح `index.html` في المتصفح، أو شغّل سيرفر ثابت بسيط من جذر المشروع:

```bash
python3 -m http.server 8000
```

وبعدها افتح `http://localhost:8000`. الصفحات والتصميم والتفاعلات كلها بتشتغل كده. الفورمات اللي
بتبعت للـ API (الدخول، إنشاء حساب، الشحن، المقترحات) محتاجة السيرفر شغّال.

### الواجهة + الباك إند

```bash
npm install
npm start
```

السيرفر بيشتغل على `http://localhost:3000`، وبيخدم نفس الصفحات مع الـ API من نفس العنوان.
قاعدة البيانات بتتعمل وبتتعبّى تلقائيًا أول تشغيل. لو حبيت تعبّيها يدوي:

```bash
npm run seed
```

### متغيرات البيئة

| المتغير | الاستخدام | الافتراضي |
|---|---|---|
| `PORT` | بورت السيرفر | `3000` |
| `DB_PATH` | مسار ملف قاعدة البيانات | `data/platform.db` |
| `ADMIN_PHONE` | رقم تليفون حساب الأدمن عند التعبئة الأولية | موجود في `server/seed.js` |
| `ADMIN_PASSWORD` | كلمة سر حساب الأدمن عند التعبئة الأولية | موجود في `server/seed.js` |

`ADMIN_PHONE` و`ADMIN_PASSWORD` بيتقرأوا وقت إنشاء حساب الأدمن بس؛ بعد ما الحساب يتعمل،
تغيير المتغيرات مش بيغيّر الحساب الموجود.

---

## لوحة الإدارة

`admin.html` — صفحة مستقلة فيها شاشة دخول، وبعدها:

- إحصائيات: عدد المستخدمين، الكورسات، الاشتراكات، المقترحات.
- الكورسات: إضافة كورس جديد، حذف كورس، إضافة درس لكورس.
- كروت الشحن: توليد كروت بفئة معيّنة وعرضها.
- المستخدمين: قائمة بالحسابات.
- المقترحات: الرسائل الواردة.
- لوحة الشرف: إضافة اسم لفئة وصف.
- منافذ الشحن: إضافة منفذ جديد.

كل ده بيشتغل على مسارات `/api/admin/*`، فلازم السيرفر شغّال وحساب أدمن.

---

## النشر

- **الواجهة الثابتة** بتتنشر على GitHub Pages من فرع `main` والمجلد الجذر `/`. الموقع بيشتغل
  كصفحات ثابتة، وأي حاجة محتاجة `/api` بتحتاج الباك إند شغّال في مكان تاني.
- **الباك إند** محتاج استضافة Node بإصدار 22.5 أو أحدث، وتخزين دائم لمجلد `data/` عشان قاعدة
  البيانات متضيعش.

مفيش أي build step، ومفيش أي مفاتيح أو أسرار في ملفات الواجهة.

---

## ملاحظات

- `node_modules/` و`data/` وملفات `*.db` مش متتبَّعة في git (شوف `.gitignore`).
- كل النصوص والبيانات الأولية في `server/seed.js` قابلة للتعديل من لوحة الإدارة أو من قاعدة البيانات.
- المشروع كله عربي RTL، والكود من غير أي اعتماديات في الواجهة (Express بس في السيرفر).
