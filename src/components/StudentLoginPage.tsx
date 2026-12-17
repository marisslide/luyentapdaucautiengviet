import React, { useEffect, useState } from 'react';
import { ArrowLeft, HelpCircle, LogIn, X } from 'lucide-react';
import type { GradeLevel, StudentProgressSummary } from '../types/app';
import { fetchPublicClasses, studentLogin, type PublicClassItem } from '../utils/api';
import { PunctuationMascot } from './PunctuationMascot';

interface StudentLoginPageProps {
  preferredGrade: GradeLevel | null;
  onSuccess: (token: string, summary: StudentProgressSummary) => void;
  onBack: () => void;
}

export const StudentLoginPage: React.FC<StudentLoginPageProps> = ({
  preferredGrade,
  onSuccess,
  onBack,
}) => {
  const [classes, setClasses] = useState<PublicClassItem[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(preferredGrade ?? 2);
  const [classId, setClassId] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchPublicClasses()
      .then((list) => {
        if (!mounted) return;
        setClasses(list);
        const matchGrade = list.find((c) => c.grade === (preferredGrade ?? 2)) ?? list[0];
        if (matchGrade) {
          setSelectedGrade(matchGrade.grade);
          setClassId(matchGrade.id);
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'Không tải được danh sách lớp.');
      })
      .finally(() => {
        if (mounted) setLoadingClasses(false);
      });
    return () => {
      mounted = false;
    };
  }, [preferredGrade]);

  const filteredClasses = classes.filter((c) => c.grade === selectedGrade);

  const handleGradeChange = (grade: GradeLevel) => {
    setSelectedGrade(grade);
    const first = classes.find((c) => c.grade === grade);
    setClassId(first ? first.id : '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!studentCode.trim() || !classId || !accessCode.trim()) {
      setError('Em hãy điền Mã học sinh, chọn Lớp và nhập Mã lớp hoặc Mã PIN nhé!');
      return;
    }
    setSubmitting(true);
    try {
      const result = await studentLogin({
        studentCode: studentCode.trim(),
        displayName: displayName.trim() || undefined,
        classId,
        accessCode: accessCode.trim(),
      });
      onSuccess(result.token, result.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập không thành công.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-4 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại Trang chủ</span>
      </button>

      <div className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Friendly Mascot Panel */}
        <div className="md:col-span-5 bg-sky-50 border-b md:border-b-0 md:border-r border-slate-200 p-6 flex flex-col items-center justify-center text-center gap-4">
          <PunctuationMascot id={selectedGrade === 2 ? 'period' : 'colon'} size={120} mood="happy" animate />
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold text-slate-900">
              Đăng nhập Học sinh
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Hệ thống tự động ghi nhớ tiến độ, điểm số và huy hiệu riêng cho mã học sinh của em.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowHelp(true)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 hover:text-sky-900 underline-offset-4 hover:underline"
          >
            <HelpCircle className="w-4 h-4" />
            <span>HƯỚNG DẪN ĐĂNG NHẬP</span>
          </button>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="md:col-span-7 p-6 sm:p-8 space-y-5">
          {/* Grade Switcher */}
          <div className="space-y-1.5">
            <label className="block text-sm font-bold text-slate-800">Khối lớp của em</label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              {([2, 3] as GradeLevel[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleGradeChange(g)}
                  className={`py-2.5 rounded-lg text-sm font-extrabold transition-all ${
                    selectedGrade === g
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Lớp {g}
                </button>
              ))}
            </div>
          </div>

          {/* Class Selector */}
          <div className="space-y-1.5">
            <label htmlFor="class-select" className="block text-sm font-bold text-slate-800">
              Chọn lớp học
            </label>
            {loadingClasses ? (
              <div className="h-11 rounded-xl bg-slate-100 animate-pulse" />
            ) : (
              <select
                id="class-select"
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
              >
                {filteredClasses.length === 0 ? (
                  <option value="">Chưa có lớp thuộc Khối {selectedGrade}</option>
                ) : (
                  filteredClasses.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} — {cls.teacherName}
                    </option>
                  ))
                )}
              </select>
            )}
          </div>

          {/* Student Code */}
          <div className="space-y-1.5">
            <label htmlFor="student-code" className="block text-sm font-bold text-slate-800">
              Mã học sinh
            </label>
            <input
              id="student-code"
              type="text"
              value={studentCode}
              onChange={(e) => setStudentCode(e.target.value.toUpperCase())}
              placeholder="Ví dụ: HS201"
              maxLength={24}
              autoComplete="username"
              className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-mono-tabular font-semibold text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
            />
          </div>

          {/* Friendly Nickname (optional) */}
          <div className="space-y-1.5">
            <label htmlFor="display-name" className="block text-sm font-bold text-slate-800">
              Tên gọi của em <span className="font-normal text-slate-500">(không bắt buộc)</span>
            </label>
            <input
              id="display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ví dụ: Bé Minh Anh"
              maxLength={40}
              className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
            />
          </div>

          {/* Class Code / PIN */}
          <div className="space-y-1.5">
            <label htmlFor="access-code" className="block text-sm font-bold text-slate-800">
              Mã lớp hoặc Mã PIN do thầy cô cấp
            </label>
            <input
              id="access-code"
              type="password"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              placeholder="Nhập mã lớp (ví dụ KNT2 hoặc KNT3)"
              maxLength={32}
              autoComplete="current-password"
              className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-mono-tabular text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-800" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !classId}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-extrabold text-base py-3.5 px-6 transition-colors shadow-sm"
          >
            <LogIn className="w-5 h-5" />
            <span>{submitting ? 'Đang kiểm tra...' : 'BẮT ĐẦU HỌC'}</span>
          </button>
        </form>
      </div>

      {/* Login Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 shadow-xl animate-pop-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-extrabold text-slate-900">Hướng dẫn đăng nhập</h3>
              <button type="button" onClick={() => setShowHelp(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="py-4 space-y-3 text-sm text-slate-700 leading-relaxed">
              <p>Em chỉ cần 3 thông tin nhỏ để bắt đầu:</p>
              <ul className="space-y-2 list-disc pl-5">
                <li><strong>Mã học sinh:</strong> Mã số do thầy cô đặt hoặc em tự chọn (ví dụ <span className="font-mono-tabular font-bold">HS201</span>) để lưu điểm riêng cho em.</li>
                <li><strong>Lớp học:</strong> Chọn đúng lớp của em thuộc Khối 2 hoặc Khối 3.</li>
                <li><strong>Mã lớp / Mã PIN:</strong> Lớp 2A mặc định dùng mã <span className="font-mono-tabular font-bold">KNT2</span>, Lớp 3A dùng mã <span className="font-mono-tabular font-bold">KNT3</span> (hoặc mã PIN riêng nếu thầy cô đã cấp cho em).</li>
              </ul>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="rounded-xl bg-sky-600 text-white font-bold px-5 py-2 text-sm hover:bg-sky-700"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
