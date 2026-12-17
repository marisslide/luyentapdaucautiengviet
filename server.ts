import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import express from 'express';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { INITIAL_QUESTIONS } from './src/data/questions.js';
import type {
  ClassRecord,
  GradeLevel,
  LearningSessionRecord,
  PracticeLevel,
  PunctuationId,
  Question,
  SkillStatisticRecord,
  StudentAnswerRecord,
  StudentRecord,
  TeacherRecord,
} from './src/types/app.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_VERCEL = Boolean(process.env.VERCEL);

const DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'luyentapdaucautiengviet-data')
  : path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

interface StoredStudent extends StudentRecord {
  pinHash?: string;
}

interface StoredTeacher extends TeacherRecord {
  passcodeHash: string;
}

interface DataStore {
  adminCredentialHash?: string;
  classes: ClassRecord[];
  students: StoredStudent[];
  teachers: StoredTeacher[];
  questions: Question[];
  sessions: LearningSessionRecord[];
  skillStats: SkillStatisticRecord[];
}

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : IS_VERCEL
      ? crypto
          .createHash('sha256')
          .update(`luyentapdaucautiengviet-${process.env.VERCEL_PROJECT_ID || 'vercel-default-secret'}`)
          .digest('hex')
      : crypto.randomBytes(32).toString('hex');

function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifySecret(secret: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(secret, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

interface TokenPayload {
  sub: string;
  role: 'student' | 'teacher' | 'admin';
  displayName: string;
  classId?: string;
  grade?: GradeLevel;
  assignedClassIds?: string[];
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const full: TokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const body = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string | undefined): TokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function createInitialStore(): DataStore {
  const now = new Date().toISOString();
  return {
    classes: [
      {
        id: 'class-2a',
        classCode: '2A',
        name: 'Lớp 2A',
        grade: 2,
        teacherName: 'Cô Lan Anh',
        accessCode: 'KNT2',
        status: 'active',
        createdAt: now,
      },
      {
        id: 'class-3a',
        classCode: '3A',
        name: 'Lớp 3A',
        grade: 3,
        teacherName: 'Thầy Minh Tuấn',
        accessCode: 'KNT3',
        status: 'active',
        createdAt: now,
      },
    ],
    students: [],
    teachers: [],
    questions: INITIAL_QUESTIONS,
    sessions: [],
    skillStats: [],
  };
}

let memoryStore: DataStore | null = null;

function loadStore(): DataStore {
  if (memoryStore && IS_VERCEL && !fs.existsSync(STORE_PATH)) {
    return memoryStore;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial = memoryStore ?? createInitialStore();
      memoryStore = initial;
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DataStore>;
    const fallback = createInitialStore();
    const hydrated: DataStore = {
      adminCredentialHash: parsed.adminCredentialHash,
      classes: Array.isArray(parsed.classes) && parsed.classes.length > 0 ? parsed.classes : fallback.classes,
      students: Array.isArray(parsed.students) ? parsed.students : [],
      teachers: Array.isArray(parsed.teachers) ? parsed.teachers : [],
      questions: Array.isArray(parsed.questions) && parsed.questions.length > 0 ? parsed.questions : fallback.questions,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      skillStats: Array.isArray(parsed.skillStats) ? parsed.skillStats : [],
    };
    memoryStore = hydrated;
    return hydrated;
  } catch {
    if (!memoryStore) {
      memoryStore = createInitialStore();
    }
    return memoryStore;
  }
}

function saveStore(store: DataStore): void {
  memoryStore = store;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch {
    // Fallback to in-memory store if filesystem is read-only
  }
}

function stripStudentSecret(s: StoredStudent): StudentRecord {
  const { pinHash: _pin, ...safe } = s;
  return safe;
}

function stripTeacherSecret(t: StoredTeacher): TeacherRecord {
  const { passcodeHash: _ph, ...safe } = t;
  return safe;
}

function computeEarnedBadges(sessions: LearningSessionRecord[]): string[] {
  const badges: string[] = [];
  const l1Best = Math.max(0, ...sessions.filter((s) => s.level === 1).map((s) => s.accuracy));
  const l2Best = Math.max(0, ...sessions.filter((s) => s.level === 2).map((s) => s.accuracy));
  const l3Best = Math.max(0, ...sessions.filter((s) => s.level === 3).map((s) => s.accuracy));
  const totalPoints = sessions.reduce((acc, s) => acc + s.totalScore, 0);

  if (l1Best >= 70) badges.push('sharp_eyes');
  if (l2Best >= 70) badges.push('explorer');
  if (sessions.length >= 3 && totalPoints >= 200) badges.push('warrior');
  if (l3Best >= 80) badges.push('superhero');
  if (l1Best >= 85 && l2Best >= 85 && l3Best >= 85) badges.push('master');
  return badges;
}

function hasUnlockedAdvanced(sessions: LearningSessionRecord[]): boolean {
  if (sessions.length < 2) return false;
  const sorted = [...sessions].sort((a, b) => a.endedAt.localeCompare(b.endedAt));
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].accuracy >= 80 && sorted[i - 1].accuracy >= 80) {
      return true;
    }
  }
  return false;
}

function getMasteryLevel(accuracy: number, total: number): SkillStatisticRecord['masteryLevel'] {
  if (total === 0) return 'chưa luyện';
  if (accuracy >= 85) return 'thành thạo';
  if (accuracy >= 65) return 'khá';
  return 'cần cố gắng';
}

function csvSafeCell(value: string | number): string {
  const str = String(value ?? '');
  const sanitized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${sanitized.replace(/"/g, '""')}"`;
}

function getBearer(req: express.Request): TokenPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return verifyToken(authHeader.slice(7).trim());
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Restore original /api/... path if Vercel rewrites /api/(.*) -> /api/index?__path=$1
  app.use((req, _res, next) => {
    const rawPath = req.query.__path;
    if (typeof rawPath === 'string') {
      const urlObj = new URL(req.originalUrl || req.url, 'http://localhost');
      urlObj.searchParams.delete('__path');
      const qs = urlObj.searchParams.toString();
      const normalized = rawPath.replace(/^\/+/, '');
      req.url = `/api/${normalized}${qs ? `?${qs}` : ''}`;
    }
    next();
  });

  // Public: list active classes (names & codes only, never accessCode!)
  app.get('/api/public/classes', (_req, res) => {
    const store = loadStore();
    const activeClasses = store.classes
      .filter((c) => c.status === 'active')
      .map((c) => ({
        id: c.id,
        classCode: c.classCode,
        name: c.name,
        grade: c.grade,
        teacherName: c.teacherName,
      }));
    res.json({ classes: activeClasses });
  });

  // Public: fetch curriculum questions (safe: no student PII)
  app.get('/api/questions', (req, res) => {
    const store = loadStore();
    const gradeParam = req.query.grade ? Number(req.query.grade) : null;
    const levelParam = req.query.level ? Number(req.query.level) : null;
    let items = store.questions;
    if (gradeParam === 2 || gradeParam === 3) {
      items = items.filter((q) => q.grade === gradeParam);
    }
    if (levelParam === 1 || levelParam === 2 || levelParam === 3) {
      items = items.filter((q) => q.level === levelParam);
    }
    res.json({ questions: items });
  });

  // =========================================================================
  // STUDENT AUTH & PROGRESS ROUTES
  // =========================================================================
  app.post('/api/student/login', (req, res) => {
    const { studentCode, displayName, classId, accessCode } = req.body ?? {};
    if (typeof studentCode !== 'string' || typeof classId !== 'string' || typeof accessCode !== 'string') {
      return res.status(400).json({ error: 'Vui lòng nhập đầy đủ mã học sinh, lớp và mã truy cập.' });
    }

    const cleanCode = studentCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const cleanAccess = accessCode.trim();
    if (!cleanCode || cleanCode.length < 2 || cleanCode.length > 24) {
      return res.status(400).json({ error: 'Mã học sinh gồm 2 đến 24 ký tự chữ hoặc số (ví dụ: HS201).' });
    }
    if (!cleanAccess || cleanAccess.length > 32) {
      return res.status(400).json({ error: 'Mã truy cập hoặc mã lớp không hợp lệ.' });
    }

    const store = loadStore();
    const cls = store.classes.find((c) => c.id === classId && c.status === 'active');
    if (!cls) {
      return res.status(404).json({ error: 'Không tìm thấy lớp học đang hoạt động.' });
    }

    let student = store.students.find(
      (s) => s.studentCode.toUpperCase() === cleanCode && s.classId === cls.id
    );

    if (student) {
      if (student.status === 'locked') {
        return res.status(403).json({ error: 'Tài khoản học sinh này đang tạm khóa. Em hãy nhờ thầy cô mở lại nhé.' });
      }
      const pinMatches = student.pinHash ? verifySecret(cleanAccess, student.pinHash) : false;
      const classCodeMatches = cleanAccess.toUpperCase() === cls.accessCode.toUpperCase();
      if (student.pinHash ? !pinMatches : !classCodeMatches) {
        return res.status(401).json({ error: 'Mã truy cập hoặc mã PIN chưa đúng. Em kiểm tra lại nhé!' });
      }
      if (typeof displayName === 'string' && displayName.trim().length > 0 && student.displayName === student.studentCode) {
        student.displayName = displayName.trim().slice(0, 40);
        saveStore(store);
      }
    } else {
      if (cleanAccess.toUpperCase() !== cls.accessCode.toUpperCase()) {
        return res.status(401).json({ error: 'Mã lớp chưa chính xác. Em hãy hỏi lại thầy cô mã lớp nhé!' });
      }
      const safeName =
        typeof displayName === 'string' && displayName.trim().length > 0
          ? displayName.trim().slice(0, 40)
          : cleanCode;
      student = {
        id: `stu-${crypto.randomUUID()}`,
        studentCode: cleanCode,
        displayName: safeName,
        classId: cls.id,
        className: cls.name,
        grade: cls.grade,
        status: 'active',
        hasPin: false,
        createdAt: new Date().toISOString(),
      };
      store.students.push(student);
      saveStore(store);
    }

    const token = signToken({
      sub: student.id,
      role: 'student',
      displayName: student.displayName,
      classId: student.classId,
      grade: student.grade,
    });

    const sessions = store.sessions.filter((s) => s.studentId === student!.id);
    const skills = store.skillStats.filter((sk) => sk.studentId === student!.id);
    const totalPoints = sessions.reduce((sum, s) => sum + s.totalScore, 0);
    const averageAccuracy =
      sessions.length > 0
        ? Math.round(sessions.reduce((sum, s) => sum + s.accuracy, 0) / sessions.length)
        : 0;

    res.json({
      token,
      summary: {
        student: stripStudentSecret(student),
        sessions,
        skills,
        earnedBadgeIds: computeEarnedBadges(sessions),
        unlockedAdvanced: hasUnlockedAdvanced(sessions),
        totalPoints,
        totalSessions: sessions.length,
        averageAccuracy,
      },
    });
  });

  app.get('/api/student/me', (req, res) => {
    const auth = getBearer(req);
    if (!auth || auth.role !== 'student') {
      return res.status(401).json({ error: 'Phiên đăng nhập học sinh không hợp lệ.' });
    }
    const store = loadStore();
    const student = store.students.find((s) => s.id === auth.sub);
    if (!student || student.status === 'locked') {
      return res.status(403).json({ error: 'Tài khoản học sinh không tồn tại hoặc đang khóa.' });
    }
    const sessions = store.sessions.filter((s) => s.studentId === student.id);
    const skills = store.skillStats.filter((sk) => sk.studentId === student.id);
    const totalPoints = sessions.reduce((sum, s) => sum + s.totalScore, 0);
    const averageAccuracy =
      sessions.length > 0
        ? Math.round(sessions.reduce((sum, s) => sum + s.accuracy, 0) / sessions.length)
        : 0;

    res.json({
      student: stripStudentSecret(student),
      sessions,
      skills,
      earnedBadgeIds: computeEarnedBadges(sessions),
      unlockedAdvanced: hasUnlockedAdvanced(sessions),
      totalPoints,
      totalSessions: sessions.length,
      averageAccuracy,
    });
  });

  app.post('/api/student/sessions', (req, res) => {
    const auth = getBearer(req);
    if (!auth || auth.role !== 'student') {
      return res.status(401).json({ error: 'Vui lòng đăng nhập để lưu kết quả học tập.' });
    }
    const store = loadStore();
    const student = store.students.find((s) => s.id === auth.sub);
    if (!student || student.status === 'locked') {
      return res.status(403).json({ error: 'Tài khoản không khả dụng.' });
    }

    const body = req.body ?? {};
    const sessionId = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `ses-${crypto.randomUUID()}`;

    // Idempotency check: prevent duplicate submission on repeated clicks
    const existingSession = store.sessions.find((s) => s.id === sessionId);
    if (existingSession) {
      const sessions = store.sessions.filter((s) => s.studentId === student.id);
      const skills = store.skillStats.filter((sk) => sk.studentId === student.id);
      return res.json({
        session: existingSession,
        summary: {
          student: stripStudentSecret(student),
          sessions,
          skills,
          earnedBadgeIds: computeEarnedBadges(sessions),
          unlockedAdvanced: hasUnlockedAdvanced(sessions),
          totalPoints: sessions.reduce((sum, s) => sum + s.totalScore, 0),
          totalSessions: sessions.length,
          averageAccuracy:
            sessions.length > 0
              ? Math.round(sessions.reduce((sum, s) => sum + s.accuracy, 0) / sessions.length)
              : 0,
        },
      });
    }

    const answersRaw = Array.isArray(body.answers) ? (body.answers as StudentAnswerRecord[]) : [];
    if (answersRaw.length === 0) {
      return res.status(400).json({ error: 'Lượt làm bài chưa hoàn thành, không thể ghi nhận.' });
    }

    const level = body.level === 1 || body.level === 2 || body.level === 3 ? (body.level as PracticeLevel) : 1;
    const grade = body.grade === 2 || body.grade === 3 ? (body.grade as GradeLevel) : student.grade;
    const mode =
      body.mode === 'skill_focus' || body.mode === 'advanced' ? body.mode : 'standard';

    const sanitizedAnswers: StudentAnswerRecord[] = answersRaw.slice(0, 50).map((a) => ({
      sessionId,
      questionId: String(a.questionId ?? '').slice(0, 64),
      punctuationSkill: a.punctuationSkill,
      selectedAnswer: String(a.selectedAnswer ?? '').slice(0, 500),
      isCorrect: Boolean(a.isCorrect),
      attempts: Math.max(1, Math.min(10, Number(a.attempts) || 1)),
      usedHint: Boolean(a.usedHint),
      pointsEarned: a.isCorrect ? (a.usedHint || (Number(a.attempts) || 1) > 1 ? 5 : 10) : 0,
      durationSec: Math.max(0, Math.min(3600, Number(a.durationSec) || 0)),
      answeredAt: typeof a.answeredAt === 'string' ? a.answeredAt : new Date().toISOString(),
    }));

    const totalQuestions = sanitizedAnswers.length;
    const correctCount = sanitizedAnswers.filter((a) => a.isCorrect).length;
    const totalScore = sanitizedAnswers.reduce((sum, a) => sum + a.pointsEarned, 0);
    const accuracy = Math.round((correctCount / totalQuestions) * 100);
    const durationSec = Math.max(1, Math.min(7200, Number(body.durationSec) || 1));
    const earnedStars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : accuracy >= 40 ? 1 : 0;

    const skillErrors = new Map<PunctuationId, number>();
    for (const ans of sanitizedAnswers) {
      if (!ans.isCorrect && ans.punctuationSkill) {
        skillErrors.set(ans.punctuationSkill, (skillErrors.get(ans.punctuationSkill) ?? 0) + 1);
      }
    }
    const weakSkills = Array.from(skillErrors.keys());

    const now = new Date().toISOString();
    const newSession: LearningSessionRecord = {
      id: sessionId,
      studentId: student.id,
      studentCode: student.studentCode,
      displayName: student.displayName,
      classId: student.classId,
      className: student.className,
      grade,
      level,
      mode,
      focusSkill: body.focusSkill,
      startedAt: typeof body.startedAt === 'string' ? body.startedAt : now,
      endedAt: now,
      totalQuestions,
      correctCount,
      totalScore,
      accuracy,
      durationSec,
      earnedStars,
      weakSkills,
      answers: sanitizedAnswers,
    };

    store.sessions.push(newSession);

    // Update SkillStatistics atomically
    for (const ans of sanitizedAnswers) {
      if (!ans.punctuationSkill) continue;
      let stat = store.skillStats.find(
        (sk) => sk.studentId === student.id && sk.punctuation === ans.punctuationSkill
      );
      if (!stat) {
        stat = {
          studentId: student.id,
          punctuation: ans.punctuationSkill,
          totalAttempts: 0,
          correctCount: 0,
          wrongCount: 0,
          accuracy: 0,
          masteryLevel: 'chưa luyện',
          updatedAt: now,
        };
        store.skillStats.push(stat);
      }
      stat.totalAttempts += 1;
      if (ans.isCorrect) {
        stat.correctCount += 1;
      } else {
        stat.wrongCount += 1;
      }
      stat.accuracy = Math.round((stat.correctCount / stat.totalAttempts) * 100);
      stat.masteryLevel = getMasteryLevel(stat.accuracy, stat.totalAttempts);
      stat.updatedAt = now;
    }

    saveStore(store);

    const sessions = store.sessions.filter((s) => s.studentId === student.id);
    const skills = store.skillStats.filter((sk) => sk.studentId === student.id);
    res.json({
      session: newSession,
      summary: {
        student: stripStudentSecret(student),
        sessions,
        skills,
        earnedBadgeIds: computeEarnedBadges(sessions),
        unlockedAdvanced: hasUnlockedAdvanced(sessions),
        totalPoints: sessions.reduce((sum, s) => sum + s.totalScore, 0),
        totalSessions: sessions.length,
        averageAccuracy:
          sessions.length > 0
            ? Math.round(sessions.reduce((sum, s) => sum + s.accuracy, 0) / sessions.length)
            : 0,
      },
    });
  });

  // =========================================================================
  // TEACHER & ADMIN AUTH ROUTES
  // =========================================================================
  app.get('/api/teacher/auth-status', (_req, res) => {
    const envPass = process.env.TEACHER_ADMIN_PASSCODE?.trim();
    if (envPass) {
      return res.json({ configured: true, mode: 'env' });
    }
    const store = loadStore();
    if (store.adminCredentialHash) {
      return res.json({ configured: true, mode: 'claimed' });
    }
    return res.json({ configured: false, mode: 'unclaimed' });
  });

  app.post('/api/teacher/claim', (req, res) => {
    const envPass = process.env.TEACHER_ADMIN_PASSCODE?.trim();
    if (envPass) {
      return res.status(409).json({ error: 'Mật mã quản trị đã được cấu hình trong biến môi trường.' });
    }
    const store = loadStore();
    if (store.adminCredentialHash) {
      return res.status(409).json({ error: 'Tài khoản quản trị đã được thiết lập trước đó.' });
    }
    const { passcode, displayName } = req.body ?? {};
    if (typeof passcode !== 'string' || passcode.trim().length < 6 || passcode.trim().length > 64) {
      return res.status(400).json({ error: 'Mật mã giáo viên phải có từ 6 đến 64 ký tự.' });
    }
    store.adminCredentialHash = hashSecret(passcode.trim());
    saveStore(store);

    const safeName =
      typeof displayName === 'string' && displayName.trim() ? displayName.trim().slice(0, 40) : 'Quản trị viên';
    const token = signToken({
      sub: 'admin-root',
      role: 'admin',
      displayName: safeName,
      assignedClassIds: store.classes.map((c) => c.id),
    });

    res.json({
      token,
      teacher: {
        id: 'admin-root',
        username: 'admin',
        displayName: safeName,
        role: 'admin',
        assignedClassIds: store.classes.map((c) => c.id),
      },
    });
  });

  app.post('/api/teacher/login', (req, res) => {
    const { username, passcode } = req.body ?? {};
    if (typeof passcode !== 'string' || !passcode.trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập mật mã đăng nhập.' });
    }
    const cleanPass = passcode.trim();
    const cleanUser = typeof username === 'string' ? username.trim().toLowerCase() : 'admin';

    const store = loadStore();
    const envPass = process.env.TEACHER_ADMIN_PASSCODE?.trim();

    // Check root admin (either env passcode or claimed passcode)
    if (!cleanUser || cleanUser === 'admin') {
      let validAdmin = false;
      if (envPass) {
        const a = Buffer.from(cleanPass);
        const b = Buffer.from(envPass);
        validAdmin = a.length === b.length && crypto.timingSafeEqual(a, b);
      } else if (store.adminCredentialHash) {
        validAdmin = verifySecret(cleanPass, store.adminCredentialHash);
      } else {
        return res.status(400).json({ error: 'Chưa thiết lập mật mã quản trị lần đầu.' });
      }

      if (!validAdmin) {
        return res.status(401).json({ error: 'Mật mã giáo viên/quản trị chưa chính xác.' });
      }

      const token = signToken({
        sub: 'admin-root',
        role: 'admin',
        displayName: 'Quản trị viên / Tổ trưởng chuyên môn',
        assignedClassIds: store.classes.map((c) => c.id),
      });

      return res.json({
        token,
        teacher: {
          id: 'admin-root',
          username: 'admin',
          displayName: 'Quản trị viên / Tổ trưởng chuyên môn',
          role: 'admin',
          assignedClassIds: store.classes.map((c) => c.id),
        },
      });
    }

    // Check sub-teacher accounts
    const teacher = store.teachers.find((t) => t.username.toLowerCase() === cleanUser);
    if (!teacher || !verifySecret(cleanPass, teacher.passcodeHash)) {
      return res.status(401).json({ error: 'Tên đăng nhập hoặc mật mã giáo viên chưa đúng.' });
    }

    const token = signToken({
      sub: teacher.id,
      role: teacher.role,
      displayName: teacher.displayName,
      assignedClassIds: teacher.assignedClassIds,
    });

    res.json({
      token,
      teacher: stripTeacherSecret(teacher),
    });
  });

  // =========================================================================
  // PROTECTED TEACHER & ADMIN ROUTES
  // =========================================================================
  function requireTeacher(req: express.Request, res: express.Response): TokenPayload | null {
    const auth = getBearer(req);
    if (!auth || (auth.role !== 'admin' && auth.role !== 'teacher')) {
      res.status(401).json({ error: 'Bạn cần đăng nhập tài khoản Giáo viên để truy cập.' });
      return null;
    }
    return auth;
  }

  function getAllowedClassIds(auth: TokenPayload, store: DataStore): Set<string> {
    if (auth.role === 'admin') {
      return new Set(store.classes.map((c) => c.id));
    }
    const teacher = store.teachers.find((t) => t.id === auth.sub);
    return new Set(teacher ? teacher.assignedClassIds : auth.assignedClassIds ?? []);
  }

  app.get('/api/teacher/dashboard', (req, res) => {
    const auth = requireTeacher(req, res);
    if (!auth) return;

    const store = loadStore();
    const allowedClasses = getAllowedClassIds(auth, store);

    const classes = store.classes.filter((c) => allowedClasses.has(c.id));
    const students = store.students
      .filter((s) => allowedClasses.has(s.classId))
      .map(stripStudentSecret);
    const sessions = store.sessions.filter((s) => allowedClasses.has(s.classId));
    const allowedStudentIds = new Set(students.map((s) => s.id));
    const skillStats = store.skillStats.filter((sk) => allowedStudentIds.has(sk.studentId));
    const teachers = auth.role === 'admin' ? store.teachers.map(stripTeacherSecret) : [];

    res.json({
      classes,
      students,
      sessions,
      skillStats,
      teachers,
      questions: store.questions,
    });
  });

  // Class CRUD
  app.post('/api/teacher/classes', (req, res) => {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    if (auth.role !== 'admin') {
      return res.status(403).json({ error: 'Chỉ quản trị viên mới có quyền tạo lớp mới.' });
    }
    const { classCode, name, grade, teacherName, accessCode } = req.body ?? {};
    if (typeof name !== 'string' || typeof classCode !== 'string' || (grade !== 2 && grade !== 3)) {
      return res.status(400).json({ error: 'Thông tin lớp học không hợp lệ.' });
    }
    const store = loadStore();
    const newClass: ClassRecord = {
      id: `class-${crypto.randomUUID().slice(0, 8)}`,
      classCode: classCode.trim().toUpperCase().slice(0, 12),
      name: name.trim().slice(0, 40),
      grade,
      teacherName: typeof teacherName === 'string' && teacherName.trim() ? teacherName.trim().slice(0, 40) : 'Giáo viên',
      accessCode:
        typeof accessCode === 'string' && accessCode.trim()
          ? accessCode.trim().toUpperCase().slice(0, 16)
          : `LOP${classCode.trim().toUpperCase().slice(0, 8)}`,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    store.classes.push(newClass);
    saveStore(store);
    res.json({ classItem: newClass });
  });

  // Student management
  app.post('/api/teacher/students', (req, res) => {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const { studentCode, displayName, classId, pin } = req.body ?? {};
    if (typeof studentCode !== 'string' || typeof classId !== 'string') {
      return res.status(400).json({ error: 'Thiếu mã học sinh hoặc lớp học.' });
    }
    const store = loadStore();
    const allowed = getAllowedClassIds(auth, store);
    if (!allowed.has(classId)) {
      return res.status(403).json({ error: 'Bạn không có quyền thêm học sinh vào lớp này.' });
    }
    const cls = store.classes.find((c) => c.id === classId);
    if (!cls) {
      return res.status(404).json({ error: 'Không tìm thấy lớp học.' });
    }
    const cleanCode = studentCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode || cleanCode.length < 2) {
      return res.status(400).json({ error: 'Mã học sinh phải gồm ít nhất 2 ký tự chữ/số.' });
    }
    if (store.students.some((s) => s.studentCode.toUpperCase() === cleanCode && s.classId === cls.id)) {
      return res.status(409).json({ error: 'Mã học sinh này đã tồn tại trong lớp.' });
    }
    const cleanPin = typeof pin === 'string' ? pin.trim() : '';
    const newStudent: StoredStudent = {
      id: `stu-${crypto.randomUUID()}`,
      studentCode: cleanCode,
      displayName: typeof displayName === 'string' && displayName.trim() ? displayName.trim().slice(0, 40) : cleanCode,
      classId: cls.id,
      className: cls.name,
      grade: cls.grade,
      status: 'active',
      hasPin: cleanPin.length > 0,
      pinHash: cleanPin.length > 0 ? hashSecret(cleanPin) : undefined,
      createdAt: new Date().toISOString(),
    };
    store.students.push(newStudent);
    saveStore(store);
    res.json({ student: stripStudentSecret(newStudent) });
  });

  app.patch('/api/teacher/students/:id', (req, res) => {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const store = loadStore();
    const student = store.students.find((s) => s.id === req.params.id);
    if (!student) {
      return res.status(404).json({ error: 'Không tìm thấy học sinh.' });
    }
    const allowed = getAllowedClassIds(auth, store);
    if (!allowed.has(student.classId)) {
      return res.status(403).json({ error: 'Bạn không có quyền chỉnh sửa học sinh ngoài lớp phụ trách.' });
    }
    const { studentCode, displayName, classId, status, pin } = req.body ?? {};
    if (typeof studentCode === 'string' && studentCode.trim().length >= 2) {
      student.studentCode = studentCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    }
    if (typeof displayName === 'string' && displayName.trim().length > 0) {
      student.displayName = displayName.trim().slice(0, 40);
    }
    if (typeof classId === 'string' && allowed.has(classId)) {
      const targetClass = store.classes.find((c) => c.id === classId);
      if (targetClass) {
        student.classId = targetClass.id;
        student.className = targetClass.name;
        student.grade = targetClass.grade;
      }
    }
    if (status === 'active' || status === 'locked') {
      student.status = status;
    }
    if (typeof pin === 'string' && pin.trim().length > 0) {
      student.pinHash = hashSecret(pin.trim());
      student.hasPin = true;
    }
    saveStore(store);
    res.json({ student: stripStudentSecret(student) });
  });

  // Teacher sub-account creation (Admin only)
  app.post('/api/teacher/accounts', (req, res) => {
    const auth = requireTeacher(req, res);
    if (!auth || auth.role !== 'admin') {
      return res.status(403).json({ error: 'Chỉ quản trị viên mới có quyền tạo tài khoản giáo viên.' });
    }
    const { username, displayName, passcode, assignedClassIds } = req.body ?? {};
    if (
      typeof username !== 'string' ||
      typeof passcode !== 'string' ||
      username.trim().length < 3 ||
      passcode.trim().length < 6
    ) {
      return res.status(400).json({ error: 'Tên đăng nhập tối thiểu 3 ký tự và mật mã tối thiểu 6 ký tự.' });
    }
    const store = loadStore();
    const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
    if (cleanUser === 'admin' || store.teachers.some((t) => t.username.toLowerCase() === cleanUser)) {
      return res.status(409).json({ error: 'Tên đăng nhập này đã tồn tại.' });
    }
    const validClassIds = Array.isArray(assignedClassIds)
      ? assignedClassIds.filter((id) => store.classes.some((c) => c.id === id))
      : [];
    const newTeacher: StoredTeacher = {
      id: `tch-${crypto.randomUUID().slice(0, 8)}`,
      username: cleanUser,
      displayName: typeof displayName === 'string' && displayName.trim() ? displayName.trim().slice(0, 40) : cleanUser,
      role: 'teacher',
      assignedClassIds: validClassIds,
      passcodeHash: hashSecret(passcode.trim()),
      createdAt: new Date().toISOString(),
    };
    store.teachers.push(newTeacher);
    saveStore(store);
    res.json({ teacher: stripTeacherSecret(newTeacher) });
  });

  // Question Bank CRUD (Admin or Teacher)
  app.post('/api/teacher/questions', (req, res) => {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const q = req.body as Partial<Question>;
    if (
      (q.grade !== 2 && q.grade !== 3) ||
      (q.level !== 1 && q.level !== 2 && q.level !== 3) ||
      typeof q.prompt !== 'string' ||
      typeof q.content !== 'string' ||
      typeof q.correctAnswer !== 'string'
    ) {
      return res.status(400).json({ error: 'Thông tin câu hỏi chưa đầy đủ hoặc sai định dạng.' });
    }
    const store = loadStore();
    const created: Question = {
      id: `custom-${crypto.randomUUID().slice(0, 8)}`,
      grade: q.grade,
      level: q.level,
      exerciseType: q.exerciseType ?? 'fill_blank',
      punctuationSkill: q.punctuationSkill ?? 'period',
      difficulty: q.difficulty ?? 'medium',
      prompt: q.prompt.trim().slice(0, 240),
      content: q.content.trim().slice(0, 800),
      highlightSymbol: q.highlightSymbol,
      options: Array.isArray(q.options) && q.options.length >= 2 ? q.options.slice(0, 6) : ['.', '?', '!', ','],
      correctAnswer: q.correctAnswer.trim(),
      hint: typeof q.hint === 'string' && q.hint.trim() ? q.hint.trim().slice(0, 300) : 'Em đọc kỹ ý nghĩa cả câu nhé!',
      explanation:
        typeof q.explanation === 'string' && q.explanation.trim()
          ? q.explanation.trim().slice(0, 500)
          : 'Đáp án đúng phù hợp với quy tắc dấu câu.',
    };
    store.questions.push(created);
    saveStore(store);
    res.json({ question: created });
  });

  app.delete('/api/teacher/questions/:id', (req, res) => {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const store = loadStore();
    const idx = store.questions.findIndex((q) => q.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
    }
    store.questions.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  // CSV Export (real filtered records, UTF-8 BOM for Excel)
  app.get('/api/teacher/export-csv', (req, res) => {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const store = loadStore();
    const allowed = getAllowedClassIds(auth, store);

    const { classId, grade, studentId, level, fromDate, toDate } = req.query;
    let rows = store.sessions.filter((s) => allowed.has(s.classId));

    if (typeof classId === 'string' && classId !== 'all') {
      rows = rows.filter((s) => s.classId === classId);
    }
    if (grade === '2' || grade === '3') {
      rows = rows.filter((s) => s.grade === Number(grade));
    }
    if (typeof studentId === 'string' && studentId !== 'all') {
      rows = rows.filter((s) => s.studentId === studentId);
    }
    if (level === '1' || level === '2' || level === '3') {
      rows = rows.filter((s) => s.level === Number(level));
    }
    if (typeof fromDate === 'string' && fromDate) {
      rows = rows.filter((s) => s.endedAt.slice(0, 10) >= fromDate);
    }
    if (typeof toDate === 'string' && toDate) {
      rows = rows.filter((s) => s.endedAt.slice(0, 10) <= toDate);
    }

    const header = [
      'Mã lượt',
      'Mã học sinh',
      'Họ tên / Gợi nhớ',
      'Lớp',
      'Khối',
      'Cấp độ',
      'Số câu đúng',
      'Tổng số câu',
      'Điểm số',
      'Tỷ lệ chính xác (%)',
      'Thời gian làm (giây)',
      'Ngày hoàn thành',
    ]
      .map(csvSafeCell)
      .join(',');

    const lines = rows.map((r) =>
      [
        r.id,
        r.studentCode,
        r.displayName,
        r.className,
        `Lớp ${r.grade}`,
        `Cấp độ ${r.level}`,
        r.correctCount,
        r.totalQuestions,
        r.totalScore,
        r.accuracy,
        r.durationSec,
        r.endedAt,
      ]
        .map(csvSafeCell)
        .join(',')
    );

    const csvContent = '\uFEFF' + [header, ...lines].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bao-cao-dau-cau-tieng-viet.csv"');
    res.send(csvContent);
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

  // Vite dev / static production serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

const isDirectEntry =
  !IS_VERCEL &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectEntry) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
