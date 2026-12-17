import React from 'react';
import { ArrowLeft, Award, Play, Trophy } from 'lucide-react';
import { BADGE_DEFINITIONS, PUNCTUATION_LIST, PUNCTUATION_MAP } from '../data/curriculum';
import type { PunctuationId, StudentProgressSummary } from '../types/app';
import { PunctuationMascot } from './PunctuationMascot';

interface StudentAchievementsProps {
  summary: StudentProgressSummary;
  onStartSkillFocus: (skill: PunctuationId) => void;
  onBack: () => void;
}

export const StudentAchievements: React.FC<StudentAchievementsProps> = ({
  summary,
  onStartSkillFocus,
  onBack,
}) => {
  const { student, sessions, skills, earnedBadgeIds } = summary;
  const visiblePunctuations =
    student.grade === 2
      ? PUNCTUATION_LIST.filter((p) => p.gradeIntroduced === 2)
      : PUNCTUATION_LIST;

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900 mb-1"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            Thành Tích Học Tập của {student.displayName}
          </h1>
          <p className="text-sm text-slate-600">
            Mã học sinh: <span className="font-mono-tabular font-bold">{student.studentCode}</span> · {student.className} · Khối {student.grade}
          </p>
        </div>
      </div>

      {/* Real KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500">Tổng điểm tích lũy</div>
          <div className="text-3xl font-black font-mono-tabular text-sky-700 mt-1">{summary.totalPoints}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500">Bài đã hoàn thành</div>
          <div className="text-3xl font-black font-mono-tabular text-slate-900 mt-1">{summary.totalSessions}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500">Tỷ lệ chính xác TB</div>
          <div className="text-3xl font-black font-mono-tabular text-emerald-700 mt-1">{summary.averageAccuracy}%</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500">Huy hiệu đạt được</div>
          <div className="text-3xl font-black font-mono-tabular text-amber-600 mt-1">
            {earnedBadgeIds.length}/{BADGE_DEFINITIONS.length}
          </div>
        </div>
      </div>

      {/* Badges Section */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          <h2 className="text-xl font-extrabold text-slate-900">Bộ sưu tập Huy hiệu</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {BADGE_DEFINITIONS.map((badge) => {
            const earned = earnedBadgeIds.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-3 transition-all ${
                  earned
                    ? 'bg-white border-amber-300 shadow-xs'
                    : 'bg-slate-50 border-slate-200 opacity-75'
                }`}
              >
                <div className="space-y-2">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center"
                    style={{
                      backgroundColor: earned ? `${badge.accentColor}18` : '#E2E8F0',
                      color: earned ? badge.accentColor : '#64748B',
                    }}
                  >
                    <Award className="w-6 h-6" />
                  </div>
                  <div className="font-extrabold text-slate-900 text-base">{badge.title}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{badge.description}</p>
                </div>

                <div className="pt-2 border-t border-slate-200/70 text-xs font-bold">
                  {earned ? (
                    <span className="text-emerald-700">Đã đạt huy hiệu</span>
                  ) : (
                    <span className="text-slate-500">Điều kiện: {badge.conditionText}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Per-Punctuation Mastery */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">
          Mức độ thành thạo từng dấu câu
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visiblePunctuations.map((meta) => {
            const stat = skills.find((s) => s.punctuation === meta.id);
            return (
              <div
                key={meta.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <PunctuationMascot id={meta.id} size={52} />
                  <div>
                    <div className="font-extrabold text-slate-900 text-sm">
                      {meta.name} ({meta.symbol})
                    </div>
                    <div className="text-xs text-slate-500 font-mono-tabular">
                      {stat
                        ? `Đúng ${stat.correctCount}/${stat.totalAttempts} · ${stat.accuracy}%`
                        : 'Chưa luyện tập'}
                    </div>
                  </div>
                </div>

                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${stat ? stat.accuracy : 0}%`,
                      backgroundColor: meta.colorHex,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-600">
                    {stat ? stat.masteryLevel : 'chưa luyện'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartSkillFocus(meta.id)}
                    className="inline-flex items-center gap-1 font-extrabold text-sky-700 hover:text-sky-900"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Luyện thêm</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Session History */}
      <section className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">Lịch sử các lượt đã hoàn thành</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-slate-600 py-4">
            Chưa có lượt luyện tập nào được hoàn thành. Em hãy thử sức với Cấp độ 1 nhé!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                  <th className="py-3 pr-4">Thời gian</th>
                  <th className="py-3 pr-4">Cấp độ</th>
                  <th className="py-3 pr-4 text-right">Câu đúng</th>
                  <th className="py-3 pr-4 text-right">Điểm số</th>
                  <th className="py-3 pr-4 text-right">Tỷ lệ</th>
                  <th className="py-3">Cần ôn thêm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...sessions].reverse().map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-mono-tabular text-xs text-slate-600">
                      {new Date(s.endedAt).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3 pr-4 font-bold text-slate-900">
                      Cấp độ {s.level} · Lớp {s.grade}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono-tabular">
                      {s.correctCount}/{s.totalQuestions}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono-tabular font-bold text-sky-700">
                      {s.totalScore}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono-tabular font-bold text-emerald-700">
                      {s.accuracy}%
                    </td>
                    <td className="py-3 text-xs text-slate-600">
                      {s.weakSkills.length > 0
                        ? s.weakSkills.map((sk) => PUNCTUATION_MAP[sk]?.shortName).join(', ')
                        : 'Hoàn hảo'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
