// API платформы — все адреса сервера в одном файле; логики здесь нет, она в server/services/*.
//   /api/lesson/…   ученик: тест после урока
//   /api/exam/…     ученик: итоговый тест блока (вход по коду)
//   /api/teacher/…  кабинет преподавателя (один вход на всё)
//   /api/live/…     трансляция урока: преподаватель ведёт, ученики следуют
//   и ещё: /api/crm/v1, /api/app/v1, /api/manager, /api/clients, /api/me, /api/enter, /api/anketa, /api/practice, /api/slides, /api/kit, /api/free, /api/cron
// Каждый адрес с защитой и сервисом: docs/code/04-marshruty.md (новый адрес без строки там не пройдёт tests/docs.test.js)
import express from 'express';
import * as lesson from './services/lesson.js';
import * as exam from './services/exam.js';
import * as admin from './services/admin.js';
import * as live from './services/live.js';
import * as groups from './services/groups.js';
import * as attendance from './services/attendance.js';
import * as checks from './services/checks.js';
import * as settings from './services/settings.js';
import * as program from './services/program.js';
import * as analytics from './services/analytics.js';
import * as todo from './services/todo.js';
import * as notices from './services/notices.js';
import * as reviews from './services/reviews.js';
import * as subs from './services/substitutions.js';
import * as history from './services/history.js';
import * as extra from './services/extra.js';
import * as sessions from './services/sessions.js';
import * as scope from './scope.js';
import * as staff from './services/staff.js';
import * as cabinet from './services/cabinet.js';
import * as learn from './services/learn.js';
import { kitExamsReady } from './services/kit-exams.js';
import * as recordings from './services/recordings.js';
import * as pace from './services/pace.js';
import * as skills from './services/skills.js';
import * as polls from './services/polls.js';
import * as warmup from './services/warmup.js';
import * as practice from './services/practice.js';
import * as profile from './services/profile.js';
import * as prep from './services/prep.js';
import * as enroll from './services/enroll.js';
import * as pollstats from './services/pollstats.js';
import * as summary from './services/summary.js';
import * as questions from './services/questions.js';
import * as crm from './services/crm.js';
import * as crmEvents from './services/crm-events.js';
import * as crmGroups from './services/crm-groups.js';
import * as accounts from './services/accounts.js';
import * as parents from './services/parents.js';
import * as trials from './services/trials.js';
import * as trialSites from './services/trial-sites.js';
import * as manager from './services/manager.js';
import * as access from './services/access.js';
import * as enter from './services/enter.js';
import crypto from 'node:crypto';
import * as merges from './services/merge.js';
import * as retention from './services/retention.js';
import * as typing from './services/typing.js';
import * as gitsim from './services/gitsim.js';
import * as battles from './services/battles.js';
import * as push from './services/push.js';
import * as classbattle from './services/classbattle.js';
import * as speed from './services/speed.js';
import * as work from './services/work.js';
import * as workQuestions from './services/work-questions.js';
import * as grades from './services/grades.js';
import * as contacts from './services/contacts.js';
import * as clients from './services/clients.js';
import { readZip } from './zip.js';
import { rateLimit as dbLimit, limit as dbHit, exhausted as dbExhausted } from './limits.js';
import { studentsTable } from './services/students.js';
import { buildStats } from './reports/stats.js';
import { renderPdf } from './reports/pdf.js';
import { renderCsv } from './reports/csv.js';
import { checkPassword, issueCookie, clearCookie, isTeacher, currentUser, requireTeacher, requireStaff, requireRole, usingDefaultPassword, usingDerivedSecret, helperKey, userOf, ownerUid } from './auth.js';
import { getDb, dbStats, dbRegion } from './db.js';
import { lessonSource } from './slides/index.js';
import { runSandboxAsync } from '../engine/sandbox/index.js';
import { wrap, clientIp, attemptToken as token, isDeployed, rateLimit, sendCsv, errorHandler, HttpError, errorCode, olderVersion } from './http.js';

// что учитель не получает (21.12): код ученика и данные родителя из анкеты; текст родителю «Нужно внимание» (ключ parent) — тоже
const TEACHER_HIDDEN = new Set(['pin', 'parentName', 'parentPhone', 'birthDate']);
const safeFileName = (s) => String(s).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, '_').slice(0, 80) || 'report';
const lessonId = (req) => req.params.track + '/' + req.params.n;
// чья запись: группа ученика, занятия, анкеты, попытки, тестирования (учитель — только свои группы)
const OWNER_SQL = {
  groups: 'SELECT id AS g FROM study_groups WHERE id = ?', // 08.12: /groups/<чужая>/… — «Вернуть» у занятия чужой группы проходил мимо
  students: 'SELECT group_id AS g FROM students WHERE id = ?',
  meetings: 'SELECT group_id AS g FROM class_meetings WHERE id = ?',
  invites: 'SELECT group_id AS g FROM enroll_invites WHERE token = ?',
  sessions: 'SELECT group_id AS g FROM exam_sessions WHERE id = ?',
  'lesson-attempts': 'SELECT group_id AS g FROM quiz_attempts WHERE id = ?',
  'exam-attempts': 'SELECT s.group_id AS g FROM exam_attempts a JOIN exam_sessions s ON s.id = a.session_id WHERE a.id = ?',
  // сданная работа (22.12): чья — по нынешней группе ученика (перевели в другую группу — проверяет её учитель)
  'work-questions': 'SELECT s.group_id AS g FROM work_questions q JOIN students s ON s.id = q.student_id WHERE q.id = ?',
  work: 'SELECT s.group_id AS g FROM work_submissions w JOIN students s ON s.id = w.student_id WHERE w.id = ?',
};
// что саппорт не получает (22.12): код ученика и дату рождения; родителя видит — он связывается с семьёй (SPEC.md §7.35)
const SUPPORT_HIDDEN = new Set(['pin', 'birthDate']);
// 23.12: запрос без названной группы идёт с вырезкой учителя и по группам саппорта тоже — она обязана быть строже
if ([...SUPPORT_HIDDEN].some((k) => !TEACHER_HIDDEN.has(k))) throw new Error('SUPPORT_HIDDEN должен входить в TEACHER_HIDDEN');
// файл домашнего задания: архив целиком или файл из папки (страницы «Практика в браузере» и «ТЗ онлайн»)
const sendHomework = (res, lessonId, file) => {
  const abs = work.homeworkFile(lessonId, file);
  res.set('Cache-Control', 'private, no-store');
  if (file === 'homework.zip') res.attachment(lessonId.replace('/', '-') + '-homework.zip');
  res.sendFile(abs, { dotfiles: 'allow' }); // путь уже проверен (work.homeworkFile); локальная копия может лежать в папке с точкой
};
const fileParam = (req) => [].concat(req.params.file || []).join('/');
// /api/health: видит ли сервер файлы уроков (на Vercel — includeFiles) и делает ли версию без ответов
const slidesProbe = () => { try { return /correct: -1/.test(lessonSource('js/20', 'live') || '') ? 'ok' : 'нет файлов уроков'; } catch (e) { return 'ошибка: ' + e.message; } };

export function createApi() {
  const api = express.Router();
  // счёт запросов к базе: Server-Timing «db;desc="N запросов";dur=мс» — в каждом ответе API
  api.use((req, res, next) => {
    const st = { n: 0, ms: 0 }, t0 = performance.now();
    const json = res.json.bind(res);
    res.json = (body) => {
      if (!res.headersSent) res.setHeader('Server-Timing', `db;desc="${st.n} q";dur=${st.ms.toFixed(0)}, app;dur=${(performance.now() - t0).toFixed(0)}`);
      // каждый отказ сервера — с кодом для приложений (docs/APP-API.md): одно место на все маршруты
      if (res.statusCode >= 400 && body && typeof body.error === 'string' && !body.code) body = { ...body, code: errorCode(res.statusCode) };
      return json(body);
    };
    dbStats.run(st, next);
  });
  // Доступ с других адресов (LMS на своём домене, приложение-оболочка: capacitor://localhost) — только адресам из CORS_ORIGINS (через запятую).
  // Cookie с других адресов не принимаются (Allow-Credentials не ставим): там вход — только ключ устройства
  api.use((req, res, next) => {
    const list = String(process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!list.length) return next();
    res.vary('Origin'); // кеш (трансляция урока кешируется на 2 с) не отдаст ответ для одного адреса другому
    if (!list.includes(req.headers.origin)) return next();
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
    res.setHeader('Access-Control-Expose-Headers', 'Retry-After');
    if (req.method !== 'OPTIONS') return next();
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || 'Authorization, Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
    res.status(204).end();
  });
  // Сборку приложения из магазина исправить нельзя: слишком старой сервер отвечает «обновитесь» (APP_MIN_IOS / APP_MIN_ANDROID, например 1.4.0)
  api.use((req, res, next) => {
    const platform = String(req.headers['x-app-platform'] || '').toLowerCase();
    const min = platform === 'ios' ? process.env.APP_MIN_IOS : platform === 'android' ? process.env.APP_MIN_ANDROID : '';
    if (min && olderVersion(req.headers['x-app-version'], min)) return res.status(426).json({ error: 'Обновите приложение: эта версия больше не поддерживается', minVersion: min });
    next();
  });
  api.use(express.json({ limit: '400kb' }));
  api.use((req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  // тестирования курса (семь коротких, состав собирает движок-конструктор) становятся банками страницы теста до первого запроса
  api.use(wrap(async (req, res, next) => { await kitExamsReady(); next(); }));

  // ───────── Ученик: тест после урока
  const L = express.Router();
  // ограничения частоты — в базе (общие для всех копий сервера); «я здесь» раз в 30 с — в памяти (часто и безвредно)
  const startLimit = dbLimit('lesson-start', 200); // класс до 40 человек за одним адресом Wi-Fi школы
  L.get('/lessons', (req, res) => res.json(lesson.lessons()));
  L.get('/info', wrap(async (req, res) => res.json(await lesson.testInfo(req.query.id, req.query.g, req.query.device))));
  L.post('/start', startLimit, wrap(async (req, res) => res.json(await lesson.start(req.body || {}, clientIp(req)))));
  L.post('/retake', startLimit, wrap(async (req, res) => res.json(await lesson.retake(token(req)))));
  L.get('/state', wrap(async (req, res) => res.json(await lesson.studentState(token(req)))));
  L.put('/answer', wrap(async (req, res) => res.json(await lesson.saveAnswer(token(req), req.body || {}))));
  L.post('/finish', wrap(async (req, res) => res.json(await lesson.finish(token(req)))));
  api.use('/lesson', L);

  // ───────── Ученик: итоговый тест блока
  const E = express.Router();
  // код итогового: считаем только НЕВЕРНЫЕ коды с адреса (подбор), верный код весь класс вводит без ограничений
  const badCode = (run) => wrap(async (req, res) => {
    const k = 'rl:exam-code-bad:' + clientIp(req);
    if (await dbExhausted(k, 25, 60_000)) throw new HttpError(429, 'Слишком много неверных кодов. Подождите минуту.');
    try { res.json(await run(req)); }
    catch (e) { if (e.field === 'code' && (e.status === 404 || e.status === 400)) await dbHit(k, 25, 60_000); throw e; }
  });
  E.post('/check-code', badCode((req) => exam.checkCode(req.body?.code, req.body?.device, req.body?.had)));
  E.post('/join', dbLimit('exam-join', 200), badCode((req) => exam.join({ ...(req.body || {}), ip: clientIp(req), ua: req.headers['user-agent'] })));
  E.get('/state', wrap(async (req, res) => res.json(await exam.studentState(token(req)))));
  E.post('/start', wrap(async (req, res) => res.json(await exam.startAttempt(token(req)))));
  E.put('/answers', wrap(async (req, res) => res.json(await exam.saveAnswers(token(req), req.body || {}))));
  E.post('/run', wrap(async (req, res) => res.json(await exam.runCode(token(req), req.body || {}))));
  E.post('/event', wrap(async (req, res) => res.json(await exam.logEvent(token(req), req.body || {}))));
  E.post('/finish', wrap(async (req, res) => {
    const b = req.body || {};
    if (b.answers) { try { await exam.saveAnswers(token(req), b); } catch (e) { if (!e.finished) throw e; } }
    res.json(await exam.finishByStudent(token(req)));
  }));
  api.use('/exam', E);

  // ───────── Трансляция урока. Ученики забирают состояние раз в секунду; CDN кеширует ответ на 2 с (меньше Vercel не кеширует),
  // поэтому сервер получает примерно один запрос в секунду на класс, сколько бы учеников ни смотрело.
  const LV = express.Router();
  // учитель — только трансляции своих групп и тех, что сегодня подменяет (08.12, перепроверка: по ссылке чужой группы открывались
  // присутствие с именами, практика, вопросы учеников; ссылки всех групп — в /rooms). Ссылка без группы — общая, как раньше
  // саппорт (22.12) — так же; с 23.12 свои группы преподавателя — где он основной и где саппорт (SPEC.md §7.36)
  const ownIds = async (u) => (u.role === 'teacher' ? [...(await groups.idsOfTeacher(u.id)), ...(await groups.idsOfSupport(u.id))] : null); // null — все
  const ownRoom = (req, res, next) => requireTeacher(req, res, async () => {
    try {
      if (req.user.role === 'teacher') {
        const room = req.params.code ? await live.roomInfo(req.params.code).catch(() => null) : null;
        if (room && !room.group && room.teacher && room.teacher !== req.user.id) throw new HttpError(404, 'Не найдено'); // чужой показ пробного
        const g = req.params.code ? room?.group || null : req.body?.group || null;
        // 26.12: ссылка пары записана на одну группу, а вести урок может учитель любой из двух
        const own = g ? await ownIds(req.user) : [];
        if (g && !own.includes(String(g)) && !own.includes((await groups.find(g, { cached: true }))?.jointWith)) throw new HttpError(404, 'Не найдено');
      }
      next();
    } catch (e) { next(e); }
  });
  // страна запроса — заголовок Vercel (на сайте); локально и в тестах его нет — VPN не распознаётся
  const geoOf = (req) => ({ country: String(req.headers['x-vercel-ip-country'] || '').toUpperCase().slice(0, 2) });
  // трансляция из презентации, собранной движком (26.11): body.kit = { budget, extra, part, from } — как у страницы /kit/.
  // Презентация собирается под группу трансляции и хранится в ней: по ссылке трансляции у учителя и учеников один набор
  // слайдов. Явное kit: null (запуск из обычной презентации) возвращает обычную. Без поля kit (ссылка из кабинета) — не трогаем
  async function kitDeckFor(req, room) {
    if (!req.body || !('kit' in req.body)) return;
    const k = req.body.kit;
    if (!k) { await live.setDeck(room.code, null); return; }
    const d = await learn.deckData(room.lesson, { budget: k.budget, extras: k.extra, part: k.part, from: k.from, group: room.group || undefined, base: `${req.protocol}://${req.get('host')}` });
    if (!d) throw new HttpError(404, 'Урок не собирается движком');
    await live.setDeck(room.code, d);
    room.kit = true;
  }
  LV.post('/start', ownRoom, wrap(async (req, res) => { const r = await live.start(req.body?.lesson, req.body?.state); await kitDeckFor(req, r); res.json(r); }));
  // посещаемость: ученик по ссылке группы — кто в группе, «я здесь» раз в 30 с, «не смогу быть».
  // Лимиты «на адрес» — с запасом на класс: в Wi-Fi школы все ученики выходят с одного адреса (подбор кода ученика ограничен отдельно)
  LV.get('/:code/who', wrap(async (req, res) => res.json(await attendance.who(req.params.code, req.query.device))));
  LV.post('/:code/beat', rateLimit(600), wrap(async (req, res) => res.json(await attendance.beat(req.params.code, req.body || {}, clientIp(req), Date.now(), geoOf(req)))));
  // «в классе» местоположением (если ученик не в Wi-Fi класса, например с VPN): точка класса — по ноутбуку преподавателя
  LV.post('/:code/place', ownRoom, wrap(async (req, res) => res.json(await attendance.setClassPlace(req.params.code, req.body || {}))));
  // вопросы учеников: «У меня вопрос» → очередь у преподавателя; «Слушаю» / «Ответил»
  LV.post('/:code/question', dbLimit('question', 120), wrap(async (req, res) => res.json(await questions.ask(req.params.code, req.body || {}, clientIp(req)))));
  LV.post('/:code/question/mine', rateLimit(900), wrap(async (req, res) => res.json(await questions.mine(req.params.code, req.body || {}, clientIp(req)))));
  LV.post('/:code/gitsim', dbLimit('gitsim', 300), wrap(async (req, res) => res.json(await gitsim.saveByLesson(req.params.code, req.body || {}, clientIp(req)))));
  LV.post('/:code/typing', dbLimit('typing', 600), wrap(async (req, res) => res.json(await typing.save(req.params.code, req.body || {}, clientIp(req)))));
  LV.get('/:code/typing', ownRoom, wrap(async (req, res) => res.json(await typing.count(req.params.code, req.query.item))));
  LV.post('/:code/typing/live', rateLimit(2400), wrap(async (req, res) => res.json(await typing.progress(req.params.code, req.body || {}, clientIp(req)))));
  LV.get('/:code/typing/board', ownRoom, wrap(async (req, res) => { res.setHeader('Cache-Control', 'no-store'); res.json(await typing.board(req.params.code, req.query.item, req.query.run)); }));
  LV.post('/:code/away', dbLimit('away', 120), wrap(async (req, res) => res.json(await attendance.away(req.params.code, req.body || {}, clientIp(req)))));
  LV.post('/:code/question/cancel', rateLimit(120), wrap(async (req, res) => res.json(await questions.cancel(req.params.code, req.body || {}, clientIp(req)))));
  LV.get('/:code/questions', ownRoom, wrap(async (req, res) => res.json(await questions.list(req.params.code))));
  LV.post('/:code/questions/:id', ownRoom, wrap(async (req, res) => res.json(await questions.setStatus(req.params.code, req.params.id, req.body?.status))));
  LV.post('/:code/locate', dbLimit('locate', 120), wrap(async (req, res) => res.json(await attendance.locate(req.params.code, req.body || {}, clientIp(req)))));
  LV.post('/:code/excuse', dbLimit('excuse', 10), wrap(async (req, res) => res.json(await attendance.excuse(req.params.code, req.body || {}, clientIp(req)))));
  // 26.12 (журнал сайта 19.12 и 22.12): было 10 в минуту на адрес, а весь класс выходит с одного адреса школы — на компьютерах класса
  // «не вы?» в начале урока получало «Слишком много попыток». 120, как у других действий класса; устройство отвязывает только своё
  LV.post('/:code/forget', dbLimit('forget', 120), wrap(async (req, res) => res.json(await attendance.forgetDevice(req.params.code, req.body?.device))));
  // пульт преподавателя раз в минуту: «я здесь» (занятие не закроется, пока пульт открыт, даже если слайды не листают)
  // ответ: идёт ли занятие (meeting — id или null: урок закончился сам, пока пульт молчал больше часа — пульт предложит начать заново)
  LV.post('/:code/alive', ownRoom, wrap(async (req, res) => {
    if (!(await live.roomInfo(req.params.code)).group) return res.json({ ok: true, group: false }); // трансляция без группы: уроков, голосований и посещаемости нет
    const meeting = await attendance.teacherSeen(req.params.code, clientIp(req));
    await pace.tick(meeting).catch(() => { /* отчёт о времени не мешает уроку */ });
    res.json({ ok: true, group: true, meeting: meeting || null, nobody: await attendance.nobody(meeting) });
  }));
  // QR «в классе»: экран преподавателя (код меняется каждые 30 с) и отметка ученика по нему
  LV.get('/:code/checkin-qr', ownRoom, wrap(async (req, res) => res.json(await attendance.checkinQr(req.params.code, `${req.protocol}://${req.get('host')}`))));
  // «Вторая отметка» в середине пары — по кнопке на экране QR у преподавателя
  // «Я гость, пришёл посмотреть» — имя и, по желанию, контакт (в статистику группы не входит)
  // весь класс выходит через один Wi-Fi (один адрес), а «Нет, это не я» — вторая попытка (19.11)
  // QR «Для гостей» (23.11): пришли посмотреть — с телефона, имя и телефон обязательно; менеджер видит, кто пришёл на пробный
  LV.get('/:code/trial-guests', ownRoom, wrap(async (req, res) => res.json({ guests: await trials.count(req.params.code) }))); // пробный: сколько пришло по ссылке
  LV.get('/:code/guest-qr', ownRoom, wrap(async (req, res) => res.json(await attendance.guestQr(req.params.code, `${req.protocol}://${req.get('host')}`))));
  LV.post('/:code/guest', dbLimit('guest', 120), wrap(async (req, res) => res.json(await attendance.guest(req.params.code, req.body || {}))));
  // гость не в Wi-Fi класса (24.12): «Попросить учителя впустить»; учитель на экране урока — «Впустить» или «Нет»
  LV.post('/:code/guest/knock', dbLimit('knock', 120), wrap(async (req, res) => res.json(await attendance.knock(req.params.code, req.body || {}, clientIp(req)))));
  LV.post('/:code/guest/let', ownRoom, wrap(async (req, res) => res.json(await attendance.letGuest(req.params.code, req.body || {}))));
  // попытка в режиме «сам» — свой вариант до ответа (для аналитики навыков)
  LV.post('/:code/self-answer', rateLimit(300), wrap(async (req, res) => res.json(await attendance.selfAnswer(req.params.code, req.body || {}))));
  // голосование с устройств на слайде-вопросе: преподаватель — начать / статус / +15 с / закрыть; ученик — ответ / мой ответ
  LV.post('/:code/poll/start', ownRoom, wrap(async (req, res) => res.json(await polls.start(req.params.code, req.body || {}))));
  LV.get('/:code/poll', ownRoom, wrap(async (req, res) => res.json(await polls.status(req.params.code, req.query.slide, Date.now(), { peek: req.query.peek === '1' }))));
  LV.post('/:code/poll/extend', ownRoom, wrap(async (req, res) => res.json(await polls.extend(req.params.code, req.body?.slide))));
  LV.post('/:code/poll/close', ownRoom, wrap(async (req, res) => res.json(await polls.close(req.params.code, req.body || {}))));
  LV.post('/:code/poll/answer', rateLimit(300), wrap(async (req, res) => res.json(await polls.answer(req.params.code, req.body || {}))));
  // ученик: «Мои ответы» — свои ответы в закрытых голосованиях занятия (путь, верный ответ, объяснение)
  LV.get('/:code/poll/my', wrap(async (req, res) => res.json(await pollstats.myPolls(req.params.code, String(req.query.device || '')))));
  LV.get('/:code/poll/mine', wrap(async (req, res) => res.json(await polls.mine(req.params.code, { device: req.query.device, slide: req.query.slide }))));
  LV.post('/:code/check2', ownRoom, wrap(async (req, res) => res.json(await attendance.startCheck2(req.params.code))));
  LV.post('/:code/checkin', dbLimit('checkin', 120), wrap(async (req, res) => res.json(await attendance.checkin(req.params.code, req.body || {}, clientIp(req)))));
  // ссылка урока для группы — только по программе группы (следующий урок и один после него; пройденные — для теста)
  LV.post('/create', ownRoom, wrap(async (req, res) => {
    if (req.body?.group) await program.assertLink(req.body.group, req.body.lesson);
    // пройденный урок группы — ссылка сразу «сам» (16.11: трансляцию пройденного урока не запустить, ссылка ждала бы вечно)
    const passed = req.body?.group ? await program.isPassed(req.body.group, req.body.lesson) : false;
    const r = await live.create(req.body?.lesson, undefined, passed ? 'closed' : 'ready', req.body?.group || null);
    await kitDeckFor(req, r);
    res.json(r);
  }));
  // ученик по ссылке урока группы: запись урока, когда преподаватель её добавил (без входа — как сам урок)
  LV.get('/:code/recording', wrap(async (req, res) => res.json(await recordings.forRoom(req.params.code))));
  LV.get('/rooms', ownRoom, wrap(async (req, res) => {
    const list = await live.rooms(req.query.lesson);
    const ids = await ownIds(req.user), own = ids ? new Set(ids) : null;
    res.json(own ? list.filter((r) => !r.group || own.has(String(r.group))) : list);
  }));
  LV.post('/:code/go', ownRoom, wrap(async (req, res) => {
    // трансляция для группы — только её следующий урок (или продолжение последнего): не тот урок не начнётся
    const info = await live.roomInfo(req.params.code);
    if (info.group) await program.assertTeach(info.group, info.lesson);
    const r = await live.go(req.params.code, req.body?.state);
    const mid = await attendance.teacherStart(req.params.code, clientIp(req)); // занятие группы началось
    if (mid && info.group) r.wk = await warmup.lock(info.group, info.lesson, mid).catch(() => undefined); // разминка закреплена за занятием
    await pace.log(mid, r.other || req.body?.state); // время по слайдам — с первого слайда
    res.json(r);
  }));
  LV.put('/:code', ownRoom, wrap(async (req, res) => {
    const r = await live.push(req.params.code, req.body?.state, req.body?.base);
    const mid = await attendance.teacherSeen(req.params.code, clientIp(req)); // адрес сети класса — по пульту преподавателя
    if (!r.other) await pace.log(mid, req.body?.state); // время по слайдам: сменился слайд или шаг — запись
    res.json(r);
  }));
  LV.post('/:code/mode', ownRoom, wrap(async (req, res) => {
    const r = await live.setMode(req.params.code, req.body?.mode);
    if (req.body?.mode === 'free') await attendance.practiceStart(req.params.code); // «Отпустить на практику» — конец обязательной части
    res.json(r);
  }));
  // курсор преподавателя без Ably (локальный просмотр: ключа нет). shortcut: точка живёт в памяти одного процесса, на Vercel копий много —
  // поэтому при настроенном Ably (сайт) этих адресов нет, курсор идёт через Ably; понадобится без Ably на сайте — хранить в базе
  const cursors = new Map();
  const noAblyOnly = (req, res, next) => (process.env.ABLY_API_KEY ? res.status(404).json({ error: 'Курсор идёт через Ably' }) : next());
  LV.post('/:code/cursor', noAblyOnly, ownRoom, (req, res) => {
    const x = Number(req.body?.x), y = Number(req.body?.y), sl = Number(req.body?.s);
    if (![x, y, sl].every(Number.isFinite)) return res.status(400).json({ error: 'Нет точки' });
    if (cursors.size > 500) cursors.clear();
    cursors.set(String(req.params.code), { x, y, s: sl, at: Date.now() });
    res.json({ ok: true });
  });
  LV.get('/:code/cursor', noAblyOnly, (req, res) => { res.setHeader('Cache-Control', 'no-store'); res.json(cursors.get(String(req.params.code)) || null); });
  // батл группы на уроке (30.11, SPEC.md §7.28): преподаватель ведёт с проектора, ученики отвечают с телефонов
  LV.post('/:code/battle', ownRoom, wrap(async (req, res) => res.json(await classbattle.control(req.params.code, req.body || {}))));
  // весь класс за одним Wi-Fi: 40 телефонов спрашивают раз в 1,5 секунды — 1600 в минуту; при 1200 вопрос замирал (27.12)
  LV.get('/:code/battle', rateLimit(4000), wrap(async (req, res) => { res.setHeader('Cache-Control', 'no-store'); res.json(await classbattle.state(req.params.code, { device: String(req.query.device || '') })); }));
  LV.post('/:code/battle/answer', rateLimit(600), wrap(async (req, res) => res.json(await classbattle.answer(req.params.code, req.body || {}))));
  LV.post('/:code/token-teacher', ownRoom, wrap(async (req, res) => res.json(await live.ablyTokenRequest(req.params.code, 'teacher'))));
  LV.get('/:code/token', wrap(async (req, res) => res.json(await live.ablyTokenRequest(req.params.code, 'student', req.query.cid))));
  LV.post('/:code/stop', ownRoom, wrap(async (req, res) => {
    const r = await live.stop(req.params.code);
    await attendance.teacherStop(req.params.code);
    res.json(r);
  }));
  LV.get('/:code', wrap(async (req, res) => {
    const room = await live.view(req.params.code);
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=2');
    res.setHeader('Vercel-CDN-Cache-Control', 'max-age=2'); // кеш Vercel: один запрос к серверу в секунду на класс
    res.json(room);
  }));
  // подготовка к уроку: ученик — список и «Всё готово»
  LV.get('/:code/prep', wrap(async (req, res) => res.json(await prep.mine(req.params.code, String(req.query.device || ''), String(req.query.name || '')))));
  LV.post('/:code/prep', rateLimit(120), wrap(async (req, res) => res.json(await prep.confirm(req.params.code, req.body?.device, Date.now(), req.body?.name))));
  // второй экран преподавателя: присутствие на идущем занятии этой ссылки (кто в классе, онлайн, не пришёл, опоздал)
  LV.get('/:code/attendance', ownRoom, wrap(async (req, res) => {
    const { room, meeting } = await attendance.meetingOf(req.params.code);
    if (!room.group_id || !meeting) return res.json({ live: false });
    const m = await attendance.meetingView(meeting); // урок двух групп: ученики обеих (27.12)
    res.json(m ? { live: true, totals: m.totals, students: m.students.filter((s) => s.inRoster).map((s) => ({ name: s.name, status: s.status, place: s.place || null, late: !!s.late, lateMin: s.lateMin || 0 })), guests: m.guests.length } : { live: false });
  }));
  // автопроверка практики — живая таблица группы (попытки этого занятия)
  LV.get('/:code/practice', ownRoom, wrap(async (req, res) => {
    const { room, meeting } = await attendance.meetingOf(req.params.code);
    if (!room.group_id) return res.json({ parts: {} });
    res.json(await practice.groupView(room.group_id, room.lesson_id, { meetingId: meeting ? meeting.id : null, since: meeting ? 0 : Date.now() - 12 * 3600_000 }));
  }));
  api.use('/live', LV);
  // Обмен с CRM компании (docs/CRM-API.md): только чтение, по секретному ключу CRM_API_KEY (Vercel). Нет ключа на сервере — закрыто
  const C = express.Router();
  C.use(rateLimit(120), (req, res, next) => {
    const key = process.env.CRM_API_KEY || '';
    if (key.length < 24) return res.status(503).json({ error: 'Обмен с CRM не настроен' });
    const got = Buffer.from(String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')), want = Buffer.from(key);
    if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return res.status(401).json({ error: 'Неверный ключ' });
    next();
  });
  C.get('/groups', wrap(async (req, res) => res.json(await crm.groupsList())));
  C.get('/groups/:id/sessions', wrap(async (req, res) => res.json(await crm.groupSessions(req.params.id, `${req.protocol}://${req.get('host')}`))));
  C.get('/attendance', wrap(async (req, res) => res.json(await crm.attendance(req.query.since))));
  C.get('/lessons', wrap(async (req, res) => res.json(crm.lessons())));
  // пробные (29.11, docs/CRM-API.md раздел 5): CRM присылает записанных и забирает, кто пришёл
  C.put('/trials/signups', wrap(async (req, res) => res.json(await trials.saveSignups(req.body?.signups))));
  C.get('/trials', wrap(async (req, res) => res.json(await trials.results(req.query.since))));
  C.get('/lessons/:track/:n', wrap(async (req, res) => res.json(await crm.lesson(`${req.params.track}/${req.params.n}`, `${req.protocol}://${req.get('host')}`))));
  api.use('/crm/v1', C);

  // ───────── Приложения (App Store, Google Play) и LMS на другом адресе — docs/APP-API.md.
  // Вход один раз → ключ устройства в «Authorization: Bearer …»; сотрудник тем же ключом ходит в /api/teacher и /api/manager (server/auth.js).
  // Договор /api/app/v1: поля ответов только добавляются (tests/lesson/app-api.test.js); ломающее изменение — новый адрес /api/app/v2.
  // Кабинет ученика для приложения: /api/app/v1/me/… — те же маршруты, что /api/me/<личная ссылка>/… ниже, но секрета в адресе нет
  api.use(wrap(async (req, res, next) => {
    const m = /^\/app\/v1\/me(?=[/?]|$)/.exec(req.url);
    if (m) req.url = '/me/' + (await access.student(req)).token + req.url.slice(m[0].length);
    next();
  }));
  const A = express.Router();
  // лимит «на адрес» — с запасом на класс: 40 учеников ставят приложение в одном Wi-Fi школы (ссылку подобрать нельзя: 128 случайных бит)
  A.post('/auth/student', dbLimit('app-auth', 200), wrap(async (req, res) => {
    const b = req.body || {};
    res.json(await access.studentSignIn(b.link, b));
  }));
  A.post('/auth/staff', wrap(async (req, res) => {
    const r = await passwordLogin(req, res);
    const uid = r.uid === 'root' ? ownerUid() : r.uid;
    res.json({ ...(await access.issue('staff', uid, req.body || {})), user: await userOf(uid) });
  }));
  A.delete('/auth/session', wrap(async (req, res) => { await access.revoke(access.bearer(req)); res.json({ ok: true }); }));
  api.use('/app/v1', A);

  // ───────── Менеджер (23.11): поиск ученика и его карточка; «Пробный урок» — кто пришёл на показы (28.11: записывает CRM, docs/UX.md §5з22)
  const M = express.Router();
  const ONLY_CRM = 'В группе только ученики из CRM: поставьте ученика в группу по его коду на странице «Ученики»';
  // «Ближайшие занятия» группы: одно и то же у учителя (свои группы) и у менеджера (все, с 27.12)
  const sess = {
    list: wrap(async (req, res) => { const g = await groups.get(req.params.id); res.json({ sessions: await sessions.plan(g, await program.program(g.id)), changes: await sessions.changes(g) }); }),
    cancel: wrap(async (req, res) => res.json(await sessions.cancel(req.params.id, req.params.slot, Date.now(), req.user))),
    move: wrap(async (req, res) => res.json(await sessions.move(req.params.id, req.params.slot, req.body?.to, Date.now(), req.user))),
    restore: wrap(async (req, res) => res.json(await sessions.restore(req.params.id, req.params.slot, Date.now(), req.user))),
  };
  const mgrGroup = (g) => ({ room: g.room || null, jointWith: g.jointWith || null, planned: !!g.planned, startsAt: g.startsAt || null, id: g.id, title: g.title, teacherId: g.teacherId || null, supportId: g.supportId || null, schedule: g.schedule || [], count: g.count, archived: !!g.archived,
    crm: !!g.crmId, crmMentor: g.crmMentor || null, crmSupport: g.crmSupport || null });
  // 24.12, группы из CRM: действие менеджера уходит и в CRM (crm-groups.js push); ответ CRM — в поле crm, действие в LMS остаётся
  const toCrm = async (gid, what) => crmGroups.push(gid, what, await crmEvents.commandIo()).catch((e) => ({ ok: false, error: e.message }));
  const mgrTeachers = async () => (await staff.list()).filter((t) => t.role === 'teacher' && t.active).map((t) => ({ id: t.id, name: t.name }));
  const mgrSupports = mgrTeachers; // 23.12 (SPEC.md §7.36): саппорт группы — любой преподаватель, кроме основного этой группы
  M.use(requireStaff, requireRole('manager', 'head', 'owner'));
  M.get('/trials', wrap(async (req, res) => res.json({ ...await trials.shows(req.user), ...await trials.list(req.user) })));
  M.put('/trials/:at/teacher', wrap(async (req, res) => res.json(await trials.assign(req.user, req.params.at, req.body?.teacherId || null)))); // 26.12: кто проводит пробный
  M.get('/people', wrap(async (req, res) => res.json(await manager.people())));
  M.get('/students/:id', wrap(async (req, res) => res.json(await manager.card(req.params.id))));
  // аккаунты учеников и CRM (21.12): ждут группу; поставить в группу; ссылка сброса пароля; напоминания об оплате; принять новое из CRM
  M.get('/accounts/waiting', wrap(async (req, res) => res.json({ list: await accounts.waiting() })));
  M.get('/accounts/codes', wrap(async (req, res) => res.json(await accounts.codes()))); // ученики CRM с кодами и аккаунты без кода (23.12)
  // добавить одного ученика в группу по имени из аккаунта или CRM; единственный путь в группу у менеджера (24.12)
  const addOne = (req) => async (gid, name) => {
    const before = new Set((await groups.get(gid, { withArchived: true })).students.map((x) => x.id));
    const g = await groups.addStudents(gid, { students: name, mode: req.body?.mode });
    await exam.syncGroupRoster(g);
    // 22.12: ученик уже есть в группе под этим именем (активировал аккаунт без прежнего кода) — связываем с ним, второго не заводим
    return g.students.find((x) => !before.has(x.id)) || g.students.find((x) => x.key === lesson.nameKey(name));
  };
  M.post('/accounts/:id/place', wrap(async (req, res) => res.json(await accounts.placeInGroup(req.params.id, String(req.body?.groupId || ''), addOne(req), req.body?.name))));
  // 24.12, Кирилл: «учеников из crm распределить по группам в lms»: в группу по коду CRM, ещё до регистрации ученика
  M.post('/accounts/codes/:code/place', wrap(async (req, res) => res.json(await accounts.placeCode(req.params.code, String(req.body?.groupId || ''), addOne(req), req.body?.name))));
  M.post('/accounts/:id/reset', wrap(async (req, res) => res.json(await accounts.resetLink(req.params.id))));
  M.post('/students/:id/parent-reset', wrap(async (req, res) => res.json(await parents.resetLink(req.params.id)))); // родитель забыл пароль (27.12)
  M.get('/crm/reminders', wrap(async (req, res) => res.json({ list: await crmEvents.reminders() })));
  M.post('/crm/sync', wrap(async (req, res) => res.json(await crmEvents.sync())));
  // 29.11: удержание и оплата учителя, перевод между группами, отчисление с причиной (как «Убрать из группы» у учителя)
  M.get('/retention', wrap(async (req, res) => {
    const [d, risk, left, moves] = await Promise.all([retention.overview(), clients.risk(), retention.leavers(), retention.movers()]); // 26.12: кто может уйти, почему уходят и переводят, сколько остаётся
    res.json({ ...retention.withoutPay(d), risk, left, moves });
  }));
  M.put('/groups/:id/start', wrap(async (req, res) => res.json(await retention.setStart(req.params.id, req.body?.date))));
  // 22.12, Кирилл: «надо привязывать учителей к определённым группам» — менеджер ставит учителя группе сам (из «Удержания»)
  // 22.12, Кирилл: «менеджер имел возможность создания групп и полный контроль»: группы из CRM не приходят, учеников в них ставит менеджер.
  // Только управление (название, учитель, расписание, ученики, архив); уроки, журнал и программа — у учителя в кабинете
  // 26.12: на каком уроке группа — менеджеру в списке и на странице группы; два направления сразу — оба названия, id нет; курс пройден — null
  // 26.12: даты группы — старт, ближайшее занятие, окончание курса (sessions.dates: расписание, отмены, переносы, каникулы)
  const lessonOf = async (g) => {
    const [p, unplaced] = await Promise.all([program.program(g.id), program.unplaced(g.id)]);
    const d = await sessions.dates(g, p, Date.now(), !unplaced || g.planned), dates = { start: d.start, next: d.next?.at || null, end: d.end };
    if (unplaced) return { unplaced: true, lesson: null, dates };
    const cur = p.current, one = cur.length === 1 ? cur[0] : null;
    return { unplaced: false, lesson: cur.length ? { id: one?.id || null, name: cur.map((l) => l.name).join(' и '), title: one?.title || '' } : null, dates };
  };
  M.get('/groups', wrap(async (req, res) => res.json({ groups: await Promise.all((await groups.list({ archived: req.query.archived === '1', noTest: true })).map(async (g) => ({ ...mgrGroup(g), ...await lessonOf(g) }))), teachers: await mgrTeachers(), supports: await mgrSupports(), slots: await groups.slots() })));
  M.get('/groups/:id', wrap(async (req, res) => { const g = await groups.get(req.params.id); res.json({ ...mgrGroup(g), jointTitle: g.jointWith ? (await groups.find(g.jointWith))?.title || null : null, stretch: (await program.program(g.id)).stretch.on, ...await lessonOf(g), students: g.students.map((x) => ({ id: x.id, fullName: x.fullName, mode: x.mode, modeSet: x.modeSet })), teachers: await mgrTeachers(), supports: await mgrSupports(), slots: await groups.slots(g.id) }); }));
  M.post('/groups', wrap(async (req, res) => {
    const b = req.body || {};
    if (!program.isLesson(b.position)) throw new HttpError(400, 'Выберите урок, с которого группа начинает', { field: 'position' });
    if (b.schedule) await groups.checkSlot(b.schedule, '', b.room); // расписание с ошибкой или занятое время — отказ до того, как группа появится
    // 24.12, Кирилл: «Только ученики из crm могут состоять в группах» — список имён не принимаем, учеников ставят по коду CRM («Ученики»)
    if (String(b.students || '').trim()) throw new HttpError(400, ONLY_CRM, { field: 'students' });
    const g = await groups.create({ title: b.title });
    await program.setPosition(g.id, b.position);
    if (b.teacherId) await groups.setTeacher(g.id, b.teacherId, { onlyTeachers: true });
    if (b.schedule) await groups.setSchedule(g.id, b.schedule, b.room || undefined);
    await exam.syncGroupRoster(await groups.get(g.id));
    const crm = await toCrm(g.id, 'create');
    res.json({ ...mgrGroup(await groups.get(g.id)), ...(crm ? { crmReply: crm } : {}) });
  }));
  M.patch('/groups/:id', wrap(async (req, res) => {
    const before = await groups.get(req.params.id, { withArchived: true });
    // 24.12: на каком уроке группа (у группы из CRM места в программе нет, пока менеджер его не укажет)
    // 25.12: дата старта (YYYY-MM-DD, по Бишкеку): позже сегодняшней — группа запланирована, учителю до старта не видна
    if (req.body?.startsOn !== undefined) { const t = Date.parse(String(req.body.startsOn) + 'T00:00:00+06:00'); if (!Number.isFinite(t)) throw new HttpError(400, 'Укажите дату старта', { field: 'startsOn' }); await groups.setStart(before.id, t); }
    // 25.12: второй месяц HTML&CSS (растяжка) и «учится вместе с» (совместные занятия двух групп)
    if (req.body?.stretch !== undefined) await program.setStretch(before.id, !!req.body.stretch);
    if (req.body?.jointWith !== undefined) { await groups.setJoint(before.id, req.body.jointWith || null); await (await import('./services/group-setup.js')).fill(); } // у пары недостающие урок и расписание — от партнёра
    if (req.body?.position !== undefined) { if (!program.isLesson(req.body.position)) throw new HttpError(400, 'Выберите урок, который у группы следующий', { field: 'position' }); await program.setPosition(before.id, req.body.position); }
    const g = await groups.update(req.params.id, { title: req.body?.title, archived: req.body?.archived });
    const crm = g.title !== before.title ? await toCrm(g.id, 'title') : g.archived !== before.archived ? await toCrm(g.id, 'archive') : null;
    res.json({ ...mgrGroup(g), ...(crm ? { crmReply: crm } : {}) });
  }));
  M.put('/groups/:id/schedule', wrap(async (req, res) => res.json(mgrGroup(await groups.setSchedule(req.params.id, await groups.checkSlot(req.body?.schedule, (await groups.get(req.params.id)).id), req.body?.room)))));
  // каникулы школы (26.12): периоды без занятий, у всех групп сразу (settings.js holidays)
  // 27.12: отменить и перенести занятие может и менеджер, не только учитель
  M.get('/groups/:id/sessions', sess.list);
  M.post('/groups/:id/sessions/:slot/cancel', sess.cancel);
  M.post('/groups/:id/sessions/:slot/move', sess.move);
  M.post('/groups/:id/sessions/:slot/restore', sess.restore);
  M.get('/holidays', wrap(async (req, res) => res.json({ list: await settings.holidays() })));
  M.put('/holidays', wrap(async (req, res) => res.json({ list: await settings.setHolidays(req.body?.list) })));
  M.post('/groups/:id/students', wrap(async () => { throw new HttpError(400, ONLY_CRM, { field: 'students' }); })); // прежний адрес «Добавить учеников» (до 24.12)
  M.put('/groups/:id/teacher', wrap(async (req, res) => {
    const g = await groups.setTeacher(req.params.id, req.body?.teacherId || null, { onlyTeachers: true });
    await crmGroups.learnStaff(g.id, 'teacher'); // в CRM учитель ещё не связан с сотрудником LMS — выбор менеджера и есть связь
    const crm = await toCrm(g.id, 'teacher');
    if (g.jointWith) { await crmGroups.learnStaff(g.jointWith, 'teacher'); await toCrm(g.jointWith, 'teacher'); } // связанная группа сменилась вместе (groups.setBoth)
    res.json({ id: g.id, teacherId: g.teacherId ?? null, ...(crm ? { crmReply: crm } : {}) });
  }));
  // 22.12, Кирилл: «Есть второй учитель, его называют саппортом»: менеджер ставит саппорта группе так же, как учителя
  // 25.12: группа CRM с другим названием, чем прежняя группа LMS: связать (crm-groups.js linkLms); подсказка — по совпавшим именам
  M.get('/groups/:id/lms-match', wrap(async (req, res) => res.json({ groups: await crmGroups.candidates((await groups.get(req.params.id)).id) })));
  M.post('/groups/:id/swap', wrap(async (req, res) => res.json(await crmGroups.swapLms((await groups.get(req.params.id)).id, String(req.body?.groupId || ''))))); // 25.12: связал не ту пару — поменять местами
  M.post('/groups/:id/link', wrap(async (req, res) => res.json(await crmGroups.linkLms((await groups.get(req.params.id)).id, String(req.body?.groupId || '')))));
  M.put('/groups/:id/support', wrap(async (req, res) => {
    const g = await groups.setSupport(req.params.id, req.body?.supportId || null);
    await crmGroups.learnStaff(g.id, 'support');
    const crm = await toCrm(g.id, 'support');
    if (g.jointWith) { await crmGroups.learnStaff(g.jointWith, 'support'); await toCrm(g.jointWith, 'support'); } // связанная группа сменилась вместе (groups.setBoth)
    res.json({ id: g.id, supportId: g.supportId ?? null, ...(crm ? { crmReply: crm } : {}) });
  }));
  // «связался» (22.12): менеджер отмечает, что связался с учеником или родителем — саппорт и учитель это видят
  M.post('/students/:id/contact', dbLimit('contact', 120), wrap(async (req, res) => res.json(await contacts.mark(req.params.id, req.user, req.body?.note))));
  // 26.12: перевод, возврат и повторное обучение — с причиной (reason, note; возврат — backReason, backNote), без неё 400
  M.post('/students/:id/move', wrap(async (req, res) => res.json(await merges.moveStudent(req.params.id, req.body?.groupId, Date.now(), req.user, { reason: req.body?.reason, note: req.body?.note }))));
  M.patch('/students/:id', wrap(async (req, res) => {
    const { archived, leftReason, leftNote, mode, backReason, backNote } = req.body || {};
    // карточка открыта давно, а другой менеджер уже заморозил: срок заморозки не стираем
    if (archived && (await history.frozenNow(req.params.id))) throw new HttpError(409, 'Ученик уже на заморозке: обновите карточку');
    const st = await groups.updateStudent(req.params.id, { archived, leftReason, leftNote, mode }, Date.now(), { by: req.user, needWhy: true, backReason, backNote });
    await exam.syncGroupRoster(await groups.get(st.groupId));
    res.json(st);
  }));
  // история обучения (24.12): заморозка с причиной и сроком (разморозка — PATCH archived: false) и повторное обучение в новой группе
  M.post('/students/:id/freeze', wrap(async (req, res) => {
    const st = await merges.freeze(req.params.id, req.body || {}, req.user);
    await exam.syncGroupRoster(await groups.get(st.groupId));
    res.json(st);
  }));
  M.post('/students/:id/restudy', wrap(async (req, res) => res.json(await merges.restudy(req.params.id, req.body?.groupId, req.user, Date.now(), { reason: req.body?.reason, note: req.body?.note }))));
  // 21.12: коды учеников выдаёт менеджер (учитель их больше не видит): новый код, если старый узнал кто-то другой
  M.post('/students/:id/code', wrap(async (req, res) => { const st = await groups.updateStudent(req.params.id, { newCode: true }); res.json({ code: st.pin }); }));
  M.post('/students/:id/report-link', wrap(async (req, res) => res.json(await summary.reportLink(req.params.id))));
  // подмена учителя (08.12, Кирилл: «подмену назначает менеджер с согласия учителя»): занятия на неделю, просьба одному или всем, отмена
  M.get('/todo', wrap(async (req, res) => res.json(await todo.manager()))); // «Сегодня» менеджера (26.12): дела из его разделов одним списком
  M.get('/subs', wrap(async (req, res) => res.json(await subs.board())));
  M.post('/subs', wrap(async (req, res) => res.json(await subs.ask(req.user, req.body || {}))));
  M.post('/subs/:id/cancel', wrap(async (req, res) => res.json(await subs.cancel(req.user, req.params.id))));
  // доп. занятие ученику (24.12, Кирилл: «назначение доп. занятий через менеджера ученику и его подтверждение так же через менеджера»)
  M.post('/students/:id/extra', wrap(async (req, res) => res.json(await extra.create(req.user, req.params.id, req.body || {}))));
  M.post('/extra/:id', wrap(async (req, res) => res.json(await extra.mark(req.user, req.params.id, req.body || {}))));
  // колокольчик менеджера (08.12): ответы учителей на его просьбы
  // «Отзывы» (26.12): все отзывы учеников, новые сверху; открыл вкладку — прочитаны; ответ приходит ученику в кабинет
  M.get('/reviews', wrap(async (req, res) => res.json(await reviews.list())));
  M.post('/reviews/read', wrap(async (req, res) => res.json(await reviews.readAll(req.body?.until))));
  M.post('/reviews/:id/reply', wrap(async (req, res) => res.json(await reviews.reply(req.user, req.params.id, req.body || {}))));
  M.get('/notices', wrap(async (req, res) => res.json(await notices.list(req.user))));
  M.post('/notices/read', wrap(async (req, res) => res.json(await notices.readAll(req.user))));
  api.use('/manager', M);

  // ───────── Менеджер по работе с клиентами (24.12, роль client): «С кем связаться» и «Связался» с итогом (server/services/clients.js).
  // Руководитель и владелец тоже могут открыть /clients/; менеджеру этот кабинет не нужен (Кирилл: «Менеджер и менеджер по работе с клиентами - разные роли»)
  const K = express.Router();
  K.use(requireStaff, requireRole('client', 'head', 'owner'));
  K.get('/list', wrap(async (req, res) => res.json(await clients.board(req.user))));
  K.post('/students/:id/contact', dbLimit('contact', 120), wrap(async (req, res) => res.json(await clients.contact(req.params.id, req.user, req.body || {}))));
  K.get('/notices', wrap(async (req, res) => res.json(await notices.list(req.user))));
  K.post('/notices/read', wrap(async (req, res) => res.json(await notices.readAll(req.user))));
  api.use('/clients', K);
  // пробный урок по презентации ml-free (web/free/01/, 28.11): слайд «о преподавателе» — кто ведёт показ (или вошедший учитель смотрит свой);
  // сайт гостя с практики — опубликовать, удалить своим ключом, открыть (в песочнице: чужой HTML не видит платформу)
  api.get('/free/mentor', rateLimit(300), wrap(async (req, res) => res.json(await trials.mentor(req.query.live, req.query.live ? null : await currentUser(req).catch(() => null)))));
  // shortcut: публиковать может любой (как было у ml-free), от засорения базы — только лимит с адреса; пойдёт мусор — пускать только с идущего показа
  api.post('/free/publish', dbLimit('free-publish', 60), express.raw({ type: 'multipart/form-data', limit: '2300kb' }),
    wrap(async (req, res) => res.json(await trialSites.publish(req.body, req.headers['content-type'], `${req.protocol}://${req.get('host')}`))));
  api.post('/free/delete', dbLimit('free-delete', 60), wrap(async (req, res) => res.json(await trialSites.remove(req.body || {}))));
  api.get('/free/site/:id', rateLimit(300), wrap(async (req, res) => {
    const html = await trialSites.site(req.params.id);
    res.set({ 'Cache-Control': 'no-store, max-age=0', 'Vercel-CDN-Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Referrer-Policy': 'no-referrer' });
    if (html == null) return res.status(404).type('html').send('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><title>Сайт не найден</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;700&display=swap"><body style="margin:0;padding:48px 20px;font:400 17px/1.5 Manrope,system-ui,sans-serif"><h1 style="margin:0 0 8px;font-size:28px;line-height:1.2">Сайт не найден</h1><p style="margin:0">Его удалили или прошло 14 дней.</p></body></html>');
    res.set('Content-Security-Policy', trialSites.CSP).type('html').send(html);
  }));
  // личная страница ученика и родителя по секретной ссылке: все уроки, только этот ученик
  // кабинет ученика (23.11, docs/TZ.md часть 2): по личной ссылке, без входа. Лимит открытий «на адрес» — с запасом на класс:
  // 40 учеников за одним Wi-Fi школы открывают и обновляют кабинет (24.11: при 60 в минуту часть класса получала «слишком много попыток»)
  // вход в кабинет без личной ссылки (24.11, docs/UX.md §5ю): устройство, знакомое с урока. Вход по коду из 6 цифр закрыт 27.12
  // (Кирилл: «старый код… вообще не нужен»): страницы им не пользуются, а перебрать шесть цифр мог любой
  api.post('/enter/device', dbLimit('enter-dev', 120), wrap(async (req, res) => res.json({ who: await enter.known(req.body?.device) })));
  // аккаунт ученика (21.12): регистрация по логину (с 23.12; раньше почта), активация кодом из CRM, сброс пароля по ссылке от менеджера. Ключ аккаунта — в теле, не в адресе
  api.post('/account/register', dbLimit('acc-reg', 100), // 24.12: 20 в минуту не хватало классу за одним Wi-Fi
    wrap(async (req, res) => res.json(await accounts.register(req.body || {}))));
  api.post('/account/login', dbLimit('acc-login', 120), wrap(async (req, res) => res.json(await accounts.login(req.body || {}, clientIp(req)))));
  api.post('/account/state', rateLimit(600), wrap(async (req, res) => res.json(await accounts.state(req.body?.a, { device: req.body?.device }))));
  api.post('/account/activate', dbLimit('acc-act', 60), wrap(async (req, res) => res.json(await accounts.activate(req.body?.a, req.body || {}, clientIp(req)))));
  api.post('/account/password', dbLimit('acc-pass', 60), wrap(async (req, res) => res.json(await accounts.setPassword(req.body?.a, req.body || {}))));
  api.post('/account/mode', dbLimit('acc-mode', 60), wrap(async (req, res) => res.json(await accounts.setMode(req.body?.a, req.body || {})))); // формат обучения, один раз (24.12)
  api.post('/account/reset', dbLimit('acc-reset', 20), wrap(async (req, res) => res.json(await accounts.resetPassword(req.body || {}))));
  api.post('/account/verify', dbLimit('acc-verify', 30), wrap(async (req, res) => res.json(await accounts.confirmEmail(req.body || {}))));
  api.post('/account/verify/resend', dbLimit('acc-mail', 20), wrap(async (req, res) => res.json(await accounts.resendVerify(req.body?.a))));
  api.post('/account/forgot', dbLimit('acc-mail', 20), wrap(async (req, res) => res.json(await accounts.forgot(req.body || {}))));
  // кабинет родителя (24.12, server/services/parents.js): вход тем же /account/login (в ответе p вместо a), дальше только чтение по ключу родителя.
  // Ключ в теле запроса, не в адресе
  api.post('/parent/state', rateLimit(600), wrap(async (req, res) => res.json(await parents.state(req.body?.p))));
  api.post('/parent/password', dbLimit('par-pass', 60), wrap(async (req, res) => res.json(await parents.setPassword(req.body?.p, req.body || {}))));
  api.post('/parent/child', rateLimit(600), wrap(async (req, res) => res.json(await parents.child(req.body?.p, req.body?.id))));
  // блокировка из CRM закрывает весь кабинет ученика (ТЗ CRM §3: приостановить доступ, прогресс не трогать)
  api.use('/me/:token', wrap(async (req, res, next) => {
    const why = await accounts.blockedByStudentToken(req.params.token);
    if (why && req.path.startsWith('/open/')) return res.redirect(302, '/me/'); // это переход, а не запрос: в кабинете причина и кнопка к менеджеру (02.01)
    if (why) throw new HttpError(403, `Доступ приостановлен: ${why}. Напишите менеджеру.`, { blocked: true });
    next();
  }));
  // все презентации открыты (21.12): ещё не пройденный урок — ссылка «сам» без группы (без трансляции и без отметки на уроке).
  // Это переход: ключ заменили или урока нет в программе — в кабинет, а не на белый экран с ответом сервера (02.01)
  api.get('/me/:token/open/:track/:n', rateLimit(600), wrap(async (req, res) => res.redirect(302, await cabinet.selfLink(req.params.token, lessonId(req)).catch((e) => { if (e.status === 404) return '/me/'; throw e; }))));
  api.get('/me/:token/cabinet', rateLimit(600), wrap(async (req, res) => res.json(await cabinet.cabinet(req.params.token, Date.now(), { visit: req.query.look !== '1' }))));
  // отдельным запросом, а не вместе с кабинетом: на общем компьютере номер устройства меняется, когда ссылка другого ученика уже открылась (me.js)
  api.post('/me/:token/device', rateLimit(600), wrap(async (req, res) => { await accounts.knowDevice(await cabinet.studentOf(req.params.token), req.body?.device); res.json({ ok: true }); }));
  api.post('/me/:token/goal', dbLimit('goal', 30), wrap(async (req, res) => res.json(await cabinet.setGoal(req.params.token, req.body?.goal, req.body?.kind))));
  api.post('/me/:token/gitsim', dbLimit('gitsim', 300), wrap(async (req, res) => res.json(await gitsim.saveByToken(req.params.token, req.body || {}))));
  api.post('/me/:token/exit', dbLimit('exit', 10), wrap(async (req, res) => res.json(await cabinet.exitReason(req.params.token, req.body || {}))));
  // отзыв ученика и ответ менеджера (26.12, server/services/reviews.js): оставить отзыв; «ответ прочитан» — открыл «Профиль»
  api.post('/me/:token/reviews', dbLimit('review', 30), wrap(async (req, res) => res.json(await reviews.add(req.params.token, req.body || {}))));
  api.post('/me/:token/reviews/seen', dbLimit('review-seen', 120), wrap(async (req, res) => res.json(await reviews.seen(req.params.token))));
  api.post('/me/:token/excuse', dbLimit('excuse', 10), wrap(async (req, res) => res.json(await cabinet.excuse(req.params.token, req.body?.reason, clientIp(req), req.body?.device, req.body?.at))));
  api.get('/me/:token/practice/:track/:n', rateLimit(600), wrap(async (req, res) => res.json(await cabinet.practiceOf(req.params.token, lessonId(req)))));
  api.post('/me/:token/practice/:track/:n/:part', dbLimit('practice', 300),
    express.raw({ type: ['application/zip', 'application/x-zip-compressed', 'application/octet-stream'], limit: '4mb' }),
    wrap(async (req, res) => res.json(await cabinet.check(req.params.token, lessonId(req), req.params.part, Buffer.isBuffer(req.body) ? readZip(req.body) : practice.fromList(req.body?.files), clientIp(req)))));
  // работы в LMS (22.12, SPEC.md §7.35): тест урока, самостоятельное и домашнее — что сдано и какая оценка; сдать архивом .zip;
  // файлы домашнего задания — только после теста урока на все верные ответы (иначе 403)
  api.get('/me/:token/work/:track/:n', rateLimit(600), wrap(async (req, res) => res.json(await work.lessonWork(req.params.token, lessonId(req)))));
  api.post('/me/:token/work/:track/:n/:part', dbLimit('work', 300),
    express.raw({ type: ['application/zip', 'application/x-zip-compressed', 'application/octet-stream'], limit: '4mb' }),
    wrap(async (req, res) => res.json(await work.submit(req.params.token, lessonId(req), req.params.part, Buffer.isBuffer(req.body) ? req.body : null))));
  // вопрос к заданию (27.12, server/services/work-questions.js): ответит саппорт; «ответ прочитан» — открыл урок
  api.post('/me/:token/ask/:track/:n/:part', dbLimit('work-ask', 60), wrap(async (req, res) => res.json(await workQuestions.ask(req.params.token, lessonId(req), req.params.part, req.body || {}))));
  api.post('/me/:token/ask-seen/:track/:n', dbLimit('work-ask-seen', 300), wrap(async (req, res) => res.json(await workQuestions.seen(req.params.token, lessonId(req)))));
  api.get('/me/:token/homework/:track/:n/*file', rateLimit(600), wrap(async (req, res) => {
    const w = await work.lessonWork(req.params.token, lessonId(req));
    if (!w.homework) throw new HttpError(404, 'У этого урока нет домашнего задания');
    if (w.homework.locked) throw new HttpError(403, 'Домашнее задание откроется после теста урока: ответьте верно на все вопросы', { reason: 'test' });
    sendHomework(res, w.lessonId, fileParam(req));
  }));
  // учёба по движку-конструктору (docs/ENGINE-API.md): тренировка на сегодня, ответ на упражнение, мои навыки, карта курса.
  // Ответов с одного адреса много: класс из 40 человек тренируется за одним Wi-Fi школы
  api.get('/me/:token/learn', rateLimit(600), wrap(async (req, res) => res.json(await learn.home(req.params.token, { extra: req.query.more === '1', lesson: req.query.lesson, testing: req.query.testing === '1' }))));
  api.post('/me/:token/learn/answer', dbLimit('learn', 1200), wrap(async (req, res) => res.json(await learn.answer(req.params.token, req.body || {}))));
  api.get('/me/:token/learn/skills', rateLimit(600), wrap(async (req, res) => res.json(await learn.skills(req.params.token))));
  api.get('/me/:token/learn/roadmap', rateLimit(600), wrap(async (req, res) => res.json(await learn.roadmap(req.params.token))));
  // рейтинг группы (27.12, SPEC.md §7.39): место на этой неделе, очки по видам, итог прошлой недели
  api.get('/me/:token/rating', rateLimit(600), wrap(async (req, res) => res.json(await learn.groupRating(req.params.token))));
  api.post('/me/:token/learn/rating', dbLimit('learn-rating', 30), wrap(async (req, res) => res.json(await learn.setRating(req.params.token, req.body?.on !== false))));
  // батлы (30.11, SPEC.md §7.28): дуэль за сутки с одноклассником; ответ проверяет сервер, время считает сервер
  api.get('/me/:token/battles', rateLimit(600), wrap(async (req, res) => res.json(await battles.home(req.params.token))));
  api.get('/me/:token/battles/incoming', rateLimit(600), wrap(async (req, res) => res.json(await battles.incoming(req.params.token))));
  api.post('/me/:token/battles', dbLimit('battle-new', 30), wrap(async (req, res) => res.json(await battles.challenge(req.params.token, req.body?.opponent))));
  api.post('/me/:token/battles/:id/play', rateLimit(600), wrap(async (req, res) => res.json(await battles.play(req.params.token, req.params.id))));
  api.post('/me/:token/battles/:id/answer', dbLimit('battle-answer', 600), wrap(async (req, res) => res.json(await battles.answer(req.params.token, req.params.id, req.body || {}))));
  api.post('/me/:token/battles/:id/decline', dbLimit('battle-decline', 60), wrap(async (req, res) => res.json(await battles.decline(req.params.token, req.params.id))));
  // «Скорость кода» (30.11): кусок кода из пройденного и результат набора (свой рекорд)
  api.get('/me/:token/speed', rateLimit(600), wrap(async (req, res) => res.json(await speed.next(req.params.token))));
  api.post('/me/:token/speed', dbLimit('speed', 300), wrap(async (req, res) => res.json(await speed.save(req.params.token, req.body || {}))));
  // уведомления на телефон (30.11): ключ устройства от Expo и настройки ученика (время напоминания, батлы, пауза на неделю)
  api.post('/me/:token/push', dbLimit('push-reg', 60), wrap(async (req, res) => res.json(await push.register(req.params.token, req.body || {}))));
  api.delete('/me/:token/push', dbLimit('push-reg', 60), wrap(async (req, res) => res.json(await push.unregister(req.params.token, req.body?.pushToken))));
  api.get('/me/:token/push/prefs', rateLimit(600), wrap(async (req, res) => res.json(await push.prefs(req.params.token))));
  api.put('/me/:token/push/prefs', dbLimit('push-prefs', 120), wrap(async (req, res) => res.json(await push.setPrefs(req.params.token, req.body || {}))));
  api.post('/me/:token/data-request', dbLimit('data-request', 10), wrap(async (req, res) => res.json(await push.requestDeletion(req.params.token))));
  // рассылка по расписанию: Vercel Cron присылает «Authorization: Bearer <CRON_SECRET>»; без переменной рассылки нет
  api.get('/cron/push', wrap(async (req, res) => {
    const secret = process.env.CRON_SECRET || '';
    if (!secret) throw new HttpError(503, 'Рассылка не настроена: нет CRON_SECRET');
    const got = String(req.get('authorization') || '');
    if (got.length !== secret.length + 7 || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from('Bearer ' + secret))) throw new HttpError(401, 'Нет доступа');
    res.json(await push.run());
  }));
  api.get('/me/:token', rateLimit(600), wrap(async (req, res) => res.json(await summary.personalReport(req.params.token))));
  // анкета ученика по личной ссылке из WhatsApp: открыть (его данные и код, если уже заполнил) и отправить
  api.get('/anketa/:token', rateLimit(60), wrap(async (req, res) => res.json(await enroll.open(req.params.token, { device: req.query.device }))));
  // помощник на ноутбуке отметил «отправлено» (код ссылки — секретный; отметка ничего не раскрывает)
  api.post('/anketa/:token/sent', rateLimit(120), wrap(async (req, res) => { await enroll.mark(req.params.token, req.body?.what === 'remind' ? 'remind' : 'send'); res.json({ ok: true }); }));
  api.post('/anketa/:token/phone', rateLimit(60), wrap(async (req, res) => res.json(await enroll.claim(req.params.token, req.body?.device))));
  api.post('/anketa/:token', dbLimit('anketa', 120), wrap(async (req, res) => res.json(await enroll.submit(req.params.token, req.body || {}, { device: req.body?.device }))));

  // ───────── Автопроверка практики (SPEC.md, модуль 12): архив ZIP или файлы → шаги ✓/✗ и подсказка к первому несделанному.
  // ?code= — ссылка группы (попытка сохраняется за учеником по устройству), без неё — проверка без сохранения.
  api.get('/practice/:track/:n', (req, res) => res.json({ parts: practice.available(lessonId(req)) }));
  api.post('/practice/:track/:n/:part/check', dbLimit('practice', 300),
    express.raw({ type: ['application/zip', 'application/x-zip-compressed', 'application/octet-stream'], limit: '4mb' }),
    wrap(async (req, res) => {
      // домашнее задание проверяется только из кабинета ученика: там знают, пройден ли тест урока (22.12, SPEC.md §7.35)
      if (req.params.part === 'homework') throw new HttpError(403, 'Домашнее задание сдаётся в кабинете ученика, после теста урока', { reason: 'test' });
      const files = Buffer.isBuffer(req.body) ? readZip(req.body) : practice.fromList(req.body?.files);
      res.json(await practice.check({ lessonId: lessonId(req), part: req.params.part, files, code: String(req.query.code || '') || null, device: String(req.query.device || '') || null, ip: clientIp(req) }));
    }));

  // разминка под группу — вставка слайдов в урок по ссылке группы (ученику до разбора — без ответов)
  async function warmupFor(lessonId, a) {
    if (!a.access?.code) return '';
    try {
      const { group, lesson } = await live.roomInfo(a.access.code);
      if (!group || lesson !== lessonId) return '';
      const { meeting } = await attendance.meetingOf(a.access.code);
      const d = await warmup.forLesson(group, lessonId, { meetingId: meeting?.id || null });
      return d.picks.length ? warmup.injection(d.picks, { withAnswers: a.variant === 'full' }) : '';
    } catch { return ''; } // разминка не должна ломать урок
  }

  // ───────── Слайды урока: файл урока отдаёт только сервер — преподавателю всегда, ученику по ссылке группы.
  // Пока урок не начался или идёт объяснение — версия без ответов и пояснений (server/slides: stripAnswers).
  api.get('/slides/:track/:file', wrap(async (req, res) => {
    const m = /^(\d{2})\.js$/.exec(req.params.file || '');
    const id = req.params.track + '/' + (m ? m[1] : 'xx');
    res.type('application/javascript');
    let a;
    try { a = await live.slidesAccess(id, String(req.query.k || ''), await isTeacher(req)); }
    catch (e) {
      if (e.status === 403 || e.status === 400) return res.status(200).send('window.LESSON_ACCESS = { denied: true };');
      console.error(e); // база не отвечает: страница урока покажет «Сервер временно недоступен» (ответ 200 — иначе браузер не выполнит файл)
      return res.status(200).send('window.LESSON_ACCESS = { denied: true, down: true };');
    }
    let deck = await live.deckOf(a.access.code); // трансляция по собранной движком презентации: тот же набор слайдов у всех
    // своего файла урока нет — слайды собирает движок: урок, собранный из навыков (вводные «Старт», уроки второго месяца htmlx/14…)
    if (!deck && !lessonSource(id, 'full')) {
      const group = (a.access.code && (await live.roomInfo(a.access.code)).group) || undefined, site = `${req.protocol}://${req.get('host')}`;
      deck = await learn.deckData(id, { group, base: site });
    }
    if (deck) { const kitFile = learn.deckScriptOf(deck, id, a.variant); if (kitFile) return res.send(kitFile + '\nwindow.LESSON_ACCESS = ' + JSON.stringify(a.access) + ';'); }
    const file = lessonSource(id, a.variant);
    if (!file) return res.status(200).send('window.LESSON_ACCESS = { denied: true, missing: true };');
    res.send(file + (await warmupFor(id, a)) + '\nwindow.LESSON_ACCESS = ' + JSON.stringify(a.access) + ';');
  }));

  // презентация урока, собранная движком-конструктором (docs/ENGINE-TZ.md, раздел 4): её показывает страница /kit/?l=html/01.
  // Только преподавателю: в файле ответы. Без входа страница уходит в кабинет (там вход)
  api.get('/kit/deck/:track/:file', wrap(async (req, res) => {
    const m = /^(\d{2})\.js$/.exec(req.params.file || '');
    res.type('application/javascript');
    if (!(await isTeacher(req))) return res.send("location.replace('/teacher/');");
    res.send((m && await learn.deckScript(req.params.track + '/' + m[1], { budget: req.query.budget, from: req.query.from, part: req.query.part, extras: req.query.extra, base: `${req.protocol}://${req.get('host')}` })) || 'window.LESSON_ACCESS = { denied: true, missing: true };');
  }));

  // ───────── Преподаватель: вход
  api.get('/teacher/me', wrap(async (req, res) => {
    let user = await currentUser(req).catch(() => null);
    const teacher = !!user;
    // преподаватель (23.12, SPEC.md §7.36): где он основной (с подменами) и где только саппорт — кабинет показывает обе работы
    if (user?.role === 'teacher') {
      const [teach, sup] = await Promise.all([groups.idsOfTeacher(user.id), groups.idsOfSupport(user.id)]);
      user = { ...user, teachGroups: teach, supportGroups: sup.filter((id) => !teach.includes(id)) };
    }
    res.json({ teacher, user, defaultPassword: usingDefaultPassword(), deployed: isDeployed(), ...(teacher ? { derivedSecret: usingDerivedSecret() } : {}) });
  }));
  // вход по паролю — один на кабинет (cookie) и приложение (ключ устройства): те же отказы и та же защита от подбора
  async function passwordLogin(req, res) {
    if (usingDefaultPassword() && isDeployed()) throw new HttpError(503, 'На сервере не задан пароль. Добавьте переменную окружения TEACHER_PASSWORD и перезапустите.');
    const r = await checkPassword(req.body?.password, clientIp(req), Date.now(), req.body?.login);
    if (r.locked) {
      res.setHeader('Retry-After', String(r.retryAfter));
      throw new HttpError(429, `Слишком много неверных паролей. Вход с этого устройства закрыт на ${Math.ceil(r.retryAfter / 60)} мин.`);
    }
    if (!r.ok) throw new HttpError(401, req.body?.login ? 'Неверный логин или пароль' : 'Неверный пароль');
    return r;
  }
  api.post('/teacher/login', wrap(async (req, res) => {
    const r = await passwordLogin(req, res);
    issueCookie(res, req.secure, r.uid === 'root' ? ownerUid() : r.uid);
    res.json({ ok: true });
  }));
  api.post('/teacher/logout', (req, res) => { clearCookie(res); res.json({ ok: true }); });

  const T = express.Router();
  T.use(requireTeacher);
  // учитель — только свои группы (23.11, docs/TZ.md §1): область на весь запрос, группы её соблюдают (server/scope.js)
  T.use(wrap(async (req, res, next) => {
    if (req.user.role !== 'teacher') return next();
    // 23.12, Кирилл: «Пусть будет преподаватель роль, а у группы как основной преподаватель или как саппорт» (SPEC.md §7.36):
    // права в группе — по месту в ней. Свои группы — где основной (с подменами) и где саппорт. Запрос о группе, где он только
    // саппорт, идёт с ролью 'support' (22.12: родителя видит, код ученика нет; подтверждает посещаемость); «Требуют внимания»
    // (/support) — тоже, по одним группам саппорта. Остальное — как у учителя
    const [teach, supp] = await Promise.all([groups.idsOfTeacher(req.user.id), groups.idsOfSupport(req.user.id)]);
    const onlySup = new Set(supp.filter((id) => !teach.includes(id)));
    let sup = false;
    // 21.12, Кирилл: учителю «успеваемость и посещаемость, и возможность быстро написать в вацап. Больше учителю ничего не надо»;
    // коды учеников и родители — у менеджера. Вырезаем из любого ответа кабинета, чтобы новый маршрут не открыл их случайно
    const json = res.json.bind(res);
    res.json = (body) => json(body && JSON.parse(JSON.stringify(body, (k, v) => (sup ? SUPPORT_HIDDEN.has(k) : TEACHER_HIDDEN.has(k) || (k === 'parent' && typeof v === 'string')) ? undefined : v)));
    let ids = new Set([...teach, ...supp]);
    const named = [];
    // группа названа в запросе (?group=…, в теле group или groupId) — только своя (24.11: посещаемость урока чужой группы открывалась по её номеру)
    for (const g of [req.query.group, req.body?.group, req.body?.groupId]) if (g) { if (!ids.has(String(g))) throw new HttpError(404, 'Группа не найдена'); named.push(String(g)); }
    // запись чужой группы по её номеру (28.11: личная ссылка чужому ученику, его заметка, чужие попытки и тестирования) — «не найдено».
    // Записи без группы (тестирование «без группы», тест урока по имени) — общие, как раньше
    const db = await getDb();
    const owners = [];
    // как маршрутизатор: без учёта регистра и с раскодированным номером (иначе /STUDENTS/… и %61bc проходили мимо проверки)
    const m = /^\/(groups|students|meetings|invites|sessions|lesson-attempts|exam-attempts|work|work-questions)\/([^/]+)/i.exec(req.path);
    if (m) {
      let id; try { id = decodeURIComponent(m[2]); } catch { throw new HttpError(400, 'Неверный адрес'); }
      owners.push(OWNER_SQL[m[1].toLowerCase()], id);
    }
    if (req.body?.studentId) owners.push(OWNER_SQL.students, req.body.studentId);
    for (let i = 0; i < owners.length; i += 2) {
      const g = (await db.get(owners[i], [String(owners[i + 1])]))?.g;
      if (g && !ids.has(String(g))) throw new HttpError(404, owners[i] === OWNER_SQL.groups ? 'Группа не найдена' : 'Не найдено');
      if (g) named.push(String(g));
    }
    // область саппорта — только группы, где он саппорт и не основной: в ответ не попадут родители его «учительских» групп.
    // Без названной группы — область всех его групп с вырезкой учителя: она строже (TEACHER_HIDDEN включает всё из SUPPORT_HIDDEN)
    if (req.path === '/support' && onlySup.size) { sup = true; ids = onlySup; }
    else if (named.length && named.every((g) => onlySup.has(g))) { sup = true; ids = new Set(named); } // хоть одна своя как основного — права учителя
    if (sup) req.user = { ...req.user, role: 'support' }; // копия: объект сотрудника общий в кеше входа
    scope.run({ groupIds: ids }, next);
  }));

  // Тесты уроков
  T.get('/lessons', (req, res) => res.json(lesson.lessons()));
  // «Сегодня» и «Группы» одним запросом (22.11, скорость): было groups-overview + lessons/overview, потом по запросу ссылок на каждый урок
  T.get('/groups-board', wrap(async (req, res) => {
    // ссылки уроков групп — сами, до ответа: «▶ Начать урок» сразу ведёт в трансляцию (docs/TZ.md 3.2)
    const now = Date.now(), programs = {};
    await Promise.all((await groups.list()).filter((g) => !g.planned).map(async (g) => sessions.prepareRooms(g, (programs[g.id] = await program.program(g.id, now)))));
    const [list, tests] = await Promise.all([analytics.overview(now, programs), lesson.overview(req.query.since)]); // программы — те же, второй раз не считаем
    const ids = [...new Set(list.flatMap((g) => (g.current || []).map((c) => c.id)))];
    const rooms = await Promise.all(ids.map((id) => live.rooms(id)));
    res.json({ list, tests, rooms: Object.fromEntries(ids.map((id, i) => [id, rooms[i].filter((r) => !r.group || scope.allowed(r.group))])) }); // чужих ссылок учителю не отдаём (27.12)
  }));
  T.get('/lessons/:track/:n/bank', wrap(async (req, res) => res.json(await lesson.lessonBank(lessonId(req)))));
  // «Возврат» к прошлым темам: набор из 5 вопросов, где группа ошибалась
  T.get('/reviews', wrap(async (req, res) => res.json(await lesson.reviewsList())));
  T.post('/reviews', wrap(async (req, res) => res.json(await lesson.createReview(req.body || {}))));
  T.get('/reviews/:rid', wrap(async (req, res) => res.json(await lesson.reviewView(req.params.rid))));
  T.get('/lessons/:track/:n/results', wrap(async (req, res) => res.json(await lesson.lessonResults(lessonId(req), req.query.since, req.query.group))));
  T.get('/lessons/:track/:n/results.csv', wrap(async (req, res) => {
    const r = await lesson.lessonResults(lessonId(req), req.query.since, req.query.group);
    sendCsv(res, r.lesson.title, lesson.lessonCsv(r));
  }));
  T.get('/lesson-attempts/:id', wrap(async (req, res) => res.json(await lesson.attemptDetail(req.params.id))));
  T.delete('/lesson-attempts/:id', wrap(async (req, res) => res.json(await lesson.deleteAttempt(req.params.id))));

  // Группы: список учеников; журнал группы — уроки и итоговые тесты
  T.get('/groups', wrap(async (req, res) => res.json((await groups.list({ archived: req.query.archived === '1' })).filter((g) => !g.planned))));
  // группу заводят руководитель и владелец (27.11, Кирилл: «Учитель не должен иметь возможность создавать группу»); учителю её назначают
  T.post('/groups', requireRole('head', 'owner'), wrap(async (req, res) => {
    const b = req.body || {};
    if (b.position !== undefined && !program.isLesson(b.position)) throw new HttpError(400, 'Выберите урок, с которого группа продолжает', { field: 'position' });
    const g = await groups.create(b);
    if (b.position) await program.setPosition(g.id, b.position);
    res.json(g);
  }));
  // Тестовые ученики преподавателя: своя группа из четверых с кодами 000000–000003, ссылка на кабинет первого
  // (server/services/groups.js testStudent). students: имена и ссылки всех четверых, чтобы открыть соперника в батле.
  // Новой группе сразу ставим место в программе: с пройденными уроками у ученика открыты тренажёр, навыки и батлы
  T.post('/test-student', requireRole('head', 'owner'), wrap(async (req, res) => {
    const t = await groups.testStudent();
    if (t.created) await program.setPosition(t.groupId, 'html/05');
    res.json({ ...(await summary.reportLink(t.studentId)), code: t.students[0].code, name: t.name, group: groups.TEST_GROUP, created: t.created, students: await Promise.all(t.students.map(async (x) => ({ name: x.name, code: x.code, path: (await summary.reportLink(x.id)).path }))) });
  }));
  // Программа группы: линия прогресса, правка (стартовая точка, направление, «провели без трансляции», «вместе с прошлым уроком»)
  // посещаемость: расписание группы, ручная отметка-исключение, страница ученика
  // занятия группы на 2 недели (22.11, docs/TZ.md 3.2): урок каждому — по программе; отменить, перенести, вернуть
  T.get('/groups/:id/sessions', sess.list);
  T.post('/groups/:id/sessions/:slot/cancel', sess.cancel);
  T.post('/groups/:id/sessions/:slot/move', sess.move);
  T.post('/groups/:id/sessions/:slot/restore', sess.restore);
  // сотрудники (23.11, docs/TZ.md §1) — только руководитель и владелец; пароль в ответе — только при создании и сбросе
  const HEAD = requireRole('head', 'owner');
  T.get('/staff', HEAD, wrap(async (req, res) => res.json(await staff.list())));
  T.post('/staff', HEAD, wrap(async (req, res) => res.json(await staff.create(req.body || {}))));
  T.post('/staff/:id', HEAD, wrap(async (req, res) => res.json(await staff.update(req.params.id, { name: req.body?.name, role: req.body?.role })))); // имя и роль (23.12)
  T.post('/staff/:id/active', HEAD, wrap(async (req, res) => res.json(await staff.setActive(req.params.id, !!req.body?.on))));
  T.post('/staff/:id/password', HEAD, wrap(async (req, res) => res.json(await staff.resetPassword(req.params.id))));
  // учитель группы — назначает руководитель или владелец
  T.put('/groups/:id/teacher', requireRole('head', 'owner'), wrap(async (req, res) => res.json(await groups.setTeacher(req.params.id, req.body?.teacherId || null))));
  T.put('/groups/:id/schedule', HEAD, wrap(async (req, res) => res.json(await groups.setSchedule(req.params.id, req.body?.schedule))));
  // навыки группы: уровень освоения по каждому навыку (из ответов в тестах и разминке)
  T.get('/lessons/:track/:n/prep', wrap(async (req, res) => res.json(await prep.forGroup(lessonId(req), String(req.query.group || '')))));
  T.get('/groups/:id/profile', wrap(async (req, res) => res.json(await profile.groupProfile(req.params.id))));
  T.post('/groups/:id/notes', wrap(async (req, res) => res.json(await profile.addNote(req.params.id, req.body?.text))));
  T.get('/groups/:id/practice', wrap(async (req, res) => res.json(await practice.groupView(req.params.id, String(req.query.lesson || '')))));
  T.get('/students/:id/practice', wrap(async (req, res) => res.json({ attempts: await practice.studentAttempts(req.params.id, String(req.query.lesson || '')) })));
  T.get('/groups/:id/skills', wrap(async (req, res) => res.json(await skills.groupSkills(await groups.get(req.params.id)))));
  // движок-конструктор (docs/ENGINE-API.md): план урока, состав тестирования и урок повторения под группу; отчёт по пакету курса
  T.get('/kit/report', wrap(async (req, res) => res.json(await learn.report())));
  T.get('/kit/tree', wrap(async (req, res) => res.json(await learn.tree())));
  // навыки урока: обязательные, дополнительные и что нужно знать новичку до урока (программа курса, от группы не зависит)
  // ?extra=a,b: дополнительные навыки, которые учитель ставит в занятие: в ответе расклад занятия с ними
  T.get('/kit/lessons/:track/:n/skills', wrap(async (req, res) => res.json(await learn.lessonSkills(lessonId(req), String(req.query.extra || '').split(',').filter(Boolean)))));
  T.get('/kit/program', wrap(async (req, res) => res.json(await learn.courseProgram())));
  T.get('/groups/:id/kit/lesson/:track/:n', wrap(async (req, res) => res.json(await learn.lessonPlan(req.params.id, lessonId(req), { budget: req.query.budget }))));
  // презентация урока, собранная под эту группу (страница /kit/?l=html/01&g=<группа>): учитель видит только свои группы
  T.get('/groups/:id/kit/deck/:track/:file', wrap(async (req, res) => {
    const m = /^(\d{2})\.js$/.exec(req.params.file || '');
    res.type('application/javascript');
    res.send((m && await learn.deckScript(req.params.track + '/' + m[1], { budget: req.query.budget, from: req.query.from, part: req.query.part, extras: req.query.extra, group: req.params.id, base: `${req.protocol}://${req.get('host')}` })) || 'window.LESSON_ACCESS = { denied: true, missing: true };');
  }));
  T.get('/groups/:id/kit/exam/:exam', wrap(async (req, res) => res.json(await learn.examPlan(req.params.id, req.params.exam))));
  // дополнительные навыки, которые учитель поставил этой группе в уроке: по ним тренажёр даёт упражнения её ученикам
  T.get('/groups/:id/kit/extras/:track/:n', wrap(async (req, res) => res.json(await learn.groupExtras(req.params.id, lessonId(req)))));
  T.put('/groups/:id/kit/extras/:track/:n', wrap(async (req, res) => res.json(await learn.setGroupExtras(req.params.id, lessonId(req), req.body?.skills))));
  // презентация урока повторения этой группы (страница /kit/?review=t1&g=<группа>&part=2)
  T.get('/groups/:id/kit/review-deck/:file', wrap(async (req, res) => {
    const m = /^(\w+)\.js$/.exec(req.params.file || '');
    res.type('application/javascript');
    res.send((m && await learn.reviewDeckScript(req.params.id, m[1], req.query.part, `${req.protocol}://${req.get('host')}`)) || 'window.LESSON_ACCESS = { denied: true };');
  }));
  // ?part=2: второй урок повторения (следующие по слабости навыки)
  T.get('/groups/:id/kit/review/:exam', wrap(async (req, res) => res.json(await learn.reviewPlan(req.params.id, req.params.exam, req.query.part))));
  // сеть класса (Wi-Fi): какие адреса платформа считает классом; поправить — «да / нет / как решит платформа»
  T.get('/settings/networks', wrap(async (req, res) => res.json(await attendance.networks())));
  T.put('/settings/networks', wrap(async (req, res) => res.json(await attendance.setNetwork(req.body?.net, req.body?.status))));
  T.post('/meetings/:id/class-net', wrap(async (req, res) => res.json(await attendance.confirmClassNet(req.params.id, req.body?.net))));
  // анкета ученика: ссылки по номерам WhatsApp, отметка «отправил / напомнил», убрать ссылку, всё из анкет — CSV
  T.get('/groups/:id/invites', requireRole('head', 'owner'), wrap(async (req, res) => res.json(await enroll.list(req.params.id))));
  T.post('/groups/:id/invites', requireRole('head', 'owner'), wrap(async (req, res) => res.json(await enroll.create(req.params.id, req.body?.list))));
  // очередь для помощника на ноутбуке: файл с сообщениями (кому ещё не отправлено / кому напомнить)
  // ключ для помощника рассылки (вместо пароля в Терминале), на 6 часов
  T.post('/helper-key', (req, res) => res.json({ key: helperKey(req.authUid), hours: 6 }));
  T.get('/groups/:id/invites/queue', requireRole('head', 'owner'), wrap(async (req, res) => {
    const origin = (req.get('x-forwarded-proto') || req.protocol) + '://' + req.get('host');
    const q = await enroll.queue(req.params.id, req.query.what === 'remind' ? 'remind' : 'send', origin);
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent('рассылка ' + q.group + (q.what === 'remind' ? ' напоминание' : '') + '.json')}`);
    res.json(q);
  }));
  T.post('/invites/:token/sent', requireRole('head', 'owner'), wrap(async (req, res) => res.json(await enroll.mark(req.params.token, req.body?.what))));
  T.delete('/invites/:token', requireRole('head', 'owner'), wrap(async (req, res) => res.json(await enroll.revoke(req.params.token))));
  T.get('/groups/:id/anketa.csv', requireRole('head', 'owner'), wrap(async (req, res) => { const g = await groups.get(req.params.id); sendCsv(res, 'Анкеты ' + g.title, await enroll.csv(g.id)); }));
  T.post('/meetings/:id/mark', wrap(async (req, res) => res.json(await attendance.mark(req.params.id, req.body || {}, Date.now(), req.user))));
  // проверка посещаемости урока саппортом (22.12, SPEC.md §7.35): «Всё верно» после окончания урока; исправления — ручной отметкой выше
  T.post('/meetings/:id/confirm', requireRole('support', 'head', 'owner'), wrap(async (req, res) => res.json(await checks.confirm(req.params.id, req.user, Date.now(), req.body?.groupId || null))));
  T.get('/students/:id/report', wrap(async (req, res) => res.json(await analytics.studentReport(req.params.id))));
  // оценки ученика за уроки и модули, рекомендации (22.12, SPEC.md §7.35); «связался» — отметка, чтобы второй не звонил о том же
  T.get('/students/:id/grades', wrap(async (req, res) => res.json(await grades.ofStudent(await analytics.studentReport(req.params.id)))));
  T.get('/students/:id/contacts', wrap(async (req, res) => res.json({ list: await contacts.history(req.params.id) })));
  T.post('/students/:id/contact', dbLimit('contact', 120), wrap(async (req, res) => res.json(await contacts.mark(req.params.id, req.user, req.body?.note))));
  // вопросы учеников к заданиям (27.12) и работы, которые автопроверка не смогла оценить; работа, её архив, исправить оценку
  T.get('/work', wrap(async (req, res) => { await work.settle(); res.json({ questions: await workQuestions.open(), list: work.byTask(await work.queue()) }); }));
  T.get('/work-questions', wrap(async (req, res) => res.json({ open: (await workQuestions.open()).length })));
  T.get('/work-questions/:id', wrap(async (req, res) => res.json(await workQuestions.view(req.params.id))));
  T.post('/work-questions/:id/reply', wrap(async (req, res) => res.json(await workQuestions.reply(req.user, req.params.id, req.body || {}))));
  T.get('/work/:id', wrap(async (req, res) => res.json(await work.detail(req.params.id))));
  T.get('/work/:id/content', wrap(async (req, res) => res.json(await work.content(req.params.id))));
  T.get('/work/:id/download', wrap(async (req, res) => { const f = await work.download(req.params.id); res.attachment(f.name).type('application/zip').send(f.buf); }));
  T.post('/work/:id/grade', wrap(async (req, res) => res.json(await work.grade(req.params.id, req.user, req.body || {}))));
  // домашнее задание для сотрудника: «ТЗ онлайн» и архив со стартовыми файлами (ученикам — через кабинет после теста)
  T.get('/homework/:track/:n/*file', wrap(async (req, res) => sendHomework(res, lessonId(req), fileParam(req))));
  // кабинет саппорта (22.12): кому нужно внимание во всех его группах (с отметкой «связался»), сколько работ ждёт проверки и уроки,
  // посещаемость которых он ещё не подтвердил (checks: идут, не проверены, проверены)
  T.get('/support', wrap(async (req, res) => {
    const list = await groups.list();
    const per = await Promise.all(list.map(async (g) => { const a = await analytics.groupAnalytics(g); const tag = (x) => ({ ...x, groupId: g.id, group: g.title }); return { attention: a.attention.map(tag), watch: a.watch.map(tag), snoozed: a.snoozed.map(tag) }; }));
    const by = (k) => per.flatMap((x) => x[k]).sort((a, b) => (!!a.contact - !!b.contact) || b.level - a.level || a.name.localeCompare(b.name, 'ru'));
    res.json({ attention: by('attention'), watch: by('watch'), snoozed: by('snoozed'), review: (await work.queue()).length, questions: (await workQuestions.open()).length, groups: list.map((g) => ({ id: g.id, title: g.title, count: g.count })), checks: await checks.overview(list) });
  }));
  T.get('/groups-overview', wrap(async (req, res) => res.json(await analytics.overview())));
  T.get('/todo', wrap(async (req, res) => res.json(await todo.list()))); // «Дела» на «Сегодня» — по всем группам
  T.get('/extra', wrap(async (req, res) => res.json({ list: await extra.ofTeacher(req.user.id) }))); // мои доп. занятия (24.12): «Сегодня»
  T.get('/feedback', wrap(async (req, res) => res.json(await groups.feedback()))); // «Группы» внизу: почему пришли и почему ушли
  // пробный урок (28.11, docs/UX.md §5з22): «Провести» — показ презентации ml-free с трансляцией; кто пришёл; «О себе» для слайда знакомства
  T.post('/trial', wrap(async (req, res) => res.json(await trials.start(req.user))));
  T.get('/trials', wrap(async (req, res) => res.json({ ...await trials.shows(req.user), ...await trials.list(req.user) }))); // trials — пробные списком (26.12)
  T.get('/about', wrap(async (req, res) => res.json(await trials.about(req.user))));
  T.put('/about', wrap(async (req, res) => res.json(await trials.setAbout(req.user, req.body || {}))));
  T.get('/notices', wrap(async (req, res) => res.json(await notices.list(req.user)))); // колокольчик: опоздания, обновления, просьбы о подмене
  T.post('/notices/read', wrap(async (req, res) => res.json(await notices.readAll(req.user))));
  // ответ на просьбу о подмене кнопкой в колокольчике (08.12): { answer: 'yes' } — «Согласен» / «Беру», иначе «Не могу»
  T.post('/subs/:id', wrap(async (req, res) => res.json(await subs.answer(req.user, req.params.id, req.body?.answer === 'yes'))));
  T.get('/groups/:id/analytics', wrap(async (req, res) => res.json(await analytics.groupAnalytics(await groups.get(req.params.id)))));
  T.get('/groups/:id/grades', wrap(async (req, res) => res.json(await grades.ofGroup(await groups.get(req.params.id)))));
  // «Не закончили, продолжим на следующем» (docs/TZ.md 3.2 п. 4)
  T.post('/groups/:id/lessons/:track/:n/continue', wrap(async (req, res) => res.json(await program.markContinue(req.params.id, lessonId(req)))));
  // запись урока группы (docs/TZ.md 3.5): часть, «записи нет», запись другой группы; others — у кого ещё есть запись этого урока
  T.get('/groups/:id/lessons/:track/:n/recording', wrap(async (req, res) => res.json({ ...(await recordings.list((await groups.get(req.params.id)).id, lessonId(req))), others: await recordings.others(lessonId(req), req.params.id) })));
  T.post('/groups/:id/lessons/:track/:n/recording', wrap(async (req, res) => {
    const b = req.body || {};
    if (b.none) return res.json(await recordings.markNone(req.params.id, lessonId(req)));
    if (b.from) return res.json(await recordings.borrow(req.params.id, lessonId(req), b.from));
    res.json(await recordings.setPart(req.params.id, lessonId(req), b.part ?? 1, b.url));
  }));
  T.get('/groups/:id/program', wrap(async (req, res) => res.json(await program.program((await groups.get(req.params.id)).id))));
  T.post('/groups/:id/program', wrap(async (req, res) => {
    const b = req.body || {};
    if (b.position) return res.json(await program.setPosition(req.params.id, b.position));
    if (b.track) return res.json(await program.setTrack(req.params.id, b.track, b.count));
    if (b.done) return res.json(await program.markDone(req.params.id, b.done));
    if (b.joined) return res.json(await program.markDone(req.params.id, b.joined, Date.now(), 'joined')); // две темы за одно занятие
    if (b.stretch !== undefined) return res.json(await program.setStretch(req.params.id, !!b.stretch));
    if (b.plus !== undefined) return res.json(await program.setPlus(req.params.id, b.plus)); // уроки по выбору группы
    throw new HttpError(400, 'Что изменить в программе?');
  }));
  // проверка урока по правилам презентации — отчёт собирается при сборке сайта (engine/lesson-rules.json)
  T.get('/lessons/:track/:n/rules', wrap(async (req, res) => res.json(pace.lessonRules(lessonId(req)))));
  // разминка под группу: какие вопросы и почему; «другой вопрос» / «убрать» / «подобрать заново» — до начала урока
  T.get('/lessons/:track/:n/warmup', wrap(async (req, res) => res.json(await warmup.forLesson(String(req.query.group || ''), lessonId(req)))));
  T.post('/lessons/:track/:n/warmup', wrap(async (req, res) => res.json(await warmup.edit(String(req.body?.group || ''), lessonId(req), req.body || {}))));
  // «Как прошёл урок»: план автора и факт по слайдам для группы
  T.get('/lessons/:track/:n/pace', wrap(async (req, res) => res.json(await pace.lessonReport(lessonId(req), String(req.query.group || '')))));
  // урок глазами каждой группы: следующий / проведён / рано — для страницы урока
  T.get('/lessons/:track/:n/program', wrap(async (req, res) => res.json(await analytics.lessonForGroups(lessonId(req)))));
  T.get('/groups/:id', wrap(async (req, res) => {
    const g = await groups.get(req.params.id);
    res.json({ group: g, journal: await studentsTable(req.query.since, g), attendance: await attendance.groupAttendance(g), merges: await merges.mergesOf(g.id) });
  }));
  // объединение групп: что будет → объединить (группа :id продолжает, from — вливается) → отменить
  T.get('/groups/:id/merge-preview', wrap(async (req, res) => res.json(await merges.preview(req.params.id, String(req.query.from || '')))));
  T.post('/groups/:id/merge', HEAD, wrap(async (req, res) => res.json(await merges.merge(req.params.id, String(req.body?.from || ''), { title: req.body?.title, position: req.body?.position, schedule: req.body?.schedule }))));
  T.post('/merges/:mid/undo', HEAD, wrap(async (req, res) => res.json(await merges.undo(req.params.mid))));
  // посещаемость урока: занятия группы (идущее — первым)
  // разбор голосований урока для группы: ученики × вопросы (первый / итоговый ответ, путь, время)
  // сводка «ученик на уроке»: присутствие, голосования, «сам», практика, тест — строка на ученика
  T.get('/lessons/:track/:n/summary', wrap(async (req, res) => res.json(await summary.lessonSummary(lessonId(req), req.query.group || null))));
  // личная ссылка ученика и родителя (renew — новая, старая перестаёт работать)
  T.post('/students/:id/report-link', requireRole('head', 'owner'), wrap(async (req, res) => res.json(await summary.reportLink(req.params.id, { renew: !!req.body?.renew }))));
  T.get('/lessons/:track/:n/polls', wrap(async (req, res) => res.json(await pollstats.lessonPolls(lessonId(req), req.query.group || null))));
  T.get('/lessons/:track/:n/attendance', wrap(async (req, res) => res.json(await attendance.lessonMeetings(lessonId(req), req.query.group || null))));
  // ученики группы: добавить списком, изменить ФИО и формат обучения, убрать в архив (результаты остаются)
  T.get('/groups/:id/students', wrap(async (req, res) => res.json(await groups.get(req.params.id, { withArchived: true, withDevices: true }))));
  // настройки посещаемости: «был» — не меньше N% занятия онлайн, опоздание — позже M минут
  T.get('/settings/attendance', wrap(async (req, res) => res.json({ ...(await settings.attendance()), defaults: settings.DEFAULTS })));
  T.put('/settings/attendance', wrap(async (req, res) => res.json(await settings.setAttendance(req.body || {}))));
  T.post('/groups/:id/students', wrap(async (req, res) => {
    const g = await groups.addStudents(req.params.id, req.body || {});
    await exam.syncGroupRoster(g);
    res.json(g);
  }));
  T.patch('/students/:id', wrap(async (req, res) => {
    if (req.body?.newCode && (req.user.role === 'teacher' || req.user.role === 'support')) throw new HttpError(403, 'Новый код выдаёт менеджер'); // 21.12
    const st = await groups.updateStudent(req.params.id, req.body || {}, Date.now(), { by: req.user, needWhy: true, backReason: req.body?.backReason, backNote: req.body?.backNote }); // 27.12: вернуть — с причиной, как у менеджера
    await exam.syncGroupRoster(await groups.get(st.groupId));
    res.json(st);
  }));
  // «Нужно внимание»: заметка об ученике и «не беспокоить до»
  T.put('/students/:id/care', wrap(async (req, res) => res.json(await groups.setCare(req.params.id, req.body || {}))));
  T.patch('/groups/:id', HEAD, wrap(async (req, res) => {
    const g = await groups.update(req.params.id, req.body || {});
    if (req.body?.roster !== undefined) await exam.syncGroupRoster(g);
    res.json(g);
  }));

  // Итоговые тесты: банки блоков, сессии, попытки
  T.get('/exams', (req, res) => res.json(exam.examList()));
  T.get('/exams/:block/bank', (req, res) => res.json(exam.bankView(req.params.block)));
  T.get('/sessions', wrap(async (req, res) => { await exam.expireDue(); res.json({ sessions: await exam.listSessions(), exams: exam.examList() }); }));
  // итоговое тестирование группы — только по пройденному блоку и не больше одного открытого на группу и блок
  T.post('/sessions', wrap(async (req, res) => {
    const b = req.body || {};
    if (b.groupId) await program.assertExam(b.groupId, b.block || 'html');
    res.json(await exam.createSession(b));
  }));
  T.get('/sessions/:id', wrap(async (req, res) => {
    const s = await exam.getSession(req.params.id);
    const attempts = await exam.attemptsOfSession(s.id);
    const view = exam.sessionView(await exam.getSession(s.id));
    res.json({ session: view, attempts: attempts.map((a) => exam.attemptSummary(a, view)), serverNow: Date.now(), bank: exam.examList().find((b) => b.id === view.block)?.stats });
  }));
  T.patch('/sessions/:id', wrap(async (req, res) => res.json(await exam.updateSession(req.params.id, req.body || {}))));
  T.delete('/sessions/:id', wrap(async (req, res) => { await exam.deleteSession(req.params.id); res.json({ ok: true }); }));
  T.post('/sessions/:id/finish-all', wrap(async (req, res) => res.json({ finished: await exam.finishAll(req.params.id) })));
  T.get('/sessions/:id/stats', wrap(async (req, res) => {
    const s = await exam.getSession(req.params.id);
    const st = buildStats(s, await exam.attemptsOfSession(s.id));
    // В браузер — облегчённая версия: без дублей и полного списка навыков каждого ученика
    const slimSkill = ({ id, title, percent, lost }) => ({ id, title, percent, lost });
    st.students = st.students.map(({ skills, strongSkills, gapSkills, weakSkills, failedChecks, ...rest }) => ({
      ...rest, weakSkills: weakSkills.slice(0, 6).map(slimSkill), weakSkillsCount: weakSkills.length, gapCount: gapSkills.length,
    }));
    st.rosterRows = st.rosterRows.map((r) => ({ ...r, student: r.student ? { percent: r.student.percent, grade: r.student.grade } : null }));
    st.problemSkills = st.problemSkills.map((k) => k.id);
    res.json(st);
  }));
  T.get('/sessions/:id/report.pdf', wrap(async (req, res) => {
    const s = await exam.getSession(req.params.id);
    const stats = buildStats(s, await exam.attemptsOfSession(s.id));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="report.pdf"; filename*=UTF-8''${encodeURIComponent(`${safeFileName(s.title)}_отчёт.pdf`)}`);
    renderPdf(stats).pipe(res);
  }));
  T.get('/sessions/:id/export.csv', wrap(async (req, res) => {
    const s = await exam.getSession(req.params.id);
    const attempts = await exam.attemptsOfSession(s.id);
    sendCsv(res, `${safeFileName(s.title)}_данные`, renderCsv(buildStats(s, attempts), attempts));
  }));
  T.get('/exam-attempts/:id', wrap(async (req, res) => res.json(await exam.attemptDetail(req.params.id))));
  T.post('/exam-attempts/:id/:action', wrap(async (req, res) => res.json(await exam.teacherAction(req.params.id, req.params.action, req.body || {}))));

  // База: резервные копии и перенос итоговых тестов из ml-program — только руководителю и владельцу (24.11): в копии ученики и результаты всех групп
  // Копия платформы: все таблицы схемы. Что в неё не кладётся и почему: BACKUP_SKIP в server/services/admin.js
  T.get('/admin/status', HEAD, wrap(async (req, res) => res.json(await admin.status())));
  T.get('/admin/backup/:which', HEAD, wrap(async (req, res) => {
    const which = req.params.which === 'source' ? 'source' : 'target';
    const { tables, ...head } = await admin.backup(which); // сначала всё прочитать: при ошибке базы будет отказ, а не оборванный файл
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="backup-${which}-${head.createdAt.slice(0, 19).replace(/[:T]/g, '-')}.json"`);
    // файл отдаётся по таблице за раз, а не одной строкой: у Vercel предел 4,5 МБ на ответ, отправленный целиком,
    // на ответ частями он не действует. Получается тот же JSON: { createdAt, which, tables: { таблица: [строки] } }
    res.write(JSON.stringify(head).slice(0, -1) + ',"tables":{');
    Object.entries(tables).forEach(([t, rows], i) => res.write(`${i ? ',' : ''}${JSON.stringify(t)}:${JSON.stringify(rows)}`));
    res.end('}}');
  }));
  T.post('/admin/sync', HEAD, wrap(async (req, res) => res.json(await admin.syncFromSource())));
  api.use('/teacher', T);

  // точное время сервера (без кеша): таймеры голосования на всех устройствах идут по часам сервера, а не по часам телефона
  api.get('/time', (req, res) => res.json({ now: Date.now() }));
  // ошибка JavaScript в браузере (web/app/oops.js) — строкой в журнал сайта, без базы (26.12). Только обрезанные строки: это чужой ввод
  api.post('/oops', rateLimit(60), (req, res) => {
    const b = req.body || {}, cut = (v, n) => String(v ?? '').replace(/[\r\n]+/g, ' ').slice(0, n);
    console.warn('client error', JSON.stringify({ m: cut(b.m, 300), s: cut(b.s, 200), l: Number(b.l) || 0, c: Number(b.c) || 0, p: cut(b.p, 200), ua: cut(req.headers['user-agent'], 160) }));
    res.status(204).end();
  });

  api.get('/health', wrap(async (req, res) => {
    // песочница для кода учеников (практика JS / TS): работает ли запуск на этом сервере
    const probe = await runSandboxAsync({ key: 'health', lang: 'ts', code: 'const n: number = 2 + 2;', checks: [{ id: 'ok', expr: 'n === 4' }] });
    const info = { node: process.version, sandbox: probe.r?.ok === true ? 'ok' : probe.error || 'нет', slides: slidesProbe(), lessons: lesson.lessons().length, exams: exam.examList().map((b) => b.id) };
    let db;
    try { db = await getDb(); } catch (e) { return res.status(503).json({ ok: false, error: e.message, ...info }); }
    // где сервер и база и сколько стоит один запрос к базе (15.11: «лагает») — без адресов и паролей
    let dbMs = null;
    try { const t = []; for (let k = 0; k < 3; k++) { const a = performance.now(); await db.get('SELECT 1 AS x'); t.push(performance.now() - a); } dbMs = Math.round(Math.min(...t)); } catch { dbMs = null; }
    // связь с CRM (21.12): есть ли ключ и до какого события дочитан каждый канал; ?crm=1 — сначала забрать новое (не чаще раза в минуту). Без кодов и имён
    const crmSync = req.query.crm === '1' ? await crmEvents.sync().catch((e) => ({ error: e.message })) : null;
    const crmInfo = { on: !!crmEvents.token(), students: await crmEvents.cursor('students').catch(() => 'повреждена'), payments: await crmEvents.cursor('payments').catch(() => 'повреждена'),
      ...(crmSync ? { sync: crmSync.channels ? crmSync.channels.map((c) => ({ channel: c.channel, events: c.events, error: c.error })) : crmSync, studentFields: await crmEvents.studentFields().catch(() => null) } : {}) }; // studentFields — какие поля CRM присылает об ученике, без значений (26.12)
    const groupGaps = await import('./services/group-setup.js').then((m) => m.gaps()).catch(() => null); // 25.12: числа без названий
    // 26.12: занятия ближайших суток, готовы ли они начаться; почему — без названий групп, их видно в «Делах»
    const ready = await import('./services/ready.js').then((m) => m.check()).then((x) => ({ next24h: x.lessons, problems: x.problems.length })).catch(() => null);
    const roster = req.query.crm === '1' ? await import('./services/group-setup.js').then((m) => m.studentsCheck()).catch((e) => ({ error: e.message })) : undefined;
    res.json({ ok: true, groups: groupGaps, ready, roster, db: db.kind, geo: !!req.headers['x-vercel-ip-country'], fnRegion: process.env.VERCEL_REGION || null, dbRegion: dbRegion(), dbMs, crm: crmInfo, ...info }); // geo — Vercel сообщает страну запроса (распознавание VPN)
  }));

  api.use((req, res) => res.status(404).json({ error: 'Не найдено' }));
  api.use(errorHandler);
  return api;
}
