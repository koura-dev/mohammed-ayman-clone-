const { db } = require('./db');
const { hashPassword } = require('./auth');

function seedIfEmpty() {
  const courseCount = db.prepare('SELECT COUNT(*) AS count FROM courses').get().count;
  if (courseCount === 0) {
    const insertCourse = db.prepare(`
      INSERT INTO courses (slug, title, description, subject, grade, category, price, old_price, image_url, start_date, end_date, is_featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const courses = [
      ['y1-integrated-term1', 'كورس العلوم المتكاملة - الترم الأول', 'شرح كامل لمنهج الترم الأول مع بنك أسئلة وامتحانات تفاعلية على كل درس.', 'علوم متكاملة', 1, 'term', 250, 380, 'assets/hero-biology.jpg', 'الخميس، ٣٠ يوليو ٢٠٢٦', 'السبت، ٢٦ ديسمبر ٢٠٢٦', 1],
      ['y1-integrated-term2', 'كورس العلوم المتكاملة - الترم الثاني', 'الترم الثاني كامل بشرح تفصيلي ومراجعة نهائية وتدريبات شاملة.', 'علوم متكاملة', 1, 'term', 280, 400, 'assets/course-hormones.jpg', 'الخميس، ٣٠ يوليو ٢٠٢٦', 'السبت، ٢٦ ديسمبر ٢٠٢٦', 0],
      ['y1-midyear-camp', 'معسكر مراجعة منتصف العام', 'مراجعة مركزة على أهم أفكار الترم الأول وحل نماذج امتحانات كاملة.', 'علوم متكاملة', 1, 'camp', 150, 220, 'assets/course-geology.jpg', 'الاثنين، ١٩ أكتوبر ٢٠٢٦', 'السبت، ٢٦ ديسمبر ٢٠٢٦', 0],
      ['y2-biology-term1', 'كورس الأحياء - الترم الأول', 'منهج الأحياء كامل للترم الأول مع رسومات توضيحية ومراجعات وامتحانات دورية.', 'أحياء', 2, 'term', 300, 450, 'assets/course-hormones.jpg', 'الخميس، ٣٠ يوليو ٢٠٢٦', 'السبت، ٢٦ ديسمبر ٢٠٢٦', 0],
      ['y2-geology-term1', 'كورس علوم الأرض - الترم الأول', 'شرح علوم الأرض والجيولوجيا خطوة بخطوة مع أمثلة عملية وبنك أسئلة.', 'جيولوجيا', 2, 'term', 250, 350, 'assets/course-geology.jpg', 'الخميس، ٣٠ يوليو ٢٠٢٦', 'السبت، ٢٦ ديسمبر ٢٠٢٦', 0],
      ['y2-full-bundle', 'الباقة الشاملة — أحياء وجيولوجيا', 'الترم الثاني كامل في كورس واحد يشمل المراجعات النهائية وحل النماذج.', 'أحياء', 2, 'camp', 450, 650, 'assets/hero-biology.jpg', 'الأحد، ٩ أغسطس ٢٠٢٦', 'الأحد، ٢٧ ديسمبر ٢٠٢٦', 0],
      ['y3-skeleton-movement', 'الدعامة والحركة في الكائنات الحية', 'شرح كامل للفصل الأول مع حل أسئلة النظام الجديد وتدريبات شاملة.', 'أحياء', 3, 'bio', 300, 450, 'assets/course-skeleton.jpg', 'الخميس، ٣٠ يوليو ٢٠٢٦', 'السبت، ٢٦ ديسمبر ٢٠٢٦', 1],
      ['y3-hormones', 'التنسيق الهرموني في الكائنات الحية', 'فهم دقيق لكل الغدد والهرمونات مع مقارنات ورسومات بيانية مبسطة.', 'أحياء', 3, 'bio', 260, 380, 'assets/course-hormones.jpg', 'الخميس، ٣٠ يوليو ٢٠٢٦', 'السبت، ٢٦ ديسمبر ٢٠٢٦', 0],
      ['y3-geology', 'كورس الجيولوجيا وعلوم الأرض', 'المعادن والصخور والتراكيب الجيولوجية والزلازل والبراكين بأسلوب مبسط.', 'جيولوجيا', 3, 'geo', 280, 400, 'assets/course-geology.jpg', 'الخميس، ٣٠ يوليو ٢٠٢٦', 'السبت، ٢٦ ديسمبر ٢٠٢٦', 1]
    ];

    const insertLesson = db.prepare(`
      INSERT INTO lessons (course_id, title, description, video_url, pdf_url, duration_minutes, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const c of courses) {
      const info = insertCourse.run(...c);
      const courseId = Number(info.lastInsertRowid);
      insertLesson.run(courseId, 'المحاضرة الأولى: مدخل وشرح المفاهيم الأساسية', 'شرح تمهيدي شامل مع أمثلة وتدريبات.', '', '', 45, 1);
      insertLesson.run(courseId, 'المحاضرة الثانية: التطبيقات العملية وحل الأسئلة', 'حل أسئلة متدرجة الصعوبة على النظام الجديد.', '', '', 55, 2);
      insertLesson.run(courseId, 'المحاضرة الثالثة: المراجعة والامتحان الشامل', 'ملخص لأهم الأفكار مع اختبار تقييمي.', '', '', 40, 3);
    }
  }

  const cardCount = db.prepare('SELECT COUNT(*) AS count FROM recharge_cards').get().count;
  if (cardCount === 0) {
    const insertCard = db.prepare('INSERT OR IGNORE INTO recharge_cards (code, amount) VALUES (?, ?)');
    insertCard.run('DEIF-100-AAAA', 100);
    insertCard.run('DEIF-300-BBBB', 300);
    insertCard.run('DEIF-500-CCCC', 500);
  }

  const adminPhone = process.env.ADMIN_PHONE || '01000000000';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@2026';
  const existingAdmin = db.prepare('SELECT id FROM users WHERE phone = ?').get(adminPhone);
  if (!existingAdmin) {
    db.prepare(`
      INSERT INTO users (first_name, second_name, third_name, last_name, full_name, phone, password_hash, role, grade, wallet_balance, points)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'admin', 3, 0, 0)
    `).run('محمود', 'محمد', '', 'ضيف', 'د. محمود محمد ضيف', adminPhone, hashPassword(adminPassword));
  }

  const questionCount = db.prepare('SELECT COUNT(*) AS count FROM questions').get().count;
  if (questionCount === 0) {
    const insertQ = db.prepare(`
      INSERT INTO questions (grade, subject, question_text, options_json, correct_index, explanation)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertQ.run(
      3,
      'أحياء',
      'أي نوع من الدعامة يعتمد على وجود الماء داخل الفجوة العصارية للخلية النباتية؟',
      JSON.stringify(['الدعامة التركيبية', 'الدعامة الفسيولوجية', 'الدعامة الغضروفية', 'الدعامة العظمية']),
      1,
      'الدعامة الفسيولوجية دعامة مؤقتة تعتمد على الخاصية الأسموزية وانتفاخ الفجوة العصارية بالماء.'
    );
    insertQ.run(
      3,
      'جيولوجيا',
      'أي من المعادن التالية يمتاز بأعلى صلادة على مقياس موهس؟',
      JSON.stringify(['التلك', 'الكوارتز', 'الكالسيت', 'الماس']),
      3,
      'الماس يحتل المرتبة 10 (الأعلى صلادة) على مقياس موهس.'
    );
    insertQ.run(
      1,
      'علوم متكاملة',
      'أي من العوامل التالية يُعد عاملاً لا حيوياً في النظام البيئي؟',
      JSON.stringify(['النباتات الخضراء', 'البكتيريا المحللة', 'درجة الحرارة والضوء', 'الحيوانات العاشبة']),
      2,
      'درجة الحرارة والضوء من العوامل الفيزيائية اللاحيوية المؤثرة في الكائنات الحية.'
    );
  }
}

if (require.main === module) {
  seedIfEmpty();
  console.log('Database seeded successfully.');
}

module.exports = { seedIfEmpty };
