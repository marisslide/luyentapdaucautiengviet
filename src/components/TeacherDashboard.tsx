import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Download,
  Lock,
  LogOut,
  Plus,
  Printer,
  ShieldCheck,
  Unlock,
  UserPlus,
  Users,
  X,
  Trash2,
} from 'lucide-react';
import { PUNCTUATION_LIST, PUNCTUATION_MAP } from '../data/curriculum';
import type {
  DifficultyLevel,
  ExerciseType,
  GradeLevel,
  PracticeLevel,
  PunctuationId,
  StudentRecord,
  TeacherRecord,
} from '../types/app';
import {
  claimTeacherPasscode,
  createClassApi,
  createQuestionApi,
  createStudentApi,
  createTeacherAccountApi,
  deleteQuestionApi,
  downloadTeacherCsv,
  fetchTeacherAuthStatus,
  fetchTeacherDashboard,
  teacherLogin,
  updateStudentApi,
  type TeacherDashboardPayload,
} from '../utils/api';

interface TeacherDashboardProps {
  onExit: () => void;
}

const ERROR_DIAGNOSIS: Record<PunctuationId, string> = {
  period: 'Nhầm lẫn giữa dấu chấm (.) và dấu chấm hỏi (?) hoặc thiếu dấu kết thúc câu kể.',
  question: 'Chưa nhận diện đúng câu hỏi gián tiếp và trực tiếp, hay nhầm với dấu chấm (.).',
  exclamation: 'Chưa quen dùng dấu chấm than (!) cho câu cảm thán có từ “ôi, quá, làm sao”.',
  comma: 'Quên đặt dấu phẩy (,) khi liệt kê sự vật hoặc sau cụm từ chỉ thời gian, nơi chốn.',
  colon: 'Chưa biết đặt dấu hai chấm (:) trước phần liệt kê, giải thích hoặc lời dẫn trực tiếp.',
  dash: 'Chưa xác định đúng vị trí dấu gạch ngang (–) ở đầu dòng lời thoại nhân vật.',
  quotes: 'Quên đóng mở đầy đủ cặp dấu ngoặc kép (“ ”) hoặc thiếu dấu hai chấm phía trước.',
};

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ onExit }) => {
  const [authStatus, setAuthStatus] = useState<'loading' | 'unclaimed' | 'ready'>('loading');
  const [token, setToken] = useState<string | null>(null);
  const [teacher, setTeacher] = useState<TeacherRecord | null>(null);

  // Login / Claim form state
  const [username, setUsername] = useState('admin');
  const [passcode, setPasscode] = useState('');
  const [claimName, setClaimName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard data
  const [data, setData] = useState<TeacherDashboardPayload | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  // Tabs
  const [tab, setTab] = useState<'overview' | 'students' | 'manage' | 'questions'>('overview');

  // Filters
  const [filterClassId, setFilterClassId] = useState('all');
  const [filterGrade, setFilterGrade] = useState('all');
  const [filterStudentId, setFilterStudentId] = useState('all');
  const [filterLevel, setFilterLevel] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Detail modal & inline PIN reset
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [pinEditStudentId, setPinEditStudentId] = useState<string | null>(null);
  const [pinEditValue, setPinEditValue] = useState('');

  // Forms: Add student / Edit student / Add class / Add teacher / Add question
  const [newStuCode, setNewStuCode] = useState('');
  const [newStuName, setNewStuName] = useState('');
  const [newStuClassId, setNewStuClassId] = useState('');
  const [newStuPin, setNewStuPin] = useState('');

  const [newClassCode, setNewClassCode] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState<GradeLevel>(2);
  const [newClassTeacher, setNewClassTeacher] = useState('');
  const [newClassAccess, setNewClassAccess] = useState('');

  const [newTchUser, setNewTchUser] = useState('');
  const [newTchName, setNewTchName] = useState('');
  const [newTchPass, setNewTchPass] = useState('');
  const [newTchClasses, setNewTchClasses] = useState<string[]>([]);

  const [qGradeFilter, setQGradeFilter] = useState<'all' | '2' | '3'>('all');
  const [newQGrade, setNewQGrade] = useState<GradeLevel>(2);
  const [newQLevel, setNewQLevel] = useState<PracticeLevel>(2);
  const [newQSkill, setNewQSkill] = useState<PunctuationId>('period');
  const [newQDiff, setNewQDiff] = useState<DifficultyLevel>('medium');
  const [newQType, setNewQType] = useState<ExerciseType>('fill_blank');
  const [newQPrompt, setNewQPrompt] = useState('');
  const [newQContent, setNewQContent] = useState('');
  const [newQOptionsRaw, setNewQOptionsRaw] = useState('. | ? | ! | ,');
  const [newQCorrect, setNewQCorrect] = useState('.');
  const [newQHint, setNewQHint] = useState('');
  const [newQExplain, setNewQExplain] = useState('');

  useEffect(() => {
    fetchTeacherAuthStatus()
      .then((res) => {
        setAuthStatus(res.mode === 'unclaimed' ? 'unclaimed' : 'ready');
      })
      .catch(() => setAuthStatus('ready'));
  }, []);

  const loadDashboard = useCallback(async (authToken: string) => {
    setLoadingData(true);
    try {
      const payload = await fetchTeacherDashboard(authToken);
      setData(payload);
      if (payload.classes.length > 0) {
        setNewStuClassId((prev) => prev || payload.classes[0].id);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Không tải được dữ liệu quản trị.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await claimTeacherPasscode({ passcode, displayName: claimName });
      setToken(res.token);
      setTeacher(res.teacher);
      setPasscode('');
      setAuthStatus('ready');
      await loadDashboard(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Thiết lập mật mã thất bại.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await teacherLogin({ username, passcode });
      setToken(res.token);
      setTeacher(res.teacher);
      setPasscode('');
      await loadDashboard(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setAuthBusy(false);
    }
  };

  // Filtered sessions from real data
  const filteredSessions = useMemo(() => {
    if (!data) return [];
    return data.sessions.filter((s) => {
      if (filterClassId !== 'all' && s.classId !== filterClassId) return false;
      if (filterGrade !== 'all' && s.grade !== Number(filterGrade)) return false;
      if (filterStudentId !== 'all' && s.studentId !== filterStudentId) return false;
      if (filterLevel !== 'all' && s.level !== Number(filterLevel)) return false;
      if (fromDate && s.endedAt.slice(0, 10) < fromDate) return false;
      if (toDate && s.endedAt.slice(0, 10) > toDate) return false;
      return true;
    });
  }, [data, filterClassId, filterGrade, filterStudentId, filterLevel, fromDate, toDate]);

  // Computed real KPIs
  const metrics = useMemo(() => {
    const uniqueStudents = new Set(filteredSessions.map((s) => s.studentId));
    const totalSessions = filteredSessions.length;
    const avgScore =
      totalSessions > 0
        ? Math.round(filteredSessions.reduce((acc, s) => acc + s.totalScore, 0) / totalSessions)
        : 0;
    const avgAccuracy =
      totalSessions > 0
        ? Math.round(filteredSessions.reduce((acc, s) => acc + s.accuracy, 0) / totalSessions)
        : 0;

    const l1Students = new Set(filteredSessions.filter((s) => s.level === 1).map((s) => s.studentId)).size;
    const l2Students = new Set(filteredSessions.filter((s) => s.level === 2).map((s) => s.studentId)).size;
    const l3Students = new Set(filteredSessions.filter((s) => s.level === 3).map((s) => s.studentId)).size;

    // Punctuation accuracy across filtered sessions
    const pStats = PUNCTUATION_LIST.map((p) => {
      let total = 0;
      let correct = 0;
      for (const ses of filteredSessions) {
        for (const ans of ses.answers) {
          if (ans.punctuationSkill === p.id) {
            total += 1;
            if (ans.isCorrect) correct += 1;
          }
        }
      }
      return {
        id: p.id,
        name: p.shortName,
        fullName: p.name,
        colorHex: p.colorHex,
        total,
        correct,
        wrong: total - correct,
        accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
      };
    });

    // Level average accuracy
    const levelStats = ([1, 2, 3] as PracticeLevel[]).map((lvl) => {
      const items = filteredSessions.filter((s) => s.level === lvl);
      const acc =
        items.length > 0 ? Math.round(items.reduce((a, b) => a + b.accuracy, 0) / items.length) : 0;
      return { level: lvl, count: items.length, accuracy: acc };
    });

    return {
      participatedStudents: uniqueStudents.size,
      totalSessions,
      avgScore,
      avgAccuracy,
      l1Students,
      l2Students,
      l3Students,
      pStats,
      levelStats,
    };
  }, [filteredSessions]);

  // Student table aggregation
  const studentRows = useMemo(() => {
    if (!data) return [];
    return data.students
      .filter((st) => {
        if (filterClassId !== 'all' && st.classId !== filterClassId) return false;
        if (filterGrade !== 'all' && st.grade !== Number(filterGrade)) return false;
        if (filterStudentId !== 'all' && st.id !== filterStudentId) return false;
        return true;
      })
      .map((st) => {
        const stSessions = filteredSessions.filter((s) => s.studentId === st.id);
        const totalCorrect = stSessions.reduce((acc, s) => acc + s.correctCount, 0);
        const totalQ = stSessions.reduce((acc, s) => acc + s.totalQuestions, 0);
        const avgAcc = totalQ > 0 ? Math.round((totalCorrect / totalQ) * 100) : 0;
        const totalTime = stSessions.reduce((acc, s) => acc + s.durationSec, 0);
        return {
          student: st,
          sessionCount: stSessions.length,
          totalCorrect,
          totalQ,
          accuracy: avgAcc,
          totalTime,
        };
      });
  }, [data, filteredSessions, filterClassId, filterGrade, filterStudentId]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setActionMsg('');
    try {
      await createStudentApi(token, {
        studentCode: newStuCode,
        displayName: newStuName || newStuCode,
        classId: newStuClassId,
        pin: newStuPin || undefined,
      });
      setNewStuCode('');
      setNewStuName('');
      setNewStuPin('');
      setActionMsg('Đã thêm học sinh thành công.');
      await loadDashboard(token);
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Lỗi khi thêm học sinh.');
    }
  };

  const handleToggleStudentStatus = async (st: StudentRecord) => {
    if (!token) return;
    const nextStatus = st.status === 'active' ? 'locked' : 'active';
    await updateStudentApi(token, st.id, { status: nextStatus });
    await loadDashboard(token);
  };

  const handleResetPin = async (st: StudentRecord, pinValue: string) => {
    if (!token || !pinValue.trim()) return;
    await updateStudentApi(token, st.id, { pin: pinValue.trim() });
    setActionMsg(`Đã cập nhật mã PIN mới cho học sinh ${st.studentCode}.`);
    await loadDashboard(token);
  };

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      await createClassApi(token, {
        classCode: newClassCode,
        name: newClassName,
        grade: newClassGrade,
        teacherName: newClassTeacher,
        accessCode: newClassAccess,
      });
      setNewClassCode('');
      setNewClassName('');
      setNewClassTeacher('');
      setNewClassAccess('');
      setActionMsg('Đã tạo lớp học mới.');
      await loadDashboard(token);
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Lỗi tạo lớp.');
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      await createTeacherAccountApi(token, {
        username: newTchUser,
        displayName: newTchName,
        passcode: newTchPass,
        assignedClassIds: newTchClasses,
      });
      setNewTchUser('');
      setNewTchName('');
      setNewTchPass('');
      setNewTchClasses([]);
      setActionMsg('Đã tạo tài khoản giáo viên phụ trách lớp.');
      await loadDashboard(token);
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Lỗi tạo tài khoản giáo viên.');
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const options = newQOptionsRaw
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);
      await createQuestionApi(token, {
        grade: newQGrade,
        level: newQLevel,
        punctuationSkill: newQSkill,
        difficulty: newQDiff,
        exerciseType: newQType,
        prompt: newQPrompt,
        content: newQContent,
        options,
        correctAnswer: newQCorrect,
        hint: newQHint,
        explanation: newQExplain,
      });
      setNewQPrompt('');
      setNewQContent('');
      setNewQHint('');
      setNewQExplain('');
      setActionMsg('Đã thêm câu hỏi mới vào ngân hàng.');
      await loadDashboard(token);
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Lỗi thêm câu hỏi.');
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!token) return;
    await deleteQuestionApi(token, id);
    await loadDashboard(token);
  };

  // =========================================================================
  // AUTH SCREEN (UNCLAIMED SETUP OR TEACHER LOGIN)
  // =========================================================================
  if (!token || !teacher) {
    return (
      <div className="max-w-lg mx-auto py-8 space-y-6">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại Trang chủ</span>
        </button>

        <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900">
                {authStatus === 'unclaimed'
                  ? 'Thiết lập Mật mã Giáo viên Lần đầu'
                  : 'Đăng nhập Cổng Giáo viên'}
              </h1>
              <p className="text-xs text-slate-500">
                TEACHER DASHBOARD – QUẢN LÝ KẾT QUẢ HỌC TẬP
              </p>
            </div>
          </div>

          {authStatus === 'loading' ? (
            <div className="h-32 rounded-2xl bg-slate-100 animate-pulse" />
          ) : authStatus === 'unclaimed' ? (
            <form onSubmit={handleClaim} className="space-y-4">
              <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 text-xs text-sky-950 leading-relaxed">
                Hệ thống chưa thiết lập mật mã quản trị viên. Thầy/Cô vui lòng tạo mật mã riêng (tối thiểu 6 ký tự) để bảo vệ dữ liệu lớp học và học sinh.
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-slate-800">Họ tên giáo viên / quản trị</label>
                <input
                  type="text"
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  placeholder="Ví dụ: Cô Lan Anh"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-slate-800">Tạo mật mã quản trị (≥ 6 ký tự)</label>
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  required
                  minLength={6}
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm font-mono-tabular"
                />
              </div>
              {authError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
                  {authError}
                </div>
              )}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm py-3"
              >
                {authBusy ? 'Đang khởi tạo...' : 'Xác nhận & Vào Bảng quản trị'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-slate-800">Tên tài khoản</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin hoặc tên tài khoản giáo viên"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm font-mono-tabular"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-slate-800">Mật mã</label>
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  required
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm font-mono-tabular"
                />
              </div>
              {authError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
                  {authError}
                </div>
              )}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm py-3"
              >
                {authBusy ? 'Đang xác thực...' : 'Đăng nhập Giáo viên'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED TEACHER DASHBOARD
  // =========================================================================
  return (
    <div className="space-y-6 pb-14">
      {/* Top Bar */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl bg-white border border-slate-200 p-5">
        <div>
          <div className="text-xs font-bold text-slate-500">
            TEACHER DASHBOARD – QUẢN LÝ KẾT QUẢ HỌC TẬP · {teacher.role === 'admin' ? 'Quản trị viên toàn hệ thống' : 'Giáo viên phụ trách lớp'}
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-0.5">
            Xin chào, {teacher.displayName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              downloadTeacherCsv(token, {
                classId: filterClassId,
                grade: filterGrade,
                studentId: filterStudentId,
                level: filterLevel,
                fromDate,
                toDate,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5"
          >
            <Download className="w-4 h-4" />
            <span>Xuất CSV (Excel)</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs px-4 py-2.5"
          >
            <Printer className="w-4 h-4" />
            <span>In / Xuất PDF</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setToken(null);
              setTeacher(null);
              setData(null);
              onExit();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-xs px-4 py-2.5"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="no-print rounded-2xl bg-white border border-slate-200 p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Khối lớp</label>
          <select
            value={filterGrade}
            onChange={(e) => setFilterGrade(e.target.value)}
            className="w-full h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold"
          >
            <option value="all">Tất cả khối</option>
            <option value="2">Khối 2</option>
            <option value="3">Khối 3</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Lớp học</label>
          <select
            value={filterClassId}
            onChange={(e) => setFilterClassId(e.target.value)}
            className="w-full h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold"
          >
            <option value="all">Tất cả lớp</option>
            {data?.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Học sinh</label>
          <select
            value={filterStudentId}
            onChange={(e) => setFilterStudentId(e.target.value)}
            className="w-full h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold"
          >
            <option value="all">Tất cả học sinh</option>
            {data?.students.map((st) => (
              <option key={st.id} value={st.id}>
                {st.studentCode} – {st.displayName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Cấp độ</label>
          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value)}
            className="w-full h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold"
          >
            <option value="all">Tất cả cấp độ</option>
            <option value="1">Cấp độ 1</option>
            <option value="2">Cấp độ 2</option>
            <option value="3">Cấp độ 3</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Từ ngày</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full h-9 rounded-lg border border-slate-300 px-2.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Đến ngày</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full h-9 rounded-lg border border-slate-300 px-2.5 text-xs"
          />
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="no-print flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        {[
          { id: 'overview', label: 'Tổng quan & Phân tích lỗi', icon: BarChart3 },
          { id: 'students', label: 'Theo dõi Học sinh', icon: Users },
          { id: 'manage', label: 'Quản lý Lớp & Tài khoản', icon: UserPlus },
          { id: 'questions', label: 'Ngân hàng Câu hỏi', icon: BookOpen },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold transition-all whitespace-nowrap shrink-0 ${
                active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {actionMsg && (
        <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-3 text-sm font-semibold text-sky-900">
          {actionMsg}
        </div>
      )}

      {loadingData && !data ? (
        <div className="h-64 rounded-3xl bg-white border border-slate-200 animate-pulse" />
      ) : null}

      {/* =================================================================== */}
      {/* TAB 1: OVERVIEW & ERROR ANALYSIS CHARTS                             */}
      {/* =================================================================== */}
      {data && tab === 'overview' && (
        <div className="space-y-6">
          {/* Real KPI Row */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500">Học sinh tham gia</div>
              <div className="text-2xl font-black font-mono-tabular text-slate-900 mt-1">
                {metrics.participatedStudents}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500">Tổng lượt hoàn thành</div>
              <div className="text-2xl font-black font-mono-tabular text-sky-700 mt-1">
                {metrics.totalSessions}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500">Điểm trung bình</div>
              <div className="text-2xl font-black font-mono-tabular text-slate-900 mt-1">
                {metrics.totalSessions > 0 ? metrics.avgScore : '—'}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500">Chính xác trung bình</div>
              <div className="text-2xl font-black font-mono-tabular text-emerald-700 mt-1">
                {metrics.totalSessions > 0 ? `${metrics.avgAccuracy}%` : '—'}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4 col-span-2">
              <div className="text-xs font-semibold text-slate-500">Số HS hoàn thành theo cấp độ</div>
              <div className="flex items-center gap-4 mt-1.5 text-sm font-mono-tabular font-bold text-slate-800">
                <span>CĐ1: {metrics.l1Students}</span>
                <span>·</span>
                <span>CĐ2: {metrics.l2Students}</span>
                <span>·</span>
                <span>CĐ3: {metrics.l3Students}</span>
              </div>
            </div>
          </div>

          {metrics.totalSessions === 0 ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center space-y-2">
              <div className="text-lg font-extrabold text-slate-900">Chưa có dữ liệu học tập</div>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Khi học sinh đăng nhập và hoàn thành các lượt luyện tập, biểu đồ phân tích và bảng điểm thực tế sẽ tự động cập nhật tại đây.
              </p>
            </div>
          ) : (
            <>
              {/* 3 Analytical Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Chart 1: Accuracy by Punctuation */}
                <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
                  <h3 className="text-base font-extrabold text-slate-900">
                    Biểu đồ tỷ lệ chính xác theo từng dấu câu
                  </h3>
                  <div className="space-y-3">
                    {metrics.pStats.map((ps) => (
                      <div key={ps.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-800">{ps.fullName}</span>
                          <span className="font-mono-tabular text-slate-600">
                            {ps.total > 0 ? `${ps.accuracy}% (${ps.correct}/${ps.total})` : 'Chưa có lượt'}
                          </span>
                        </div>
                        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${ps.accuracy}%`, backgroundColor: ps.colorHex }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Chart 2 & 3: Level Comparison & Progress Trend */}
                <div className="space-y-6">
                  <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
                    <h3 className="text-base font-extrabold text-slate-900">
                      Biểu đồ kết quả theo từng cấp độ
                    </h3>
                    <div className="grid grid-cols-3 gap-4 items-end h-36 pt-4">
                      {metrics.levelStats.map((ls) => (
                        <div key={ls.level} className="flex flex-col items-center gap-2 h-full justify-end">
                          <span className="text-xs font-mono-tabular font-bold text-slate-700">
                            {ls.count > 0 ? `${ls.accuracy}%` : '0%'}
                          </span>
                          <div className="w-full max-w-[64px] bg-slate-100 rounded-t-xl h-24 flex items-end overflow-hidden">
                            <div
                              className="w-full bg-sky-600 rounded-t-xl transition-all"
                              style={{ height: `${Math.max(4, ls.accuracy)}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-700">
                            Cấp độ {ls.level} ({ls.count})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Progress over recent sessions */}
                  <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-3">
                    <h3 className="text-base font-extrabold text-slate-900">
                      Biểu đồ tiến bộ qua các lần luyện tập gần nhất
                    </h3>
                    <svg viewBox="0 0 420 120" className="w-full h-28 overflow-visible">
                      <line x1="20" y1="100" x2="400" y2="100" stroke="#E2E8F0" strokeWidth="1" />
                      <line x1="20" y1="20" x2="400" y2="20" stroke="#E2E8F0" strokeDasharray="3 3" strokeWidth="1" />
                      {(() => {
                        const pts = filteredSessions.slice(-12);
                        if (pts.length === 0) return null;
                        const step = pts.length > 1 ? 360 / (pts.length - 1) : 0;
                        const coords = pts.map((s, i) => ({
                          x: 30 + i * step,
                          y: 100 - (s.accuracy / 100) * 80,
                          acc: s.accuracy,
                        }));
                        const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
                        return (
                          <>
                            {coords.length > 1 && (
                              <path d={pathD} fill="none" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" />
                            )}
                            {coords.map((c, i) => (
                              <g key={i}>
                                <circle cx={c.x} cy={c.y} r="4.5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.5" />
                                <text x={c.x} y={c.y - 8} textAnchor="middle" fontSize="9" fill="#334155" fontWeight="700">
                                  {c.acc}%
                                </text>
                              </g>
                            ))}
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                </div>
              </div>

              {/* Common Errors Summary Table */}
              <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
                <h3 className="text-base font-extrabold text-slate-900">
                  Bảng tổng hợp lỗi dấu câu và nội dung cần hỗ trợ
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                        <th className="py-2.5 pr-4">Dấu câu</th>
                        <th className="py-2.5 pr-4 text-right">Số lượt sai</th>
                        <th className="py-2.5 pr-4 text-right">Tỷ lệ đúng</th>
                        <th className="py-2.5">Nhận xét &amp; Nội dung cần hỗ trợ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {metrics.pStats
                        .filter((p) => p.wrong > 0)
                        .sort((a, b) => b.wrong - a.wrong)
                        .map((p) => (
                          <tr key={p.id}>
                            <td className="py-3 pr-4 font-bold text-slate-900">{p.fullName}</td>
                            <td className="py-3 pr-4 text-right font-mono-tabular text-rose-700 font-bold">
                              {p.wrong}
                            </td>
                            <td className="py-3 pr-4 text-right font-mono-tabular font-bold">
                              {p.accuracy}%
                            </td>
                            <td className="py-3 text-slate-700">{ERROR_DIAGNOSIS[p.id]}</td>
                          </tr>
                        ))}
                      {metrics.pStats.every((p) => p.wrong === 0) && (
                        <tr>
                          <td colSpan={4} className="py-4 text-center text-slate-500">
                            Chưa ghi nhận lỗi sai nào trong phạm vi lọc hiện tại.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: PER-STUDENT TRACKING TABLE                                   */}
      {/* =================================================================== */}
      {data && tab === 'students' && (
        <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-slate-900">
              Theo dõi kết quả từng học sinh ({studentRows.length})
            </h2>
            <span className="text-xs text-slate-500">Nhấn vào một học sinh để xem báo cáo chi tiết</span>
          </div>

          {studentRows.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Chưa có học sinh nào trong phạm vi lớp được phân quyền.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                    <th className="py-3 pr-4">Mã học sinh</th>
                    <th className="py-3 pr-4">Tên gọi</th>
                    <th className="py-3 pr-4">Lớp</th>
                    <th className="py-3 pr-4 text-right">Số lượt làm bài</th>
                    <th className="py-3 pr-4 text-right">Số câu đúng</th>
                    <th className="py-3 pr-4 text-right">Tỷ lệ chính xác</th>
                    <th className="py-3 text-right">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentRows.map((row) => (
                    <tr
                      key={row.student.id}
                      onClick={() => setSelectedStudent(row.student)}
                      className="hover:bg-sky-50/60 cursor-pointer transition-colors"
                    >
                      <td className="py-3 pr-4 font-mono-tabular font-bold text-sky-700">
                        {row.student.studentCode}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-slate-900">
                        {row.student.displayName}
                        {row.student.status === 'locked' && (
                          <span className="ml-2 text-xs text-rose-600 font-bold">(Đang khóa)</span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-slate-700">{row.student.className}</td>
                      <td className="py-3 pr-4 text-right font-mono-tabular">{row.sessionCount}</td>
                      <td className="py-3 pr-4 text-right font-mono-tabular">
                        {row.totalQ > 0 ? `${row.totalCorrect}/${row.totalQ}` : '—'}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono-tabular font-bold text-emerald-700">
                        {row.totalQ > 0 ? `${row.accuracy}%` : '—'}
                      </td>
                      <td className="py-3 text-right font-mono-tabular text-slate-600">
                        {row.totalTime > 0 ? `${row.totalTime}s` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: MANAGE STUDENTS, CLASSES & TEACHER ACCOUNTS                  */}
      {/* =================================================================== */}
      {data && tab === 'manage' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Add & Manage Students */}
          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-5">
            <h2 className="text-lg font-extrabold text-slate-900">Thêm &amp; Quản lý Học sinh</h2>
            <form onSubmit={handleAddStudent} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Mã HS (VD: HS205)"
                value={newStuCode}
                onChange={(e) => setNewStuCode(e.target.value.toUpperCase())}
                required
                className="h-10 rounded-xl border border-slate-300 px-3 text-sm font-mono-tabular"
              />
              <input
                type="text"
                placeholder="Tên gọi học sinh"
                value={newStuName}
                onChange={(e) => setNewStuName(e.target.value)}
                className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
              />
              <select
                value={newStuClassId}
                onChange={(e) => setNewStuClassId(e.target.value)}
                className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
              >
                {data.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Khối {c.grade})
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Mã PIN riêng (tùy chọn)"
                value={newStuPin}
                onChange={(e) => setNewStuPin(e.target.value)}
                className="h-10 rounded-xl border border-slate-300 px-3 text-sm font-mono-tabular"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm py-2.5"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm học sinh</span>
              </button>
            </form>

            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {data.students.map((st) => (
                <div key={st.id} className="py-3 flex items-center justify-between gap-2 text-sm">
                  <div>
                    <div className="font-bold text-slate-900">
                      <span className="font-mono-tabular text-sky-700">{st.studentCode}</span> · {st.displayName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {st.className} · {st.hasPin ? 'Có PIN riêng' : 'Dùng mã lớp'} ·{' '}
                      {st.status === 'active' ? 'Đang hoạt động' : 'Đã khóa'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {pinEditStudentId === st.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={pinEditValue}
                          onChange={(e) => setPinEditValue(e.target.value)}
                          placeholder="PIN mới"
                          maxLength={16}
                          className="w-24 h-7 rounded-lg border border-slate-300 px-2 text-xs font-mono-tabular"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (pinEditValue.trim()) {
                              await handleResetPin(st, pinEditValue);
                            }
                            setPinEditStudentId(null);
                            setPinEditValue('');
                          }}
                          className="rounded-lg bg-sky-600 text-white px-2 py-1 text-xs font-bold"
                        >
                          Lưu
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPinEditStudentId(null);
                            setPinEditValue('');
                          }}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setPinEditStudentId(st.id);
                          setPinEditValue('');
                        }}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Đặt PIN
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleStudentStatus(st)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                        st.status === 'active'
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {st.status === 'active' ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      <span>{st.status === 'active' ? 'Khóa' : 'Mở'}</span>
                    </button>
                  </div>
                </div>
              ))}
              {data.students.length === 0 && (
                <div className="py-6 text-center text-xs text-slate-500">Chưa có học sinh nào.</div>
              )}
            </div>
          </div>

          {/* Admin Only: Classes & Teacher Accounts */}
          <div className="space-y-6">
            <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">Danh sách Lớp học</h2>
              <div className="space-y-2 text-sm">
                {data.classes.map((c) => (
                  <div key={c.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{c.name} (Khối {c.grade})</div>
                      <div className="text-xs text-slate-600">GV: {c.teacherName}</div>
                    </div>
                    <div className="text-xs font-mono-tabular font-bold text-sky-700">
                      Mã lớp: {c.accessCode}
                    </div>
                  </div>
                ))}
              </div>

              {teacher.role === 'admin' && (
                <form onSubmit={handleAddClass} className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Mã lớp (VD: 2B)"
                    value={newClassCode}
                    onChange={(e) => setNewClassCode(e.target.value)}
                    required
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Tên lớp (VD: Lớp 2B)"
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    required
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                  />
                  <select
                    value={newClassGrade}
                    onChange={(e) => setNewClassGrade(Number(e.target.value) as GradeLevel)}
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                  >
                    <option value={2}>Khối 2</option>
                    <option value={3}>Khối 3</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Mã truy cập (VD: KNT2B)"
                    value={newClassAccess}
                    onChange={(e) => setNewClassAccess(e.target.value)}
                    required
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-mono-tabular"
                  />
                  <input
                    type="text"
                    placeholder="Tên giáo viên phụ trách"
                    value={newClassTeacher}
                    onChange={(e) => setNewClassTeacher(e.target.value)}
                    className="col-span-2 h-9 rounded-lg border border-slate-300 px-3 text-xs"
                  />
                  <button
                    type="submit"
                    className="col-span-2 rounded-xl bg-slate-900 text-white font-bold text-xs py-2.5"
                  >
                    + Tạo lớp học mới
                  </button>
                </form>
              )}
            </div>

            {teacher.role === 'admin' && (
              <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
                <h2 className="text-lg font-extrabold text-slate-900">Phân quyền Giáo viên theo lớp</h2>
                <form onSubmit={handleAddTeacher} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="Tên đăng nhập (VD: colan)"
                      value={newTchUser}
                      onChange={(e) => setNewTchUser(e.target.value)}
                      required
                      className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Họ tên giáo viên"
                      value={newTchName}
                      onChange={(e) => setNewTchName(e.target.value)}
                      className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                    />
                  </div>
                  <input
                    type="password"
                    placeholder="Mật mã đăng nhập (≥ 6 ký tự)"
                    value={newTchPass}
                    onChange={(e) => setNewTchPass(e.target.value)}
                    required
                    minLength={6}
                    className="w-full h-9 rounded-lg border border-slate-300 px-3 text-xs"
                  />
                  <div className="text-xs font-bold text-slate-600">Lớp được phân quyền xem:</div>
                  <div className="flex flex-wrap gap-2">
                    {data.classes.map((c) => {
                      const checked = newTchClasses.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            setNewTchClasses((prev) =>
                              checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                            )
                          }
                          className={`px-3 py-1 rounded-lg border text-xs font-bold ${
                            checked
                              ? 'bg-sky-600 border-sky-600 text-white'
                              : 'bg-white border-slate-300 text-slate-700'
                          }`}
                        >
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs py-2.5"
                  >
                    Tạo tài khoản Giáo viên
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: QUESTION BANK MANAGER                                        */}
      {/* =================================================================== */}
      {data && tab === 'questions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Add Question Form */}
          <form
            onSubmit={handleAddQuestion}
            className="lg:col-span-5 rounded-3xl bg-white border border-slate-200 p-6 space-y-3 h-fit"
          >
            <h2 className="text-lg font-extrabold text-slate-900">Bổ sung câu hỏi mới</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={newQGrade}
                onChange={(e) => setNewQGrade(Number(e.target.value) as GradeLevel)}
                className="h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold"
              >
                <option value={2}>Lớp 2</option>
                <option value={3}>Lớp 3</option>
              </select>
              <select
                value={newQLevel}
                onChange={(e) => setNewQLevel(Number(e.target.value) as PracticeLevel)}
                className="h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold"
              >
                <option value={1}>Cấp độ 1 (Nhận biết)</option>
                <option value={2}>Cấp độ 2 (Củng cố)</option>
                <option value={3}>Cấp độ 3 (Vận dụng)</option>
              </select>
              <select
                value={newQSkill}
                onChange={(e) => setNewQSkill(e.target.value as PunctuationId)}
                className="h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold"
              >
                {PUNCTUATION_LIST.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.symbol})
                  </option>
                ))}
              </select>
              <select
                value={newQDiff}
                onChange={(e) => setNewQDiff(e.target.value as DifficultyLevel)}
                className="h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold"
              >
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Khó</option>
              </select>
            </div>
            <select
              value={newQType}
              onChange={(e) => setNewQType(e.target.value as ExerciseType)}
              className="w-full h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold"
            >
              <option value="fill_blank">Điền dấu câu vào chỗ trống</option>
              <option value="choose_function">Chọn công dụng phù hợp</option>
              <option value="context_choice">Chọn dấu câu theo tình huống</option>
              <option value="fix_error">Sửa lỗi dấu câu</option>
            </select>
            <input
              type="text"
              placeholder="Yêu cầu câu hỏi (VD: Điền dấu câu thích hợp)"
              value={newQPrompt}
              onChange={(e) => setNewQPrompt(e.target.value)}
              required
              className="w-full h-9 rounded-lg border border-slate-300 px-3 text-xs"
            />
            <textarea
              placeholder="Nội dung câu văn / ngữ cảnh..."
              value={newQContent}
              onChange={(e) => setNewQContent(e.target.value)}
              required
              rows={2}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
            />
            <input
              type="text"
              placeholder="Các lựa chọn cách nhau bởi | (VD: . | ? | ! | ,)"
              value={newQOptionsRaw}
              onChange={(e) => setNewQOptionsRaw(e.target.value)}
              required
              className="w-full h-9 rounded-lg border border-slate-300 px-3 text-xs"
            />
            <input
              type="text"
              placeholder="Đáp án đúng chính xác"
              value={newQCorrect}
              onChange={(e) => setNewQCorrect(e.target.value)}
              required
              className="w-full h-9 rounded-lg border border-slate-300 px-3 text-xs"
            />
            <input
              type="text"
              placeholder="Gợi ý cho học sinh"
              value={newQHint}
              onChange={(e) => setNewQHint(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-300 px-3 text-xs"
            />
            <input
              type="text"
              placeholder="Giải thích đáp án"
              value={newQExplain}
              onChange={(e) => setNewQExplain(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-300 px-3 text-xs"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs py-2.5"
            >
              + Lưu vào Ngân hàng câu hỏi
            </button>
          </form>

          {/* Question List */}
          <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                Ngân hàng câu hỏi ({data.questions.length} câu)
              </h2>
              <select
                value={qGradeFilter}
                onChange={(e) => setQGradeFilter(e.target.value as 'all' | '2' | '3')}
                className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-bold"
              >
                <option value="all">Tất cả khối</option>
                <option value="2">Lớp 2</option>
                <option value="3">Lớp 3</option>
              </select>
            </div>

            <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {data.questions
                .filter((q) => qGradeFilter === 'all' || q.grade === Number(qGradeFilter))
                .map((q) => (
                  <div key={q.id} className="py-3 flex items-start justify-between gap-3 text-sm">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-slate-500">
                        Lớp {q.grade} · Cấp độ {q.level} · {PUNCTUATION_MAP[q.punctuationSkill]?.name} · {q.difficulty}
                      </div>
                      <div className="font-bold text-slate-900">{q.prompt}</div>
                      <div className="text-xs text-slate-600 whitespace-pre-line">{q.content}</div>
                      <div className="text-xs font-semibold text-emerald-700">Đáp án: {q.correctAnswer}</div>
                    </div>
                    {q.id.startsWith('custom-') && (
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0"
                        title="Xóa câu hỏi tự thêm"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* STUDENT DETAIL REPORT MODAL                                         */}
      {/* =================================================================== */}
      {selectedStudent && data && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-8 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-200">
              <div>
                <div className="text-xs font-bold text-sky-700">
                  {selectedStudent.className} · Mã {selectedStudent.studentCode}
                </div>
                <h3 className="text-xl font-black text-slate-900">
                  Báo cáo chi tiết: {selectedStudent.displayName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const stSessions = data.sessions.filter((s) => s.studentId === selectedStudent.id);
              const stSkills = data.skillStats.filter((sk) => sk.studentId === selectedStudent.id);
              return (
                <div className="space-y-5">
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900 mb-2">Kỹ năng từng dấu câu</h4>
                    {stSkills.length === 0 ? (
                      <p className="text-xs text-slate-500">Học sinh chưa hoàn thành bài luyện tập nào.</p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {stSkills.map((sk) => (
                          <div key={sk.punctuation} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                            <div className="font-extrabold text-slate-900">
                              {PUNCTUATION_MAP[sk.punctuation]?.name} ({PUNCTUATION_MAP[sk.punctuation]?.symbol})
                            </div>
                            <div className="font-mono-tabular text-slate-600 mt-1">
                              Đúng {sk.correctCount}/{sk.totalAttempts} · {sk.accuracy}%
                            </div>
                            <div className="font-bold text-sky-700 mt-0.5">{sk.masteryLevel}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900 mb-2">
                      Lịch sử các lượt làm bài ({stSessions.length})
                    </h4>
                    {stSessions.length === 0 ? (
                      <p className="text-xs text-slate-500">Chưa có lượt làm bài.</p>
                    ) : (
                      <div className="space-y-2">
                        {[...stSessions].reverse().map((ses) => (
                          <div key={ses.id} className="rounded-xl border border-slate-200 p-3 text-xs flex items-center justify-between">
                            <div>
                              <div className="font-bold text-slate-900">
                                Cấp độ {ses.level} · {new Date(ses.endedAt).toLocaleString('vi-VN')}
                              </div>
                              <div className="text-slate-600 mt-0.5">
                                {ses.weakSkills.length > 0
                                  ? `Cần ôn: ${ses.weakSkills.map((w) => PUNCTUATION_MAP[w]?.shortName).join(', ')}`
                                  : 'Không có lỗi sai'}
                              </div>
                            </div>
                            <div className="text-right font-mono-tabular">
                              <div className="font-black text-sky-700">{ses.totalScore} điểm</div>
                              <div className="text-emerald-700 font-bold">
                                {ses.correctCount}/{ses.totalQuestions} ({ses.accuracy}%)
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
