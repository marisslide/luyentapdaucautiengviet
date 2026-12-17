import React from 'react';
import { BookOpen, Compass, Trophy, Sparkles, ArrowRight, AlertCircle } from 'lucide-react';
import { LEVEL_INFO, PUNCTUATION_MAP } from '../data/curriculum';
import type { PracticeLevel, PunctuationId, StudentProgressSummary } from '../types/app';
import { PunctuationMascot } from './PunctuationMascot';

interface MissionHubProps {
  summary: StudentProgressSummary;
  onStartLevel: (level: PracticeLevel, mode?: 'standard' | 'advanced') => void;
  onStartSkillFocus: (skill: PunctuationId) => void;
  onOpenLibrary: () => void;
  onOpenAchievements: () => void;
}

export const MissionHub: React.FC<MissionHubProps> = ({
  summary,
  onStartLevel,
  onStartSkillFocus,
  onOpenLibrary,
  onOpenAchievements,
}) => {
  const { student, sessions, skills, unlockedAdvanced } = summary;

  const weakSkills = skills
    .filter((sk) => sk.totalAttempts > 0 && (sk.accuracy < 80 || sk.wrongCount > 0))
    .sort((a, b) => a.accuracy - b.accuracy);

  const getBestForLevel = (lvl: PracticeLevel) => {
    const matches = sessions.filter((s) => s.level === lvl);
    if (matches.length === 0) return null;
    const bestAccuracy = Math.max(...matches.map((m) => m.accuracy));
    const bestStars = Math.max(...matches.map((m) => m.earnedStars));
    return { count: matches.length, bestAccuracy, bestStars };
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Greeting & Three Main Choices */}
      <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-sky-700">
              {student.className} · Khối {student.grade} · Mã {student.studentCode}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Xin chào {student.displayName}! Hôm nay em chọn nhiệm vụ nào?
            </h1>
          </div>

          <div className="flex items-center gap-6 text-sm">
            <div>
              <div className="text-xs text-slate-500">Tổng điểm</div>
              <div className="text-xl font-black font-mono-tabular text-sky-700">{summary.totalPoints}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Lượt đã hoàn thành</div>
              <div className="text-xl font-black font-mono-tabular text-slate-900">{summary.totalSessions}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Chính xác TB</div>
              <div className="text-xl font-black font-mono-tabular text-emerald-700">{summary.averageAccuracy}%</div>
            </div>
          </div>
        </div>

        {/* 3 Big Mission Tiles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={onOpenLibrary}
            className="text-left rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100/80 p-5 transition-colors flex items-start gap-4"
          >
            <div className="w-11 h-11 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-slate-900 text-base">KHÁM PHÁ THẾ GIỚI DẤU CÂU</div>
              <div className="text-xs text-slate-600 mt-1">Xem thẻ học trực quan công dụng các dấu câu Lớp {student.grade}.</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onStartLevel(1, 'standard')}
            className="text-left rounded-2xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100/80 p-5 transition-colors flex items-start gap-4"
          >
            <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-slate-900 text-base">LUYỆN TẬP THỬ THÁCH</div>
              <div className="text-xs text-slate-600 mt-1">Vượt qua hành trình 3 cấp độ để tích lũy sao và điểm thưởng.</div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenAchievements}
            className="text-left rounded-2xl border border-amber-200 bg-amber-50 hover:bg-amber-100/80 p-5 transition-colors flex items-start gap-4"
          >
            <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-slate-900 text-base">XEM THÀNH TÍCH</div>
              <div className="text-xs text-slate-700 mt-1">Kiểm tra huy hiệu đã đạt và các dấu câu cần ôn thêm.</div>
            </div>
          </button>
        </div>
      </section>

      {/* 3-Level Learning Journey Map */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Bản đồ hành trình luyện tập Lớp {student.grade}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Mỗi cấp độ có một người bạn dấu câu dẫn đường. Chọn cấp độ phù hợp với em nhé!
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {LEVEL_INFO.map((lvl) => {
            const best = getBestForLevel(lvl.level);
            return (
              <div
                key={lvl.level}
                className="rounded-3xl bg-white border border-slate-200 overflow-hidden flex flex-col justify-between shadow-xs"
              >
                <div>
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    <img
                      src={lvl.imagePath}
                      alt={lvl.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/15 to-transparent flex items-end justify-between p-4">
                      <div className="text-white">
                        <div className="text-xs font-bold opacity-90">{lvl.name}</div>
                        <div className="text-lg font-extrabold leading-tight">{lvl.title}</div>
                      </div>
                      <div className="bg-white/95 rounded-2xl p-1.5 shadow-sm shrink-0">
                        <PunctuationMascot id={lvl.mascotId} size={54} mood="happy" />
                      </div>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <p className="text-sm text-slate-600 leading-relaxed">{lvl.subtitle}</p>
                    <div className="text-xs font-semibold text-slate-500">
                      {best ? (
                        <span className="font-mono-tabular text-slate-700">
                          Đã làm {best.count} lượt · Cao nhất {best.bestAccuracy}% · {'★'.repeat(best.bestStars)}{'☆'.repeat(3 - best.bestStars)}
                        </span>
                      ) : (
                        <span>Chưa thực hiện lượt nào</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => onStartLevel(lvl.level, 'standard')}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-xl ${lvl.accentBg} hover:opacity-95 text-white font-extrabold text-sm py-3 px-4 transition-opacity`}
                  >
                    <span>Bắt đầu {lvl.name.split(':')[0]}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Adaptive Advanced Unlock OR Weak Skills Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weak Skills Focus */}
        <section className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">Những dấu câu em cần luyện thêm</h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Hệ thống tự động tổng hợp từ các bài tập em đã hoàn thành.
              </p>
            </div>
          </div>

          {weakSkills.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-600">
              {sessions.length === 0
                ? 'Em hãy hoàn thành một lượt luyện tập để hệ thống phân tích những dấu câu cần rèn thêm nhé.'
                : 'Tuyệt vời! Hiện tại em đang làm tốt tất cả các dấu câu đã luyện tập.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {weakSkills.map((sk) => {
                const meta = PUNCTUATION_MAP[sk.punctuation];
                if (!meta) return null;
                return (
                  <div
                    key={sk.punctuation}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <PunctuationMascot id={meta.id} size={46} />
                      <div>
                        <div className="font-bold text-slate-900 text-sm">
                          {meta.name} ({meta.symbol})
                        </div>
                        <div className="text-xs text-slate-600 font-mono-tabular">
                          Đúng {sk.correctCount}/{sk.totalAttempts} lần · {sk.accuracy}%
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartSkillFocus(meta.id)}
                      className="rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs px-3.5 py-2 whitespace-nowrap shrink-0"
                    >
                      Luyện ngay
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Adaptive Special Challenge */}
        <section className="rounded-3xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-violet-700 font-extrabold text-sm">
              <Sparkles className="w-5 h-5" />
              <span>Thử thách đặc biệt (Phân hóa nâng cao)</span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">
              {unlockedAdvanced
                ? 'Đã mở khóa: Thử thách Siêu nhân Nâng cao!'
                : 'Đạt từ 80% trở lên trong 2 lượt liên tiếp để mở khóa'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {unlockedAdvanced
                ? 'Em đã hoàn thành xuất sắc 2 lượt liên tiếp từ 80% trở lên! Hãy thử sức với các câu hỏi biên tập đoạn văn và hội thoại nâng cao nhé.'
                : 'Khi em luyện tập chăm chỉ và đạt độ chính xác cao ở hai lượt liên tiếp, hệ thống sẽ tự động mở khóa bộ thử thách đặc biệt.'}
            </p>
          </div>

          <button
            type="button"
            disabled={!unlockedAdvanced}
            onClick={() => onStartLevel(3, 'advanced')}
            className="w-full rounded-xl bg-violet-600 hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-500 text-white font-extrabold text-sm py-3 px-4 transition-colors"
          >
            {unlockedAdvanced ? 'Chinh phục Thử thách Đặc biệt' : 'Chưa mở khóa'}
          </button>
        </section>
      </div>
    </div>
  );
};
