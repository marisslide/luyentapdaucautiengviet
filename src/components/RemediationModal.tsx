import React, { useState } from 'react';
import { BookOpen, CheckCircle2, ArrowRight } from 'lucide-react';
import { PUNCTUATION_MAP } from '../data/curriculum';
import { REMEDIATION_DRILLS } from '../data/questions';
import type { PunctuationId } from '../types/app';
import { playGentleRetrySound, playSuccessSound } from '../utils/sound';
import { PunctuationMascot } from './PunctuationMascot';

interface RemediationModalProps {
  skill: PunctuationId;
  soundEnabled: boolean;
  onComplete: () => void;
}

export const RemediationModal: React.FC<RemediationModalProps> = ({
  skill,
  soundEnabled,
  onComplete,
}) => {
  const meta = PUNCTUATION_MAP[skill];
  const drills = REMEDIATION_DRILLS[skill] ?? [];
  const [step, setStep] = useState<'card' | 'drills' | 'done'>('card');
  const [drillIdx, setDrillIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const currentDrill = drills[drillIdx];

  const handleCheck = (choice: string) => {
    setSelected(choice);
    if (!currentDrill) return;
    if (choice === currentDrill.correctAnswer) {
      setStatus('correct');
      playSuccessSound(soundEnabled);
    } else {
      setStatus('wrong');
      playGentleRetrySound(soundEnabled);
    }
  };

  const handleNextDrill = () => {
    if (drillIdx + 1 < drills.length) {
      setDrillIdx((i) => i + 1);
      setSelected(null);
      setStatus('idle');
    } else {
      setStep('done');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-3xl border border-slate-200 max-w-xl w-full p-6 sm:p-8 shadow-2xl animate-pop-in space-y-5">
        {step === 'card' && (
          <>
            <div className="flex items-center gap-4">
              <PunctuationMascot id={skill} size={86} mood="happy" animate />
              <div>
                <div className="text-xs font-extrabold text-sky-700">
                  GÓC ÔN TẬP NHANH · CỦNG CỐ KIẾN THỨC
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                  Cùng ôn lại {meta.name} ({meta.symbol}) nhé!
                </h3>
              </div>
            </div>

            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 space-y-2.5 text-sm text-slate-800">
              <div className="font-bold flex items-center gap-2 text-sky-900">
                <BookOpen className="w-4 h-4" />
                <span>Ghi nhớ nhanh:</span>
              </div>
              <p>{meta.usageSummary}</p>
              <div className="rounded-xl bg-white border border-sky-200 p-3 font-bold text-slate-900 whitespace-pre-line">
                Ví dụ: {meta.examples[0].sentence}
              </div>
              <p className="text-xs text-slate-600">{meta.examples[0].note}</p>
            </div>

            <button
              type="button"
              onClick={() => setStep('drills')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm py-3.5 px-5"
            >
              <span>Làm {drills.length} bài tập ôn nhẹ</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </>
        )}

        {step === 'drills' && currentDrill && (
          <>
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>Ôn tập {meta.name}</span>
              <span className="font-mono-tabular">
                Bước {drillIdx + 1} / {drills.length}
              </span>
            </div>

            <div className="space-y-3">
              <h4 className="text-base font-extrabold text-slate-900">{currentDrill.prompt}</h4>
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-lg font-bold text-slate-900 whitespace-pre-line">
                {currentDrill.sentence.replace(
                  '___',
                  status === 'correct' ? currentDrill.correctAnswer : '___'
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {currentDrill.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={status === 'correct'}
                  onClick={() => handleCheck(opt)}
                  className={`py-3.5 rounded-xl border text-xl font-black transition-all ${
                    status === 'correct' && opt === currentDrill.correctAnswer
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                      : status === 'wrong' && selected === opt
                      ? 'bg-amber-50 border-amber-400 text-amber-800'
                      : 'bg-white border-slate-300 hover:border-sky-400 text-slate-900'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            {status === 'wrong' && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-sm text-amber-950">
                Chưa đúng rồi! Em nhớ lại công dụng của {meta.name} ({meta.symbol}) và chọn lại nhé!
              </div>
            )}

            {status === 'correct' && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-3">
                <div className="flex items-center gap-2 font-extrabold text-emerald-800 text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Chính xác! Em hiểu bài rồi đấy!</span>
                </div>
                <p className="text-sm text-emerald-950">{currentDrill.explanation}</p>
                <button
                  type="button"
                  onClick={handleNextDrill}
                  className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm py-2.5"
                >
                  {drillIdx + 1 < drills.length ? 'Bài ôn tiếp theo →' : 'Hoàn thành ôn tập →'}
                </button>
              </div>
            )}
          </>
        )}

        {step === 'done' && (
          <div className="text-center space-y-4 py-2">
            <div className="flex justify-center">
              <PunctuationMascot id={skill} size={100} mood="happy" animate />
            </div>
            <h3 className="text-2xl font-black text-slate-900">Tuyệt vời! Em đã nắm vững hơn rồi!</h3>
            <p className="text-sm text-slate-600">
              Bây giờ mình cùng quay lại thử thách chính để ghi thêm nhiều điểm nhé.
            </p>
            <button
              type="button"
              onClick={onComplete}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm py-3.5"
            >
              Quay lại thử thách chính
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
