import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  Home,
  Lightbulb,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { LEVEL_INFO, PUNCTUATION_MAP } from '../data/curriculum';
import type {
  GradeLevel,
  LearningSessionRecord,
  PracticeLevel,
  PunctuationId,
  Question,
  StudentProgressSummary,
} from '../types/app';
import { submitCompletedSession } from '../utils/api';
import { playCelebrationFanfare, playGentleRetrySound, playSuccessSound } from '../utils/sound';
import { PunctuationMascot } from './PunctuationMascot';
import { RemediationModal } from './RemediationModal';

interface PracticeArenaProps {
  grade: GradeLevel;
  level: PracticeLevel;
  mode: 'standard' | 'skill_focus' | 'advanced';
  focusSkill?: PunctuationId;
  allQuestions: Question[];
  studentToken: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSessionSaved: (summary: StudentProgressSummary) => void;
  onExitHome: () => void;
  onNextLevel: (nextLevel: PracticeLevel) => void;
}

interface AnswerLogItem {
  questionId: string;
  punctuationSkill: PunctuationId;
  selectedAnswer: string;
  isCorrect: boolean;
  attempts: number;
  usedHint: boolean;
  pointsEarned: number;
  durationSec: number;
  answeredAt: string;
}

export const PracticeArena: React.FC<PracticeArenaProps> = ({
  grade,
  level,
  mode,
  focusSkill,
  allQuestions,
  studentToken,
  soundEnabled,
  onToggleSound,
  onSessionSaved,
  onExitHome,
  onNextLevel,
}) => {
  // Build deterministic question deck for this session
  const sessionQuestions = useMemo(() => {
    const gradePool = allQuestions.filter((q) => q.grade === grade);
    if (mode === 'skill_focus' && focusSkill) {
      const skillMatches = gradePool.filter((q) => q.punctuationSkill === focusSkill);
      return (skillMatches.length >= 4 ? skillMatches : gradePool).slice(0, 10);
    }
    if (mode === 'advanced') {
      const hardPool = gradePool.filter((q) => q.difficulty === 'hard' || q.isAdvancedBonus || q.level === 3);
      return hardPool.slice(0, 10);
    }
    const levelPool = gradePool.filter((q) => q.level === level);
    return levelPool.slice(0, 12);
  }, [allQuestions, grade, level, mode, focusSkill]);

  const sessionIdRef = useRef<string>(`ses-${crypto.randomUUID()}`);
  const startedAtRef = useRef<string>(new Date().toISOString());
  const sessionStartMsRef = useRef<number>(Date.now());
  const questionStartMsRef = useRef<number>(Date.now());

  const [index, setIndex] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [logs, setLogs] = useState<AnswerLogItem[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [showHintBox, setShowHintBox] = useState(false);
  const [feedback, setFeedback] = useState<'idle' | 'retry' | 'correct' | 'exhausted'>('idle');
  const [lastPoints, setLastPoints] = useState(0);

  // Interactive exercise states
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [pairMapping, setPairMapping] = useState<Record<string, string>>({});
  const [activePairId, setActivePairId] = useState<string | null>(null);
  const [blankAnswers, setBlankAnswers] = useState<Record<string, string>>({});
  const [activeBlankIdx, setActiveBlankIdx] = useState<number>(0);
  const [orderedIndices, setOrderedIndices] = useState<number[]>([]);
  const [editorFixes, setEditorFixes] = useState<Record<string, string>>({});
  const [activeEditorId, setActiveEditorId] = useState<string | null>(null);

  // Adaptive consecutive wrong tracker per skill
  const [consecutiveWrong, setConsecutiveWrong] = useState<Record<string, number>>({});
  const [remediationSkill, setRemediationSkill] = useState<PunctuationId | null>(null);

  // Completion state
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [completedSession, setCompletedSession] = useState<LearningSessionRecord | null>(null);

  const currentQ = sessionQuestions[index];
  const levelMeta = LEVEL_INFO.find((l) => l.level === level) ?? LEVEL_INFO[0];
  const shuffledUsages = useMemo(() => {
    if (!currentQ?.pairs) return [];
    return [...currentQ.pairs].sort((a, b) => a.usage.localeCompare(b.usage));
  }, [currentQ]);

  const resetQuestionInputs = () => {
    setAttempts(0);
    setUsedHint(false);
    setShowHintBox(false);
    setFeedback('idle');
    setLastPoints(0);
    setSelectedOption('');
    setPairMapping({});
    setActivePairId(null);
    setBlankAnswers({});
    setActiveBlankIdx(0);
    setOrderedIndices([]);
    setEditorFixes({});
    setActiveEditorId(null);
    questionStartMsRef.current = Date.now();
  };

  const evaluateAnswer = (): { isCorrect: boolean; formattedAnswer: string } => {
    if (!currentQ) return { isCorrect: false, formattedAnswer: '' };

    if (currentQ.exerciseType === 'match_pair' && currentQ.pairs) {
      const allCorrect = currentQ.pairs.every((p) => pairMapping[p.id] === p.usage);
      const summaryStr = currentQ.pairs.map((p) => `${p.id}:${pairMapping[p.id] ?? ''}`).join('|');
      return { isCorrect: allCorrect, formattedAnswer: summaryStr };
    }

    if (
      (currentQ.exerciseType === 'multi_blank' ||
        currentQ.exerciseType === 'dialogue_fill' ||
        currentQ.exerciseType === 'complete_paragraph' ||
        currentQ.exerciseType === 'complete_dialogue') &&
      currentQ.blanks
    ) {
      const allCorrect = currentQ.blanks.every((b) => {
        const chosen = blankAnswers[b.id] ?? '';
        if (b.acceptedAnswers && b.acceptedAnswers.length > 0) {
          return b.acceptedAnswers.includes(chosen);
        }
        return chosen === b.correctAnswer;
      });
      const summaryStr = currentQ.blanks.map((b) => blankAnswers[b.id] ?? '').join('|');
      return { isCorrect: allCorrect, formattedAnswer: summaryStr };
    }

    if (currentQ.exerciseType === 'order_sentence' && currentQ.tokens) {
      const sentence = orderedIndices.map((idx) => currentQ.tokens![idx]).join(' ');
      const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();
      return {
        isCorrect: normalize(sentence) === normalize(currentQ.correctAnswer),
        formattedAnswer: sentence,
      };
    }

    if (currentQ.exerciseType === 'editor_challenge' && currentQ.editorSegments) {
      const errorSegs = currentQ.editorSegments.filter((seg) => seg.isError);
      const allCorrect = errorSegs.every((seg) => editorFixes[seg.id] === seg.correctMark);
      const summaryStr = errorSegs.map((seg) => `${seg.id}:${editorFixes[seg.id] ?? ''}`).join('|');
      return { isCorrect: allCorrect, formattedAnswer: summaryStr };
    }

    const accepted = currentQ.acceptedAnswers ?? [currentQ.correctAnswer];
    return {
      isCorrect: accepted.includes(selectedOption),
      formattedAnswer: selectedOption,
    };
  };

  const canSubmitCurrent = (): boolean => {
    if (!currentQ) return false;
    if (currentQ.exerciseType === 'match_pair' && currentQ.pairs) {
      return currentQ.pairs.every((p) => Boolean(pairMapping[p.id]));
    }
    if (currentQ.blanks) {
      return currentQ.blanks.every((b) => Boolean(blankAnswers[b.id]));
    }
    if (currentQ.exerciseType === 'order_sentence' && currentQ.tokens) {
      return orderedIndices.length === currentQ.tokens.length;
    }
    if (currentQ.exerciseType === 'editor_challenge' && currentQ.editorSegments) {
      const errorSegs = currentQ.editorSegments.filter((s) => s.isError);
      return errorSegs.every((s) => Boolean(editorFixes[s.id]));
    }
    return Boolean(selectedOption);
  };

  const handleSubmitAnswer = () => {
    if (!currentQ || feedback === 'correct' || feedback === 'exhausted') return;
    const nextAttempt = attempts + 1;
    setAttempts(nextAttempt);

    const { isCorrect, formattedAnswer } = evaluateAnswer();
    const qDuration = Math.max(1, Math.round((Date.now() - questionStartMsRef.current) / 1000));

    if (isCorrect) {
      const pts = usedHint || nextAttempt > 1 ? 5 : 10;
      setTotalScore((prev) => prev + pts);
      setLastPoints(pts);
      setFeedback('correct');
      playSuccessSound(soundEnabled);

      // Reset consecutive error streak for this skill
      setConsecutiveWrong((prev) => ({ ...prev, [currentQ.punctuationSkill]: 0 }));

      setLogs((prev) => [
        ...prev,
        {
          questionId: currentQ.id,
          punctuationSkill: currentQ.punctuationSkill,
          selectedAnswer: formattedAnswer,
          isCorrect: true,
          attempts: nextAttempt,
          usedHint,
          pointsEarned: pts,
          durationSec: qDuration,
          answeredAt: new Date().toISOString(),
        },
      ]);
      return;
    }

    // Wrong answer
    playGentleRetrySound(soundEnabled);

    if (nextAttempt < 2) {
      // Allow retry without revealing the answer
      setFeedback('retry');
      return;
    }

    // Out of attempts (2nd wrong try): 0 points, reveal explanation, track consecutive wrong
    setLastPoints(0);
    setFeedback('exhausted');

    const prevStreak = consecutiveWrong[currentQ.punctuationSkill] ?? 0;
    const nextStreak = prevStreak + 1;
    setConsecutiveWrong((prev) => ({ ...prev, [currentQ.punctuationSkill]: nextStreak }));

    setLogs((prev) => [
      ...prev,
      {
        questionId: currentQ.id,
        punctuationSkill: currentQ.punctuationSkill,
        selectedAnswer: formattedAnswer,
        isCorrect: false,
        attempts: nextAttempt,
        usedHint,
        pointsEarned: 0,
        durationSec: qDuration,
        answeredAt: new Date().toISOString(),
      },
    ]);
  };

  const handleRetryClick = () => {
    setFeedback('idle');
    setSelectedOption('');
  };

  const finalizeSession = async (finalLogs: AnswerLogItem[]) => {
    if (submitting || completedSession) return;
    setSubmitting(true);
    setSaveError('');
    const totalDuration = Math.max(1, Math.round((Date.now() - sessionStartMsRef.current) / 1000));
    try {
      const res = await submitCompletedSession(studentToken, {
        id: sessionIdRef.current,
        grade,
        level,
        mode,
        focusSkill,
        startedAt: startedAtRef.current,
        durationSec: totalDuration,
        answers: finalLogs,
      });
      setCompletedSession(res.session);
      onSessionSaved(res.summary);
      playCelebrationFanfare(soundEnabled);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Lỗi khi lưu kết quả.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextQuestion = () => {
    // Trigger adaptive remediation if student missed 2 consecutive questions of same skill
    if (
      currentQ &&
      feedback === 'exhausted' &&
      (consecutiveWrong[currentQ.punctuationSkill] ?? 0) >= 2
    ) {
      setConsecutiveWrong((prev) => ({ ...prev, [currentQ.punctuationSkill]: 0 }));
      setRemediationSkill(currentQ.punctuationSkill);
      return;
    }

    if (index + 1 < sessionQuestions.length) {
      setIndex((i) => i + 1);
      resetQuestionInputs();
    } else {
      finalizeSession(logs);
    }
  };

  const handleRemediationDone = () => {
    setRemediationSkill(null);
    if (index + 1 < sessionQuestions.length) {
      setIndex((i) => i + 1);
      resetQuestionInputs();
    } else {
      finalizeSession(logs);
    }
  };

  const handleRestartSession = () => {
    sessionIdRef.current = `ses-${crypto.randomUUID()}`;
    startedAtRef.current = new Date().toISOString();
    sessionStartMsRef.current = Date.now();
    setIndex(0);
    setTotalScore(0);
    setLogs([]);
    setCompletedSession(null);
    setSaveError('');
    setConsecutiveWrong({});
    resetQuestionInputs();
  };

  // =========================================================================
  // RENDER: COMPLETION SUMMARY SCREEN (SECTION VIII)
  // =========================================================================
  if (completedSession) {
    const wrongCount = completedSession.totalQuestions - completedSession.correctCount;
    const goodSkills = Array.from(
      new Set(completedSession.answers.filter((a) => a.isCorrect).map((a) => a.punctuationSkill))
    ).filter((sk) => !completedSession.weakSkills.includes(sk));

    return (
      <div className="max-w-3xl mx-auto py-4 space-y-6 animate-pop-in">
        <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6 sm:p-10 text-center space-y-6">
          <div className="flex justify-center">
            <PunctuationMascot
              id={completedSession.accuracy >= 70 ? 'exclamation' : 'period'}
              size={112}
              mood="happy"
              animate
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-center gap-1.5 text-amber-500">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-9 h-9 ${
                    s <= completedSession.earnedStars ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                  }`}
                />
              ))}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              {completedSession.accuracy >= 80
                ? 'Chúc mừng em! Em hoàn thành xuất sắc!'
                : 'Hoan hô! Em đã hoàn thành lượt luyện tập!'}
            </h1>
            <p className="text-sm text-slate-600">
              Kết quả đã được lưu vào hồ sơ học tập của em.
            </p>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-left">
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3.5">
              <div className="text-xs text-sky-800 font-semibold">Tổng điểm</div>
              <div className="text-2xl font-black font-mono-tabular text-sky-700 mt-1">
                {completedSession.totalScore}
              </div>
            </div>
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5">
              <div className="text-xs text-emerald-800 font-semibold">Số câu đúng</div>
              <div className="text-2xl font-black font-mono-tabular text-emerald-700 mt-1">
                {completedSession.correctCount}/{completedSession.totalQuestions}
              </div>
            </div>
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5">
              <div className="text-xs text-rose-800 font-semibold">Chưa đúng</div>
              <div className="text-2xl font-black font-mono-tabular text-rose-700 mt-1">
                {wrongCount}
              </div>
            </div>
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5">
              <div className="text-xs text-amber-800 font-semibold">Tỷ lệ đúng</div>
              <div className="text-2xl font-black font-mono-tabular text-amber-700 mt-1">
                {completedSession.accuracy}%
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 col-span-2 sm:col-span-1">
              <div className="text-xs text-slate-600 font-semibold">Thời gian</div>
              <div className="text-2xl font-black font-mono-tabular text-slate-900 mt-1">
                {completedSession.durationSec}s
              </div>
            </div>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-1.5">
              <div className="text-sm font-extrabold text-emerald-900">Nội dung đã làm tốt</div>
              <p className="text-sm text-emerald-800">
                {goodSkills.length > 0
                  ? goodSkills.map((sk) => PUNCTUATION_MAP[sk]?.name).join(', ')
                  : 'Em đã nỗ lực hoàn thành toàn bộ bài luyện tập.'}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-1.5">
              <div className="text-sm font-extrabold text-amber-900">Dấu câu cần luyện thêm</div>
              <p className="text-sm text-amber-900">
                {completedSession.weakSkills.length > 0
                  ? completedSession.weakSkills.map((sk) => PUNCTUATION_MAP[sk]?.name).join(', ')
                  : 'Không có lỗi nào! Em làm rất chắc chắn.'}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <button
              type="button"
              onClick={handleRestartSession}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-extrabold text-sm py-3.5 px-4"
            >
              <RotateCcw className="w-4 h-4" />
              <span>LUYỆN TẬP LẠI</span>
            </button>

            <button
              type="button"
              onClick={() => onNextLevel(level < 3 ? ((level + 1) as PracticeLevel) : 3)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm py-3.5 px-4"
            >
              <span>{level < 3 ? 'THỬ THÁCH TIẾP THEO' : 'ÔN LẠI CẤP ĐỘ 3'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onExitHome}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm py-3.5 px-4"
            >
              <Home className="w-4 h-4" />
              <span>QUAY VỀ TRANG CHỦ</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQ) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-white border border-slate-200 p-8 text-center space-y-4">
        <p className="text-slate-700 font-semibold">Không tìm thấy câu hỏi phù hợp cho bộ lọc này.</p>
        <button
          type="button"
          onClick={onExitHome}
          className="rounded-xl bg-sky-600 text-white font-bold px-5 py-2.5 text-sm"
        >
          Quay về
        </button>
      </div>
    );
  }

  const progressPercent = Math.round(((index + (feedback === 'correct' || feedback === 'exhausted' ? 1 : 0)) / sessionQuestions.length) * 100);

  const renderInlineBlanks = () => {
    if (!currentQ.blanks) return null;
    const parts = currentQ.content.split(/(\[\d+\])/g);
    return (
      <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-base sm:text-lg font-semibold text-slate-900 leading-loose whitespace-pre-line">
        {parts.map((part, idx) => {
          const match = part.match(/^\[(\d+)\]$/);
          if (!match) return <span key={idx}>{part}</span>;
          const blankId = match[1];
          const blankIndex = currentQ.blanks!.findIndex((b) => b.id === blankId);
          const chosen = blankAnswers[blankId];
          const isActive = blankIndex === activeBlankIdx;
          return (
            <button
              key={idx}
              type="button"
              disabled={feedback === 'correct' || feedback === 'exhausted'}
              onClick={() => setActiveBlankIdx(blankIndex)}
              className={`inline-flex items-center justify-center min-w-[44px] h-9 mx-1 px-2.5 rounded-lg border-2 font-black text-lg align-middle transition-all ${
                chosen
                  ? 'bg-sky-600 border-sky-600 text-white'
                  : isActive
                  ? 'bg-amber-50 border-amber-500 text-amber-800'
                  : 'bg-white border-slate-300 text-slate-500 hover:border-sky-400'
              }`}
            >
              {chosen || `[${blankId}]`}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto pb-12 space-y-5">
      {/* Top Workspace Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 px-4 py-3">
        <button
          type="button"
          onClick={onExitHome}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Thoát bài tập</span>
        </button>

        <div className="text-sm font-extrabold text-slate-800 text-center">
          Lớp {grade} · {mode === 'skill_focus' && focusSkill ? `Ôn ${PUNCTUATION_MAP[focusSkill].name}` : levelMeta.title}
        </div>

        <div className="flex items-center gap-3">
          <div className="text-sm font-black font-mono-tabular text-sky-700">
            {totalScore} điểm
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700"
            aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-sky-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            <span>{soundEnabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
        <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-700">
          <span className="font-mono-tabular">
            Câu {index + 1}/{sessionQuestions.length} – Đã hoàn thành {progressPercent}%
          </span>
          <span className="text-slate-500">
            Kỹ năng: {PUNCTUATION_MAP[currentQ.punctuationSkill]?.name}
          </span>
        </div>
        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-600 rounded-full transition-all duration-300"
            style={{ width: `${Math.max(5, progressPercent)}%` }}
          />
        </div>
      </div>

      {/* Question Stage */}
      <div className="rounded-3xl bg-white border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">{currentQ.prompt}</h2>
            {currentQ.exerciseType !== 'multi_blank' &&
              currentQ.exerciseType !== 'dialogue_fill' &&
              currentQ.exerciseType !== 'complete_paragraph' &&
              currentQ.exerciseType !== 'complete_dialogue' && (
                <p className="text-base sm:text-lg text-slate-700 whitespace-pre-line font-medium">
                  {currentQ.content}
                </p>
              )}
          </div>
          <div className="hidden sm:block shrink-0">
            <PunctuationMascot
              id={currentQ.punctuationSkill}
              size={76}
              mood={feedback === 'correct' ? 'happy' : 'curious'}
            />
          </div>
        </div>

        {/* Highlight Symbol (Identify Type) */}
        {currentQ.highlightSymbol && (
          <div className="flex justify-center py-2">
            <div className="w-32 h-32 rounded-3xl bg-sky-50 border-2 border-sky-200 flex items-center justify-center text-6xl font-black text-sky-700 shadow-xs">
              {currentQ.highlightSymbol}
            </div>
          </div>
        )}

        {/* EXERCISE UI 1: Standard Multiple Choice / Fill Blank / Detective / Fix Error */}
        {currentQ.options && currentQ.options.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentQ.options.map((opt, i) => {
              const isSelected = selectedOption === opt;
              const isRightReveal =
                (feedback === 'correct' || feedback === 'exhausted') &&
                (currentQ.acceptedAnswers ?? [currentQ.correctAnswer]).includes(opt);
              const isWrongSelected = feedback === 'retry' && isSelected;

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={feedback === 'correct' || feedback === 'exhausted'}
                  onClick={() => {
                    if (feedback === 'retry') setFeedback('idle');
                    setSelectedOption(opt);
                  }}
                  className={`text-left rounded-2xl border-2 p-4 sm:p-5 transition-all flex items-start gap-3 min-h-[56px] ${
                    isRightReveal
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                      : isWrongSelected
                      ? 'bg-amber-50 border-amber-400 text-amber-950'
                      : isSelected
                      ? 'bg-sky-50 border-sky-600 text-sky-950'
                      : 'bg-white border-slate-200 hover:border-sky-300 text-slate-900'
                  }`}
                >
                  <span className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 text-xs font-extrabold text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="text-base sm:text-lg font-bold whitespace-pre-line">{opt}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* EXERCISE UI 2: Match Pair (Drag & Drop + Tap-to-Pair) */}
        {currentQ.exerciseType === 'match_pair' && currentQ.pairs && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-500">1. Chọn hoặc kéo dấu câu:</div>
              {currentQ.pairs.map((p) => {
                const isActive = activePairId === p.id;
                const pairedUsage = pairMapping[p.id];
                return (
                  <button
                    key={p.id}
                    type="button"
                    draggable={feedback !== 'correct' && feedback !== 'exhausted'}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', p.id);
                      setActivePairId(p.id);
                    }}
                    onClick={() => setActivePairId(p.id)}
                    className={`w-full rounded-2xl border-2 p-4 text-left flex items-center justify-between gap-3 transition-all ${
                      isActive
                        ? 'border-sky-600 bg-sky-50'
                        : pairedUsage
                        ? 'border-emerald-300 bg-emerald-50/50'
                        : 'border-slate-200 bg-white hover:border-sky-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-2xl font-black text-slate-900">
                        {p.symbol}
                      </span>
                      <span className="font-extrabold text-slate-900">{p.label}</span>
                    </div>
                    {pairedUsage && (
                      <span className="text-xs font-bold text-emerald-800 truncate max-w-[140px]">
                        → {pairedUsage}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-500">2. Thả hoặc chạm vào công dụng đúng:</div>
              {shuffledUsages.map((target) => {
                const assignedPair = currentQ.pairs!.find((p) => pairMapping[p.id] === target.usage);
                return (
                  <button
                    key={target.id}
                    type="button"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const droppedId = e.dataTransfer.getData('text/plain') || activePairId;
                      if (droppedId) {
                        setPairMapping((prev) => ({ ...prev, [droppedId]: target.usage }));
                        setActivePairId(null);
                      }
                    }}
                    onClick={() => {
                      if (activePairId) {
                        setPairMapping((prev) => ({ ...prev, [activePairId]: target.usage }));
                        setActivePairId(null);
                      }
                    }}
                    className={`w-full rounded-2xl border-2 p-4 text-left min-h-[68px] flex items-center justify-between gap-2 transition-all ${
                      assignedPair
                        ? 'border-sky-400 bg-sky-50 text-sky-950'
                        : activePairId
                        ? 'border-dashed border-sky-400 bg-sky-50/30 hover:bg-sky-50'
                        : 'border-slate-200 bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span className="font-bold text-sm sm:text-base">{target.usage}</span>
                    {assignedPair && (
                      <span className="font-black text-lg text-sky-700 shrink-0">
                        {assignedPair.symbol}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* EXERCISE UI 3: Multi-Blank / Paragraph / Dialogue Fill */}
        {currentQ.blanks && currentQ.blanks.length > 0 && (
          <div className="space-y-4">
            {renderInlineBlanks()}

            {currentQ.blanks[activeBlankIdx] && (
              <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-4 space-y-3">
                <div className="text-sm font-extrabold text-sky-950">
                  Chọn dấu câu cho ô trống [{currentQ.blanks[activeBlankIdx].id}]:
                </div>
                <div className="flex flex-wrap gap-3">
                  {currentQ.blanks[activeBlankIdx].choices.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      disabled={feedback === 'correct' || feedback === 'exhausted'}
                      onClick={() => {
                        const blankId = currentQ.blanks![activeBlankIdx].id;
                        setBlankAnswers((prev) => ({ ...prev, [blankId]: ch }));
                        if (activeBlankIdx + 1 < currentQ.blanks!.length) {
                          setActiveBlankIdx(activeBlankIdx + 1);
                        }
                      }}
                      className={`min-w-[60px] h-12 px-4 rounded-xl border-2 text-2xl font-black transition-all ${
                        blankAnswers[currentQ.blanks![activeBlankIdx].id] === ch
                          ? 'bg-sky-600 border-sky-600 text-white'
                          : 'bg-white border-slate-300 hover:border-sky-500 text-slate-900'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* EXERCISE UI 4: Order Sentence */}
        {currentQ.exerciseType === 'order_sentence' && currentQ.tokens && (
          <div className="space-y-4">
            <div className="min-h-[74px] rounded-2xl bg-slate-50 border-2 border-dashed border-slate-300 p-4 flex flex-wrap items-center gap-2">
              {orderedIndices.length === 0 ? (
                <span className="text-sm text-slate-400 font-medium">
                  Chạm vào các thẻ bên dưới theo thứ tự để xếp thành câu...
                </span>
              ) : (
                orderedIndices.map((tokenIdx, pos) => (
                  <button
                    key={`${tokenIdx}-${pos}`}
                    type="button"
                    disabled={feedback === 'correct' || feedback === 'exhausted'}
                    onClick={() =>
                      setOrderedIndices((prev) => prev.filter((_, p) => p !== pos))
                    }
                    className="rounded-xl bg-sky-600 text-white font-bold text-base px-3.5 py-2 shadow-xs hover:bg-sky-700"
                  >
                    {currentQ.tokens![tokenIdx]}
                  </button>
                ))
              )}
            </div>

            <div className="flex flex-wrap gap-2.5">
              {currentQ.tokens.map((tok, i) => {
                const used = orderedIndices.includes(i);
                return (
                  <button
                    key={`${tok}-${i}`}
                    type="button"
                    disabled={used || feedback === 'correct' || feedback === 'exhausted'}
                    onClick={() => setOrderedIndices((prev) => [...prev, i])}
                    className={`rounded-xl border-2 font-bold text-base px-4 py-2.5 transition-all ${
                      used
                        ? 'opacity-30 bg-slate-100 border-slate-200 text-slate-400'
                        : 'bg-white border-slate-300 hover:border-sky-500 text-slate-900'
                    }`}
                  >
                    {tok}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* EXERCISE UI 5: Editor Challenge (Find & fix multiple punctuation errors) */}
        {currentQ.exerciseType === 'editor_challenge' && currentQ.editorSegments && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-base sm:text-lg font-medium text-slate-900 leading-loose whitespace-pre-line">
              {currentQ.editorSegments.map((seg) => {
                if (!seg.isError) return <span key={seg.id}>{seg.text}</span>;
                const chosen = editorFixes[seg.id];
                const isActive = activeEditorId === seg.id;
                const isDone = feedback === 'correct' || feedback === 'exhausted';
                return (
                  <button
                    key={seg.id}
                    type="button"
                    disabled={isDone}
                    onClick={() => setActiveEditorId(seg.id)}
                    className={`inline-flex items-center justify-center min-w-[36px] h-9 mx-1 px-2.5 rounded-lg border-2 font-black text-lg align-middle transition-all ${
                      isDone
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : chosen
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : isActive
                        ? 'bg-amber-100 border-amber-500 text-amber-900'
                        : 'bg-rose-100 border-rose-400 text-rose-800 hover:bg-rose-200'
                    }`}
                    title="Chạm để sửa dấu câu này"
                  >
                    {isDone ? seg.correctMark : chosen || seg.text}
                  </button>
                );
              })}
            </div>

            {activeEditorId && feedback !== 'correct' && feedback !== 'exhausted' && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2.5">
                <div className="text-sm font-extrabold text-amber-950">
                  Chọn dấu câu đúng để thay thế cho vị trí đang chọn:
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {['.', ',', '?', '!', ':', '–', '“', '”'].map((mark) => (
                    <button
                      key={mark}
                      type="button"
                      onClick={() => {
                        setEditorFixes((prev) => ({ ...prev, [activeEditorId]: mark }));
                        const nextUnfixed = currentQ.editorSegments!.find(
                          (s) => s.isError && s.id !== activeEditorId && !editorFixes[s.id]
                        );
                        setActiveEditorId(nextUnfixed ? nextUnfixed.id : null);
                      }}
                      className={`min-w-[52px] h-11 px-3 rounded-xl border-2 text-xl font-black transition-all ${
                        editorFixes[activeEditorId] === mark
                          ? 'bg-sky-600 border-sky-600 text-white'
                          : 'bg-white border-slate-300 hover:border-sky-500 text-slate-900'
                      }`}
                    >
                      {mark}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!activeEditorId && feedback !== 'correct' && feedback !== 'exhausted' && (
              <p className="text-xs font-semibold text-slate-500">
                Mẹo: Em hãy chạm vào từng ô dấu câu màu đỏ trong đoạn văn để sửa lại cho đúng nhé.
              </p>
            )}

            {(feedback === 'correct' || feedback === 'exhausted') && (
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
                <div className="text-sm font-extrabold text-slate-900">Giải thích từng lỗi trong đoạn văn:</div>
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {currentQ.editorSegments
                    .filter((s) => s.isError)
                    .map((s) => (
                      <li key={s.id}>
                        <strong className="text-rose-700">{s.wrongMark}</strong> →{' '}
                        <strong className="text-emerald-700">{s.correctMark}</strong>: {s.explanation}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Hint Box */}
        {showHintBox && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-sm text-amber-950 animate-pop-in">
            <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Gợi ý cho em:</strong> {currentQ.hint}
            </div>
          </div>
        )}

        {/* Feedback Banners */}
        {feedback === 'retry' && (
          <div className="rounded-2xl bg-amber-50 border border-amber-300 p-5 space-y-3 animate-pop-in">
            <div className="flex items-center gap-2 font-extrabold text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <span>Chưa chính xác rồi! Em hãy thử lại nhé!</span>
            </div>
            <p className="text-sm text-amber-950">
              Gợi ý nhỏ: Em nhớ lại công dụng của <strong>{PUNCTUATION_MAP[currentQ.punctuationSkill]?.name}</strong> (
              {PUNCTUATION_MAP[currentQ.punctuationSkill]?.usageSummary}).
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setUsedHint(true);
                  setShowHintBox(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-white hover:bg-amber-100 text-amber-900 font-extrabold text-xs px-4 py-2.5"
              >
                <Lightbulb className="w-4 h-4" />
                <span>XEM GỢI Ý</span>
              </button>
              <button
                type="button"
                onClick={handleRetryClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs px-5 py-2.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>THỬ LẠI</span>
              </button>
            </div>
          </div>
        )}

        {feedback === 'correct' && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-5 space-y-2.5 animate-pop-in">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-black text-emerald-800 text-lg">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                <span>Chính xác! Em thật tuyệt vời!</span>
              </div>
              <span className="font-mono-tabular font-black text-emerald-700 text-base">
                +{lastPoints} điểm
              </span>
            </div>
            <p className="text-sm text-emerald-950 leading-relaxed">{currentQ.explanation}</p>
          </div>
        )}

        {feedback === 'exhausted' && (
          <div className="rounded-2xl bg-sky-50 border border-sky-200 p-5 space-y-2.5 animate-pop-in">
            <div className="font-extrabold text-sky-950">
              Không sao cả! Mình cùng xem đáp án đúng để nhớ bài nhé:
            </div>
            <p className="text-sm font-bold text-slate-900">
              Đáp án đúng: <span className="text-emerald-700">{currentQ.correctAnswer}</span>
            </p>
            <p className="text-sm text-slate-700 leading-relaxed">{currentQ.explanation}</p>
          </div>
        )}

        {saveError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
            {saveError}
          </div>
        )}

        {/* Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          {feedback === 'idle' || feedback === 'retry' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setUsedHint(true);
                  setShowHintBox(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-sm px-4 py-2.5"
              >
                <HelpCircle className="w-4 h-4 text-amber-500" />
                <span>Xem gợi ý</span>
              </button>

              {feedback === 'idle' && (
                <button
                  type="button"
                  disabled={!canSubmitCurrent()}
                  onClick={handleSubmitAnswer}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-500 text-white font-extrabold text-sm px-7 py-3 transition-colors"
                >
                  <span>Kiểm tra đáp án</span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleNextQuestion}
              className="ml-auto inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-extrabold text-sm px-7 py-3 transition-colors"
            >
              <span>
                {submitting
                  ? 'Đang lưu kết quả...'
                  : index + 1 < sessionQuestions.length
                  ? 'Câu tiếp theo'
                  : 'Hoàn thành & Xem điểm'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Adaptive Remediation Overlay */}
      {remediationSkill && (
        <RemediationModal
          skill={remediationSkill}
          soundEnabled={soundEnabled}
          onComplete={handleRemediationDone}
        />
      )}
    </div>
  );
};
