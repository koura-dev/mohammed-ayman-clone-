const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const { db, DB_PATH, runInTransaction } = require('./db');
const {
  hashPassword,
  verifyPassword,
  createSession,
  setSessionCookie,
  clearSessionCookie,
  attachUser,
  requireAuth,
  requireAdmin
} = require('./auth');
const { seedIfEmpty } = require('./seed');

seedIfEmpty();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.join(__dirname, '..');

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(attachUser);

function sanitizePhone(raw) {
  return String(raw || '').replace(/[^\d+]/g, '').trim();
}

function buildSafeEmbedUrl(lesson) {
  const provider = String(lesson.video_provider || 'external').toLowerCase();
  const videoId = String(lesson.video_id || '').trim();
  const rawUrl = String(lesson.video_url || '').trim();

  if (provider === 'youtube' && videoId) {
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`;
  }
  if (provider === 'vimeo' && videoId) {
    return `https://player.vimeo.com/video/${encodeURIComponent(videoId)}`;
  }
  if (rawUrl) {
    const ytMatch = rawUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
    if (ytMatch) return `https://www.youtube-nocookie.com/embed/${ytMatch[1]}`;

    const vimeoMatch = rawUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;

    if (/^https:\/\//i.test(rawUrl)) return rawUrl;
  }
  return '';
}

function parseGrade(raw, fallback = 3) {
  if (typeof raw === 'number' && [1, 2, 3].includes(raw)) return raw;
  const s = String(raw || '');
  if (s.includes('الأول') || s === '1') return 1;
  if (s.includes('الثاني') || s === '2') return 2;
  if (s.includes('الثالث') || s === '3') return 3;
  return fallback;
}

/* ---------- Health ---------- */
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    platform: 'منصة د. محمود محمد ضيف',
    database: path.basename(DB_PATH)
  });
});

/* ---------- Auth ---------- */
app.post('/api/auth/register', (req, res) => {
  const firstName = String(req.body.first || req.body.first_name || '').trim();
  const secondName = String(req.body.second || req.body.second_name || '').trim();
  const thirdName = String(req.body.third || req.body.third_name || '').trim();
  const lastName = String(req.body.last || req.body.last_name || '').trim();
  const phone = sanitizePhone(req.body.phone);
  const password = String(req.body.password || '');
  const password2 = req.body.password2 !== undefined ? String(req.body.password2) : password;
  const grade = parseGrade(req.body.year || req.body.grade, 3);

  if (!firstName || !phone || !password) {
    return res.status(400).json({ error: 'برجاء إدخال الاسم ورقم الهاتف وكلمة السر.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'كلمة السر يجب ألا تقل عن 6 أحرف.' });
  }
  if (password !== password2) {
    return res.status(400).json({ error: 'كلمتا السر غير متطابقتين.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE phone = ?').get(phone);
  if (existing) {
    return res.status(409).json({ error: 'رقم الهاتف مسجل بالفعل.' });
  }

  const fullName = [firstName, secondName, thirdName, lastName].filter(Boolean).join(' ');
  const info = db.prepare(`
    INSERT INTO users (first_name, second_name, third_name, last_name, full_name, phone, password_hash, role, grade)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'student', ?)
  `).run(firstName, secondName, thirdName, lastName, fullName, phone, hashPassword(password), grade);

  const userId = Number(info.lastInsertRowid);
  const { token, expiresAt } = createSession(userId);
  setSessionCookie(res, token, expiresAt);

  const user = db.prepare(`
    SELECT id, first_name, second_name, third_name, last_name, full_name, phone, role, grade, wallet_balance, points, created_at
    FROM users WHERE id = ?
  `).get(userId);

  res.status(201).json({ user, token });
});

app.post('/api/auth/login', (req, res) => {
  const phone = sanitizePhone(req.body.phone);
  const password = String(req.body.password || '');

  if (!phone || !password) {
    return res.status(400).json({ error: 'برجاء إدخال رقم الهاتف وكلمة السر.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'رقم الهاتف أو كلمة السر غير صحيحة.' });
  }

  const { token, expiresAt } = createSession(user.id);
  setSessionCookie(res, token, expiresAt);

  delete user.password_hash;
  res.json({ user, token });
});

app.post('/api/auth/logout', (req, res) => {
  if (req.sessionToken) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(req.sessionToken);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const enrolledCount = db.prepare('SELECT COUNT(*) AS count FROM enrollments WHERE user_id = ?').get(req.user.id).count;
  const completedLessons = db.prepare('SELECT COUNT(*) AS count FROM lesson_progress WHERE user_id = ? AND completed = 1').get(req.user.id).count;
  const favoritesCount = db.prepare('SELECT COUNT(*) AS count FROM favorites WHERE user_id = ?').get(req.user.id).count;

  res.json({
    user: req.user,
    stats: {
      enrolled_courses: enrolledCount,
      completed_lessons: completedLessons,
      favorites_count: favoritesCount
    }
  });
});

/* ---------- Courses ---------- */
app.get('/api/courses', (req, res) => {
  const clauses = [];
  const params = [];

  if (req.query.grade) {
    clauses.push('grade = ?');
    params.push(Number(req.query.grade));
  }
  if (req.query.category) {
    clauses.push('category = ?');
    params.push(String(req.query.category));
  }
  if (req.query.subject) {
    clauses.push('subject = ?');
    params.push(String(req.query.subject));
  }
  if (req.query.featured === '1' || req.query.featured === 'true') {
    clauses.push('is_featured = 1');
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const courses = db.prepare(`SELECT * FROM courses ${where} ORDER BY is_featured DESC, id ASC`).all(...params);
  res.json({ courses });
});

app.get('/api/courses/:idOrSlug', (req, res) => {
  const key = req.params.idOrSlug;
  const course = /^\d+$/.test(key)
    ? db.prepare('SELECT * FROM courses WHERE id = ?').get(Number(key))
    : db.prepare('SELECT * FROM courses WHERE slug = ?').get(key);

  if (!course) {
    return res.status(404).json({ error: 'الكورس غير موجود.' });
  }

  const lessonsRaw = db.prepare('SELECT * FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, id ASC').all(course.id);
  let enrolled = false;
  if (req.user) {
    enrolled = req.user.role === 'admin' || Boolean(
      db.prepare('SELECT 1 FROM enrollments WHERE user_id = ? AND course_id = ?').get(req.user.id, course.id)
    );
  }

  // Never expose external video URLs/IDs publicly; return them only via /api/lessons/:id/playback for enrolled students
  const lessons = lessonsRaw.map((l) => ({
    id: l.id,
    course_id: l.course_id,
    title: l.title,
    description: l.description,
    video_provider: l.video_provider || 'external',
    duration_minutes: l.duration_minutes,
    sort_order: l.sort_order,
    has_video: Boolean(l.video_url || l.video_id),
    pdf_url: enrolled ? l.pdf_url : '',
    is_locked: !enrolled
  }));

  res.json({ course, lessons, enrolled });
});

app.post('/api/courses/:id/enroll', requireAuth, (req, res) => {
  const courseId = Number(req.params.id);
  if (!Number.isInteger(courseId)) {
    return res.status(400).json({ error: 'معرف الكورس غير صحيح.' });
  }

  try {
    const result = runInTransaction(() => {
      const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
      if (!course) {
        const err = new Error('الكورس غير موجود.');
        err.status = 404;
        throw err;
      }

      const already = db.prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?').get(req.user.id, courseId);
      if (already) {
        const err = new Error('أنت مشترك بالفعل في هذا الكورس.');
        err.status = 409;
        throw err;
      }

      const user = db.prepare('SELECT wallet_balance FROM users WHERE id = ?').get(req.user.id);
      if (user.wallet_balance < course.price) {
        const err = new Error('رصيد المحفظة غير كافٍ للاشتراك. برجاء شحن الرصيد أولاً.');
        err.status = 402;
        throw err;
      }

      db.prepare('UPDATE users SET wallet_balance = wallet_balance - ? WHERE id = ?').run(course.price, req.user.id);
      db.prepare('INSERT INTO enrollments (user_id, course_id, price_paid) VALUES (?, ?, ?)').run(req.user.id, courseId, course.price);
      db.prepare(`
        INSERT INTO transactions (user_id, type, amount, description, ref_code)
        VALUES (?, 'purchase', ?, ?, ?)
      `).run(req.user.id, -course.price, `الاشتراك في كورس: ${course.title}`, course.slug);

      const updatedUser = db.prepare('SELECT wallet_balance FROM users WHERE id = ?').get(req.user.id);
      return { course, wallet_balance: updatedUser.wallet_balance };
    });

    res.status(201).json({
      ok: true,
      message: 'تم الاشتراك في الكورس بنجاح.',
      course: result.course,
      wallet_balance: result.wallet_balance
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'تعذر إتمام الاشتراك.' });
  }
});

/* ---------- My Courses / Progress / Favorites ---------- */
app.get('/api/my/courses', requireAuth, (req, res) => {
  const courses = db.prepare(`
    SELECT c.*, e.price_paid, e.enrolled_at,
      (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS total_lessons,
      (SELECT COUNT(*) FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id
       WHERE lp.user_id = ? AND l.course_id = c.id AND lp.completed = 1) AS completed_lessons
    FROM enrollments e
    JOIN courses c ON c.id = e.course_id
    WHERE e.user_id = ?
    ORDER BY e.enrolled_at DESC
  `).all(req.user.id, req.user.id);

  res.json({ courses });
});

/* ---------- Protected External Video Playback ---------- */
app.get('/api/lessons/:id/playback', requireAuth, (req, res) => {
  const lessonId = Number(req.params.id);
  const lesson = db.prepare('SELECT * FROM lessons WHERE id = ?').get(lessonId);
  if (!lesson) {
    return res.status(404).json({ error: 'المحاضرة غير موجودة.' });
  }

  const isEnrolled = req.user.role === 'admin' || Boolean(
    db.prepare('SELECT 1 FROM enrollments WHERE user_id = ? AND course_id = ?').get(req.user.id, lesson.course_id)
  );
  if (!isEnrolled) {
    return res.status(403).json({ error: 'يجب الاشتراك في الكورس أولاً لمشاهدة المحاضرة.' });
  }

  const embedUrl = buildSafeEmbedUrl(lesson);
  res.json({
    lesson_id: lesson.id,
    title: lesson.title,
    video_provider: lesson.video_provider || 'external',
    embed_url: embedUrl,
    pdf_url: lesson.pdf_url || ''
  });
});

app.post('/api/lessons/:id/complete', requireAuth, (req, res) => {
  const lessonId = Number(req.params.id);
  const lesson = db.prepare('SELECT id FROM lessons WHERE id = ?').get(lessonId);
  if (!lesson) return res.status(404).json({ error: 'المحاضرة غير موجودة.' });

  const existing = db.prepare('SELECT 1 FROM lesson_progress WHERE user_id = ? AND lesson_id = ?').get(req.user.id, lessonId);
  if (!existing) {
    db.prepare('INSERT INTO lesson_progress (user_id, lesson_id, completed) VALUES (?, ?, 1)').run(req.user.id, lessonId);
    db.prepare('UPDATE users SET points = points + 10 WHERE id = ?').run(req.user.id);
  }
  res.json({ ok: true });
});

app.get('/api/favorites', requireAuth, (req, res) => {
  const favorites = db.prepare(`
    SELECT l.*, c.title AS course_title, c.image_url, f.created_at AS favorited_at
    FROM favorites f
    JOIN lessons l ON l.id = f.lesson_id
    JOIN courses c ON c.id = l.course_id
    WHERE f.user_id = ?
    ORDER BY f.created_at DESC
  `).all(req.user.id);
  res.json({ favorites });
});

app.post('/api/favorites/:lessonId', requireAuth, (req, res) => {
  const lessonId = Number(req.params.lessonId);
  const existing = db.prepare('SELECT 1 FROM favorites WHERE user_id = ? AND lesson_id = ?').get(req.user.id, lessonId);
  if (existing) {
    db.prepare('DELETE FROM favorites WHERE user_id = ? AND lesson_id = ?').run(req.user.id, lessonId);
    return res.json({ favorited: false });
  }
  const lesson = db.prepare('SELECT id FROM lessons WHERE id = ?').get(lessonId);
  if (!lesson) return res.status(404).json({ error: 'المحاضرة غير موجودة.' });
  db.prepare('INSERT INTO favorites (user_id, lesson_id) VALUES (?, ?)').run(req.user.id, lessonId);
  res.json({ favorited: true });
});

/* ---------- Wallet & Recharge ---------- */
app.get('/api/wallet', requireAuth, (req, res) => {
  const transactions = db.prepare(`
    SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 100
  `).all(req.user.id);
  res.json({
    wallet_balance: req.user.wallet_balance,
    points: req.user.points,
    transactions
  });
});

app.post('/api/wallet/recharge', requireAuth, (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  if (!code) {
    return res.status(400).json({ error: 'برجاء إدخال كود الشحن.' });
  }

  try {
    const result = runInTransaction(() => {
      const card = db.prepare('SELECT * FROM recharge_cards WHERE UPPER(code) = ?').get(code);
      if (!card) {
        const err = new Error('كود الشحن غير صحيح.');
        err.status = 404;
        throw err;
      }
      if (card.is_used) {
        const err = new Error('كود الشحن تم استخدامه من قبل.');
        err.status = 409;
        throw err;
      }

      db.prepare(`
        UPDATE recharge_cards SET is_used = 1, used_by = ?, used_at = datetime('now') WHERE id = ?
      `).run(req.user.id, card.id);
      db.prepare('UPDATE users SET wallet_balance = wallet_balance + ? WHERE id = ?').run(card.amount, req.user.id);
      db.prepare(`
        INSERT INTO transactions (user_id, type, amount, description, ref_code)
        VALUES (?, 'recharge', ?, ?, ?)
      `).run(req.user.id, card.amount, `شحن رصيد بكود كارت (${card.code})`, card.code);

      const user = db.prepare('SELECT wallet_balance FROM users WHERE id = ?').get(req.user.id);
      return { amount: card.amount, wallet_balance: user.wallet_balance };
    });

    res.json({
      ok: true,
      message: `تم شحن ${result.amount} ج.م بنجاح.`,
      amount: result.amount,
      wallet_balance: result.wallet_balance
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'تعذر شحن الرصيد.' });
  }
});

/* ---------- Honor Board & Stores ---------- */
app.get('/api/honor-board', (req, res) => {
  const clauses = [];
  const params = [];

  if (req.query.grade) {
    clauses.push('grade = ?');
    params.push(Number(req.query.grade));
  }
  if (req.query.category) {
    clauses.push('category = ?');
    params.push(String(req.query.category));
  }
  if (req.query.q) {
    clauses.push('student_name LIKE ?');
    params.push(`%${String(req.query.q).trim()}%`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const students = db.prepare(`SELECT * FROM honor_board ${where} ORDER BY id DESC`).all(...params);
  res.json({ students });
});

app.get('/api/stores', (req, res) => {
  const q = String(req.query.q || '').trim();
  const stores = q
    ? db.prepare(`
        SELECT * FROM stores
        WHERE name LIKE ? OR governorate LIKE ? OR city LIKE ? OR address LIKE ?
        ORDER BY governorate ASC, name ASC
      `).all(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`)
    : db.prepare('SELECT * FROM stores ORDER BY governorate ASC, name ASC').all();
  res.json({ stores });
});

/* ---------- Suggestions ---------- */
app.get('/api/suggestions', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM suggestions WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({ suggestions: rows });
});

app.post('/api/suggestions', (req, res) => {
  const message = String(req.body.message || '').trim();
  const type = String(req.body.type || 'suggestion').trim();
  const name = req.user ? req.user.full_name : String(req.body.name || '').trim();
  const phone = req.user ? req.user.phone : sanitizePhone(req.body.phone);

  if (!message) {
    return res.status(400).json({ error: 'برجاء كتابة الرسالة قبل الإرسال.' });
  }

  const info = db.prepare(`
    INSERT INTO suggestions (user_id, name, phone, type, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(req.user ? req.user.id : null, name, phone, type, message);

  res.status(201).json({
    ok: true,
    message: 'تم إرسال رسالتك وحفظها بنجاح.',
    id: Number(info.lastInsertRowid)
  });
});

/* ---------- Question Bank & Mistakes ---------- */
app.get('/api/questions', (req, res) => {
  const clauses = [];
  const params = [];

  if (req.query.grade) {
    clauses.push('grade = ?');
    params.push(Number(req.query.grade));
  }
  if (req.query.subject) {
    clauses.push('subject = ?');
    params.push(String(req.query.subject));
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db.prepare(`
    SELECT id, course_id, grade, subject, question_text, options_json
    FROM questions ${where} ORDER BY id ASC
  `).all(...params);

  const questions = rows.map((r) => ({
    id: r.id,
    course_id: r.course_id,
    grade: r.grade,
    subject: r.subject,
    question_text: r.question_text,
    options: JSON.parse(r.options_json)
  }));
  res.json({ questions });
});

app.post('/api/questions/:id/answer', requireAuth, (req, res) => {
  const qId = Number(req.params.id);
  const selectedIndex = Number(req.body.selected_index);
  const q = db.prepare('SELECT * FROM questions WHERE id = ?').get(qId);
  if (!q) return res.status(404).json({ error: 'السؤال غير موجود.' });

  const isCorrect = selectedIndex === q.correct_index ? 1 : 0;
  db.prepare(`
    INSERT INTO exam_attempts (user_id, question_id, selected_index, is_correct)
    VALUES (?, ?, ?, ?)
  `).run(req.user.id, qId, selectedIndex, isCorrect);

  if (isCorrect) {
    db.prepare('UPDATE users SET points = points + 5 WHERE id = ?').run(req.user.id);
  }

  res.json({
    is_correct: Boolean(isCorrect),
    correct_index: q.correct_index,
    explanation: q.explanation
  });
});

app.get('/api/my/mistakes', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT a.id AS attempt_id, a.selected_index, a.created_at,
           q.id AS question_id, q.grade, q.subject, q.question_text, q.options_json, q.correct_index, q.explanation
    FROM exam_attempts a
    JOIN questions q ON q.id = a.question_id
    WHERE a.user_id = ? AND a.is_correct = 0
    ORDER BY a.created_at DESC
    LIMIT 100
  `).all(req.user.id);

  const mistakes = rows.map((r) => ({
    ...r,
    options: JSON.parse(r.options_json)
  }));
  res.json({ mistakes });
});

/* ---------- Community ---------- */
app.get('/api/community', (_req, res) => {
  const posts = db.prepare(`
    SELECT p.id, p.title, p.body, p.created_at, u.full_name AS author_name, u.grade
    FROM community_posts p
    JOIN users u ON u.id = p.user_id
    ORDER BY p.created_at DESC
    LIMIT 100
  `).all();
  res.json({ posts });
});

app.post('/api/community', requireAuth, (req, res) => {
  const title = String(req.body.title || '').trim();
  const body = String(req.body.body || '').trim();
  if (!title || !body) {
    return res.status(400).json({ error: 'برجاء إدخال العنوان والمحتوى.' });
  }
  const info = db.prepare('INSERT INTO community_posts (user_id, title, body) VALUES (?, ?, ?)').run(req.user.id, title, body);
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

/* ---------- Admin Endpoints ---------- */
app.get('/api/admin/stats', requireAdmin, (_req, res) => {
  res.json({
    users: db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'student'").get().count,
    courses: db.prepare('SELECT COUNT(*) AS count FROM courses').get().count,
    enrollments: db.prepare('SELECT COUNT(*) AS count FROM enrollments').get().count,
    suggestions: db.prepare('SELECT COUNT(*) AS count FROM suggestions').get().count,
    unused_cards: db.prepare('SELECT COUNT(*) AS count FROM recharge_cards WHERE is_used = 0').get().count
  });
});

app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const users = db.prepare(`
    SELECT id, full_name, phone, grade, wallet_balance, points, role, created_at
    FROM users
    ORDER BY id DESC
    LIMIT 200
  `).all();
  res.json({ users });
});

app.post('/api/admin/courses', requireAdmin, (req, res) => {
  const title = String(req.body.title || '').trim();
  const subject = String(req.body.subject || 'أحياء').trim();
  const grade = parseGrade(req.body.grade, 3);
  const price = Number(req.body.price || 0);
  const slug = String(req.body.slug || `course-${Date.now()}`).trim();

  if (!title) return res.status(400).json({ error: 'عنوان الكورس مطلوب.' });

  const info = db.prepare(`
    INSERT INTO courses (slug, title, description, subject, grade, category, price, old_price, image_url, is_featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    slug,
    title,
    String(req.body.description || ''),
    subject,
    grade,
    String(req.body.category || 'term'),
    price,
    req.body.old_price ? Number(req.body.old_price) : null,
    String(req.body.image_url || 'assets/hero-biology.jpg'),
    req.body.is_featured ? 1 : 0
  );

  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

app.delete('/api/admin/courses/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM courses WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

/* Admin: manage lessons with external video host links (Bunny Stream / Vimeo / YouTube / Cloudflare) */
app.post('/api/admin/courses/:courseId/lessons', requireAdmin, (req, res) => {
  const courseId = Number(req.params.courseId);
  const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(courseId);
  if (!course) return res.status(404).json({ error: 'الكورس غير موجود.' });

  const title = String(req.body.title || '').trim();
  if (!title) return res.status(400).json({ error: 'عنوان المحاضرة مطلوب.' });

  const allowedProviders = ['bunny', 'vimeo', 'youtube', 'cloudflare', 'external'];
  const provider = allowedProviders.includes(String(req.body.video_provider || '').toLowerCase())
    ? String(req.body.video_provider).toLowerCase()
    : 'external';
  const videoUrl = String(req.body.video_url || '').trim();
  if (videoUrl && !/^https:\/\//i.test(videoUrl)) {
    return res.status(400).json({ error: 'رابط الفيديو الخارجي يجب أن يبدأ بـ https://' });
  }

  const info = db.prepare(`
    INSERT INTO lessons (course_id, title, description, video_provider, video_id, video_url, pdf_url, duration_minutes, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    courseId,
    title,
    String(req.body.description || ''),
    provider,
    String(req.body.video_id || '').trim(),
    videoUrl,
    String(req.body.pdf_url || '').trim(),
    Number(req.body.duration_minutes || 0),
    Number(req.body.sort_order || 1)
  );

  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

app.put('/api/admin/lessons/:id', requireAdmin, (req, res) => {
  const lessonId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM lessons WHERE id = ?').get(lessonId);
  if (!existing) return res.status(404).json({ error: 'المحاضرة غير موجودة.' });

  const videoUrl = req.body.video_url !== undefined ? String(req.body.video_url).trim() : existing.video_url;
  if (videoUrl && !/^https:\/\//i.test(videoUrl)) {
    return res.status(400).json({ error: 'رابط الفيديو الخارجي يجب أن يبدأ بـ https://' });
  }

  db.prepare(`
    UPDATE lessons
    SET title = ?, description = ?, video_provider = ?, video_id = ?, video_url = ?, pdf_url = ?, duration_minutes = ?, sort_order = ?
    WHERE id = ?
  `).run(
    req.body.title !== undefined ? String(req.body.title).trim() : existing.title,
    req.body.description !== undefined ? String(req.body.description) : existing.description,
    req.body.video_provider !== undefined ? String(req.body.video_provider).toLowerCase() : existing.video_provider,
    req.body.video_id !== undefined ? String(req.body.video_id).trim() : existing.video_id,
    videoUrl,
    req.body.pdf_url !== undefined ? String(req.body.pdf_url).trim() : existing.pdf_url,
    req.body.duration_minutes !== undefined ? Number(req.body.duration_minutes) : existing.duration_minutes,
    req.body.sort_order !== undefined ? Number(req.body.sort_order) : existing.sort_order,
    lessonId
  );

  res.json({ ok: true });
});

app.delete('/api/admin/lessons/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM lessons WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

app.get('/api/admin/cards', requireAdmin, (_req, res) => {
  const cards = db.prepare('SELECT * FROM recharge_cards ORDER BY id DESC LIMIT 200').all();
  res.json({ cards });
});

app.post('/api/admin/cards', requireAdmin, (req, res) => {
  const amount = Number(req.body.amount || 0);
  const count = Math.min(Math.max(Number(req.body.count || 1), 1), 50);
  if (amount <= 0) return res.status(400).json({ error: 'قيمة الكارت يجب أن تكون أكبر من صفر.' });

  const insert = db.prepare('INSERT INTO recharge_cards (code, amount) VALUES (?, ?)');
  const created = [];
  for (let i = 0; i < count; i++) {
    const code = `DEIF-${amount}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    insert.run(code, amount);
    created.push(code);
  }
  res.status(201).json({ ok: true, codes: created });
});

app.get('/api/admin/suggestions', requireAdmin, (_req, res) => {
  const suggestions = db.prepare('SELECT * FROM suggestions ORDER BY created_at DESC LIMIT 200').all();
  res.json({ suggestions });
});

app.post('/api/admin/honor', requireAdmin, (req, res) => {
  const studentName = String(req.body.student_name || '').trim();
  const grade = parseGrade(req.body.grade, 3);
  const category = ['diamond', 'gold', 'silver'].includes(req.body.category) ? req.body.category : 'gold';
  if (!studentName) return res.status(400).json({ error: 'اسم الطالب مطلوب.' });

  const info = db.prepare(`
    INSERT INTO honor_board (student_name, grade, category, score, note)
    VALUES (?, ?, ?, ?, ?)
  `).run(studentName, grade, category, String(req.body.score || ''), String(req.body.note || ''));
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

app.post('/api/admin/stores', requireAdmin, (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'اسم المنفذ مطلوب.' });

  const info = db.prepare(`
    INSERT INTO stores (name, governorate, city, address, phone)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    name,
    String(req.body.governorate || ''),
    String(req.body.city || ''),
    String(req.body.address || ''),
    sanitizePhone(req.body.phone)
  );
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

/* ---------- Safe Static File Serving (blocks server/, data/, node_modules/) ---------- */
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'المسار غير موجود.' });
});

app.use((req, res, next) => {
  const p = decodeURIComponent(req.path || '/');
  if (/^\/(server|data|node_modules|\.git)(\/|$)/i.test(p) || /\/package(-lock)?\.json$/i.test(p)) {
    return res.status(403).send('Forbidden');
  }
  next();
});

app.use(express.static(ROOT_DIR, { extensions: ['html'] }));

app.listen(PORT, () => {
  console.log(`منصة د. محمود محمد ضيف تعمل الآن على: http://localhost:${PORT}`);
  console.log(`قاعدة البيانات: ${DB_PATH}`);
});
