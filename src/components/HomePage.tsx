import React, { useState } from 'react';
import { BookOpen, Trophy, HelpCircle, ArrowRight, GraduationCap, ShieldCheck, X } from 'lucide-react';
import heroPunctuationImg from '../assets/images/hero_punctuation_world_1797521669206.jpg';
import { PUNCTUATION_LIST } from '../data/curriculum';
import type { GradeLevel, StudentRecord } from '../types/app';
import { PunctuationMascot } from './PunctuationMascot';

interface HomePageProps {
  student: StudentRecord | null;
  onSelectGrade: (grade: GradeLevel) => void;
  onOpenLibrary: (grade?: GradeLevel) => void;
  onOpenAchievements: () => void;
  onOpenTeacherPortal: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  student,
  onSelectGrade,
  onOpenLibrary,
  onOpenAchievements,
  onOpenTeacherPortal,
}) => {
  const [showGuide, setShowGuide] = useState(false);

  return (
    <div className="space-y-10 pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-white border border-slate-200 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Content */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-sky-700">
                <span>Tiếng Việt Tiểu học</span>
                <span aria-hidden="true">·</span>
                <span>Lớp 2 &amp; Lớp 3</span>
                <span aria-hidden="true">·</span>
                <span>Kết nối tri thức với cuộc sống</span>
              </div>

              {student ? (
                <div className="rounded-2xl bg-sky-50 border border-sky-200 px-4 py-3 text-sm text-sky-900 flex items-center justify-between gap-4">
                  <span>
                    Chào mừng <strong className="font-bold">{student.displayName}</strong> (Mã:{' '}
                    <span className="font-mono-tabular font-semibold">{student.studentCode}</span> · {student.className}) quay trở lại!
                  </span>
                </div>
              ) : null}

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-slate-900 leading-[1.15] [text-wrap:balance]">
                Luyện Tập Dấu Câu Tiếng Việt
              </h1>

              <p className="text-lg sm:text-xl font-bold text-sky-600">
                “Học dấu câu thật vui – Viết câu thật hay!”
              </p>

              <p className="text-slate-600 text-base leading-relaxed max-w-xl">
                Cùng bảy người bạn dấu câu đáng yêu khám phá hình dáng, công dụng và thực hành đặt dấu câu đúng trong từng câu văn, đoạn hội thoại sinh động.
              </p>
            </div>

            {/* Grade Selection Primary Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <button
                type="button"
                onClick={() => onSelectGrade(2)}
                className="group flex items-center justify-between gap-3 rounded-2xl bg-sky-600 hover:bg-sky-700 active:scale-[0.99] text-white px-6 py-4 text-left transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
              >
                <div>
                  <div className="text-lg font-extrabold tracking-tight">LUYỆN TẬP LỚP 2</div>
                  <div className="text-xs text-sky-100 mt-0.5">Dấu chấm, chấm hỏi, chấm than, phẩy</div>
                </div>
                <ArrowRight className="w-5 h-5 shrink-0 transition-transform group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={() => onSelectGrade(3)}
                className="group flex items-center justify-between gap-3 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-[0.99] text-slate-950 px-6 py-4 text-left transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
              >
                <div>
                  <div className="text-lg font-extrabold tracking-tight">LUYỆN TẬP LỚP 3</div>
                  <div className="text-xs text-amber-950/80 font-medium mt-0.5">Mở rộng hai chấm, gạch ngang, ngoặc kép</div>
                </div>
                <ArrowRight className="w-5 h-5 shrink-0 transition-transform group-hover:translate-x-1" />
              </button>
            </div>

            {/* Secondary Functional Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenLibrary()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-sm px-4 py-2.5 transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4 text-sky-600" />
                <span>Kho kiến thức</span>
              </button>

              <button
                type="button"
                onClick={onOpenAchievements}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-sm px-4 py-2.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Thành tích của em</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm px-4 py-2.5 transition-colors whitespace-nowrap shrink-0"
              >
                <HelpCircle className="w-4 h-4 text-emerald-600" />
                <span>Hướng dẫn sử dụng</span>
              </button>
            </div>
          </div>

          {/* Right Storybook Artwork & Guide Mascot */}
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full bg-sky-50 overflow-hidden border-t lg:border-t-0 lg:border-l border-slate-200">
            <img
              src={heroPunctuationImg}
              alt="Thế giới học tập dấu câu tiếng Việt dành cho học sinh tiểu học"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/15 to-transparent flex flex-col justify-end p-6">
              <div className="flex items-end gap-3 bg-white/95 backdrop-blur-sm rounded-2xl p-3.5 border border-slate-200 shadow-sm">
                <div className="shrink-0">
                  <PunctuationMascot id="question" size={64} mood="happy" animate />
                </div>
                <div className="text-xs sm:text-sm text-slate-700 leading-snug">
                  <p className="font-extrabold text-slate-900">Chào bạn nhỏ!</p>
                  <p>Hãy chọn khối lớp 2 hoặc lớp 3 để bắt đầu hành trình chinh phục 3 cấp độ nhé.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Character Mascots Showcase */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Bảy người bạn Dấu Câu đồng hành cùng em
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Nhấn vào từng nhân vật để xem ngay công dụng và ví dụ minh họa trong Kho kiến thức.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {PUNCTUATION_LIST.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenLibrary(item.gradeIntroduced)}
              className="group flex flex-col items-center text-center rounded-2xl bg-white border border-slate-200 hover:border-sky-300 hover:-translate-y-0.5 p-4 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <PunctuationMascot id={item.id} size={76} mood="normal" />
              <div className="mt-2 font-extrabold text-slate-900 text-sm">{item.name}</div>
              <div className="text-xs text-slate-500 mt-0.5">
                Lớp {item.gradeIntroduced} · <span className="font-mono-tabular font-bold text-slate-700">{item.symbol}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Quiet Teacher Entry Footer */}
      <footer className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-600">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-slate-500" />
          <span>Luyện Tập Dấu Câu Tiếng Việt · Bộ sách Kết nối tri thức với cuộc sống</span>
        </div>

        <button
          type="button"
          onClick={onOpenTeacherPortal}
          className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 font-semibold underline-offset-4 hover:underline transition-colors"
        >
          <ShieldCheck className="w-4 h-4 text-slate-500" />
          <span>Cổng quản lý Giáo viên</span>
        </button>
      </footer>

      {/* Usage Guide Modal */}
      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-title"
        >
          <div className="bg-white rounded-3xl border border-slate-200 max-w-xl w-full p-6 sm:p-8 shadow-xl animate-pop-in">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <h3 id="guide-title" className="text-xl font-extrabold text-slate-900">
                Hướng dẫn học tập cho em
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
                aria-label="Đóng hướng dẫn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="space-y-3 py-5 text-sm text-slate-700 leading-relaxed">
              <li>
                <strong className="text-slate-900">1. Đăng nhập đơn giản:</strong> Em nhập Mã học sinh (ví dụ <span className="font-mono-tabular font-bold">HS201</span>), chọn lớp và nhập Mã lớp do thầy cô cung cấp (<span className="font-mono-tabular font-bold">KNT2</span> cho Lớp 2A, <span className="font-mono-tabular font-bold">KNT3</span> cho Lớp 3A).
              </li>
              <li>
                <strong className="text-slate-900">2. Xem Kho kiến thức:</strong> Ôn lại hình dáng, công dụng và ví dụ của từng dấu câu trước khi làm bài.
              </li>
              <li>
                <strong className="text-slate-900">3. Chinh phục 3 Cấp độ:</strong>
                <div className="mt-1 pl-3 text-slate-600 space-y-1">
                  <div>· Cấp độ 1: Bé làm quen với dấu câu (Nhận biết)</div>
                  <div>· Cấp độ 2: Nhà thám hiểm dấu câu (Củng cố)</div>
                  <div>· Cấp độ 3: Siêu nhân viết câu (Vận dụng &amp; sửa lỗi)</div>
                </div>
              </li>
              <li>
                <strong className="text-slate-900">4. Góc ôn tập thông minh:</strong> Nếu có dấu câu em còn nhầm lẫn, bạn dấu câu sẽ hướng dẫn lại bằng thẻ học và 3 bài tập nhỏ dễ hiểu.
              </li>
            </ol>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold px-6 py-2.5 text-sm transition-colors"
              >
                Em đã hiểu!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
