import React, { useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Play, X } from 'lucide-react';
import { PUNCTUATION_LIST } from '../data/curriculum';
import type { GradeLevel, PunctuationId, PunctuationMeta } from '../types/app';
import { PunctuationMascot } from './PunctuationMascot';

interface KnowledgeLibraryProps {
  initialGrade: GradeLevel;
  onPracticeSkill?: (skill: PunctuationId, grade: GradeLevel) => void;
  onBack: () => void;
}

export const KnowledgeLibrary: React.FC<KnowledgeLibraryProps> = ({
  initialGrade,
  onPracticeSkill,
  onBack,
}) => {
  const [grade, setGrade] = useState<GradeLevel>(initialGrade);
  const [selectedItem, setSelectedItem] = useState<PunctuationMeta | null>(null);

  const visibleItems =
    grade === 2
      ? PUNCTUATION_LIST.filter((p) => p.gradeIntroduced === 2)
      : PUNCTUATION_LIST;

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900 mb-1"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            Kho Kiến Thức Dấu Câu
          </h1>
          <p className="text-sm text-slate-600">
            Nhấn vào từng thẻ dấu câu để xem hướng dẫn chi tiết và nhiều ví dụ dễ hiểu.
          </p>
        </div>

        {/* Grade Switcher */}
        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl self-start sm:self-auto">
          {([2, 3] as GradeLevel[]).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGrade(g)}
              className={`px-4 py-2 rounded-lg text-sm font-extrabold transition-all whitespace-nowrap shrink-0 ${
                grade === g
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kiến thức Lớp {g}
            </button>
          ))}
        </div>
      </div>

      {grade === 3 && (
        <div className="rounded-2xl bg-violet-50 border border-violet-200 px-5 py-3.5 text-sm text-violet-950">
          <strong>Lưu ý Lớp 3:</strong> Bên cạnh 3 dấu câu mới (<strong>hai chấm</strong>, <strong>gạch ngang</strong>, <strong>ngoặc kép</strong>), các em tiếp tục luyện tập nâng cao 4 dấu câu đã học ở Lớp 2 trong câu dài và hội thoại.
        </div>
      )}

      {/* Flashcards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {visibleItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelectedItem(item)}
            className="group text-left rounded-3xl bg-white border border-slate-200 hover:border-sky-300 hover:-translate-y-1 p-6 transition-all flex flex-col justify-between gap-5 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <div className="space-y-4">
              {/* Header row: Giant Symbol + Mascot */}
              <div className="flex items-center justify-between gap-2">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-4xl font-black border"
                  style={{
                    color: item.colorHex,
                    backgroundColor: `${item.colorHex}12`,
                    borderColor: `${item.colorHex}30`,
                  }}
                >
                  {item.symbol}
                </div>
                <PunctuationMascot id={item.id} size={78} mood="happy" />
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-500">
                  {item.gradeIntroduced === 2 ? 'Kiến thức Lớp 2 & 3' : 'Mở rộng Lớp 3'} · {item.roleTitle}
                </div>
                <h2 className="text-xl font-extrabold text-slate-900 mt-1">{item.name}</h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.usageSummary}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="text-xs font-bold text-slate-500">Ví dụ minh họa:</div>
              <p className="text-sm font-semibold text-slate-900 bg-slate-50 rounded-xl p-3 border border-slate-200/80 whitespace-pre-line">
                {item.examples[0].sentence}
              </p>
              <div className="text-xs font-bold text-sky-600 group-hover:underline pt-1">
                Nhấn để xem chi tiết →
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Detailed Explanation Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-xl animate-pop-in space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-4">
                <PunctuationMascot id={selectedItem.id} size={84} mood="happy" animate />
                <div>
                  <div className="text-xs font-bold text-slate-500">
                    {selectedItem.roleTitle} · Ký hiệu ({selectedItem.symbol})
                  </div>
                  <h3 className="text-2xl font-black text-slate-900">{selectedItem.name}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
                aria-label="Đóng cửa sổ"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 mb-2">
                  <BookOpen className="w-4 h-4 text-sky-600" />
                  <span>Công dụng &amp; Cách dùng</span>
                </h4>
                <p className="text-sm text-slate-700 font-medium mb-3">{selectedItem.usageSummary}</p>
                <ul className="space-y-2">
                  {selectedItem.detailedGuide.map((line, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-sm font-extrabold text-slate-900 mb-2">Ví dụ minh họa</h4>
                <div className="space-y-2">
                  {selectedItem.examples.map((ex, i) => (
                    <div key={i} className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                      <div className="font-bold text-slate-900 whitespace-pre-line">{ex.sentence}</div>
                      <div className="text-xs text-slate-600 mt-1">{ex.note}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-sm text-amber-950">
                <strong>Lưu ý lỗi thường gặp:</strong> {selectedItem.commonMistake}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm px-5 py-2.5"
              >
                Đóng lại
              </button>
              {onPracticeSkill && (
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedItem.id;
                    setSelectedItem(null);
                    onPracticeSkill(target, grade);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm px-5 py-2.5"
                >
                  <Play className="w-4 h-4" />
                  <span>Luyện tập ngay dấu này</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
