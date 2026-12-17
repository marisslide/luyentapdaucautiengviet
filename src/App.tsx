import React, { useEffect, useState } from 'react';
import { LogOut, UserCheck } from 'lucide-react';
import { HomePage } from './components/HomePage';
import { KnowledgeLibrary } from './components/KnowledgeLibrary';
import { MissionHub } from './components/MissionHub';
import { PracticeArena } from './components/PracticeArena';
import { StudentAchievements } from './components/StudentAchievements';
import { StudentLoginPage } from './components/StudentLoginPage';
import { TeacherDashboard } from './components/TeacherDashboard';
import type {
  GradeLevel,
  PracticeLevel,
  PunctuationId,
  Question,
  StudentProgressSummary,
} from './types/app';
import { fetchQuestions } from './utils/api';

type AppRoute =
  | 'home'
  | 'login'
  | 'mission'
  | 'library'
  | 'practice'
  | 'achievements'
  | 'teacher';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [preferredGrade, setPreferredGrade] = useState<GradeLevel | null>(null);
  const [libraryGrade, setLibraryGrade] = useState<GradeLevel>(2);
  const [studentToken, setStudentToken] = useState<string | null>(null);
  const [studentSummary, setStudentSummary] = useState<StudentProgressSummary | null>(null);
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Active Practice Session Parameters
  const [practiceConfig, setPracticeConfig] = useState<{
    grade: GradeLevel;
    level: PracticeLevel;
    mode: 'standard' | 'skill_focus' | 'advanced';
    focusSkill?: PunctuationId;
  }>({
    grade: 2,
    level: 1,
    mode: 'standard',
  });

  useEffect(() => {
    fetchQuestions()
      .then((qs) => setAllQuestions(qs))
      .catch(() => {
        // Fallback handled gracefully when loading
      });
  }, []);

  const handleSelectGradeFromHome = (grade: GradeLevel) => {
    setPreferredGrade(grade);
    setLibraryGrade(grade);
    if (studentToken && studentSummary) {
      if (studentSummary.student.grade === grade) {
        setRoute('mission');
      } else {
        // Switch student or let them log into the selected grade
        setRoute('login');
      }
    } else {
      setRoute('login');
    }
  };

  const handleStartPractice = (
    level: PracticeLevel,
    mode: 'standard' | 'skill_focus' | 'advanced' = 'standard',
    focusSkill?: PunctuationId,
    explicitGrade?: GradeLevel
  ) => {
    const activeGrade = explicitGrade ?? studentSummary?.student.grade ?? preferredGrade ?? 2;
    if (!studentToken || !studentSummary) {
      setPreferredGrade(activeGrade);
      setRoute('login');
      return;
    }
    setPracticeConfig({
      grade: activeGrade,
      level,
      mode,
      focusSkill,
    });
    setRoute('practice');
  };

  const handleStudentLogout = () => {
    setStudentToken(null);
    setStudentSummary(null);
    setRoute('home');
  };

  // Top Bar strictly obeys the 1-row, 3-zone contract:
  // Zone 1: Single text element wordmark
  // Zone 2: 4 concise single-line nav links
  // Zone 3: 1 primary action button
  const showStudentNav = route !== 'teacher';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {showStudentNav && (
        <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Brand Wordmark */}
            <button
              type="button"
              onClick={() => setRoute('home')}
              className="text-lg font-black tracking-tight text-slate-900 hover:text-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              Dấu Câu Tiếng Việt
            </button>

            {/* Zone 2: Concise Single-Line Navigation Links */}
            <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-slate-600">
              <button
                type="button"
                onClick={() => setRoute('home')}
                className={`whitespace-nowrap shrink-0 hover:text-slate-900 underline-offset-4 hover:underline transition-colors ${
                  route === 'home' ? 'text-sky-700 underline' : ''
                }`}
              >
                Trang chủ
              </button>
              <button
                type="button"
                onClick={() => {
                  setLibraryGrade(studentSummary?.student.grade ?? 2);
                  setRoute('library');
                }}
                className={`whitespace-nowrap shrink-0 hover:text-slate-900 underline-offset-4 hover:underline transition-colors ${
                  route === 'library' ? 'text-sky-700 underline' : ''
                }`}
              >
                Kho kiến thức
              </button>
              <button
                type="button"
                onClick={() => setRoute(studentSummary ? 'mission' : 'login')}
                className={`whitespace-nowrap shrink-0 hover:text-slate-900 underline-offset-4 hover:underline transition-colors ${
                  route === 'mission' || route === 'practice' ? 'text-sky-700 underline' : ''
                }`}
              >
                Hành trình
              </button>
              <button
                type="button"
                onClick={() => setRoute(studentSummary ? 'achievements' : 'login')}
                className={`whitespace-nowrap shrink-0 hover:text-slate-900 underline-offset-4 hover:underline transition-colors ${
                  route === 'achievements' ? 'text-sky-700 underline' : ''
                }`}
              >
                Thành tích
              </button>
            </nav>

            {/* Zone 3: 1 Primary Action */}
            <div className="shrink-0">
              {studentSummary ? (
                <button
                  type="button"
                  onClick={handleStudentLogout}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-extrabold px-4 py-2 transition-colors whitespace-nowrap shrink-0"
                  title="Đăng xuất tài khoản học sinh"
                >
                  <UserCheck className="w-4 h-4 text-sky-600" />
                  <span className="truncate max-w-[130px]">{studentSummary.student.displayName}</span>
                  <LogOut className="w-3.5 h-3.5 text-slate-500" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setRoute('login')}
                  className="rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold px-4 py-2 transition-colors whitespace-nowrap shrink-0"
                >
                  Đăng nhập học sinh
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {route === 'home' && (
          <HomePage
            student={studentSummary?.student ?? null}
            onSelectGrade={handleSelectGradeFromHome}
            onOpenLibrary={(g) => {
              setLibraryGrade(g ?? studentSummary?.student.grade ?? 2);
              setRoute('library');
            }}
            onOpenAchievements={() => setRoute(studentSummary ? 'achievements' : 'login')}
            onOpenTeacherPortal={() => setRoute('teacher')}
          />
        )}

        {route === 'login' && (
          <StudentLoginPage
            preferredGrade={preferredGrade}
            onSuccess={(token, summary) => {
              setStudentToken(token);
              setStudentSummary(summary);
              setLibraryGrade(summary.student.grade);
              setRoute('mission');
            }}
            onBack={() => setRoute('home')}
          />
        )}

        {route === 'mission' && studentSummary && (
          <MissionHub
            summary={studentSummary}
            onStartLevel={(lvl, mode = 'standard') => handleStartPractice(lvl, mode)}
            onStartSkillFocus={(skill) => handleStartPractice(2, 'skill_focus', skill)}
            onOpenLibrary={() => {
              setLibraryGrade(studentSummary.student.grade);
              setRoute('library');
            }}
            onOpenAchievements={() => setRoute('achievements')}
          />
        )}

        {route === 'library' && (
          <KnowledgeLibrary
            initialGrade={libraryGrade}
            onPracticeSkill={(skill, g) => handleStartPractice(1, 'skill_focus', skill, g)}
            onBack={() => setRoute(studentSummary ? 'mission' : 'home')}
          />
        )}

        {route === 'practice' && studentToken && studentSummary && (
          <PracticeArena
            key={`${practiceConfig.grade}-${practiceConfig.level}-${practiceConfig.mode}-${practiceConfig.focusSkill ?? 'all'}`}
            grade={practiceConfig.grade}
            level={practiceConfig.level}
            mode={practiceConfig.mode}
            focusSkill={practiceConfig.focusSkill}
            allQuestions={allQuestions}
            studentToken={studentToken}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((s) => !s)}
            onSessionSaved={(updated) => setStudentSummary(updated)}
            onExitHome={() => setRoute('mission')}
            onNextLevel={(nextLvl) => handleStartPractice(nextLvl, 'standard')}
          />
        )}

        {route === 'achievements' && studentSummary && (
          <StudentAchievements
            summary={studentSummary}
            onStartSkillFocus={(skill) => handleStartPractice(2, 'skill_focus', skill)}
            onBack={() => setRoute('mission')}
          />
        )}

        {route === 'teacher' && (
          <TeacherDashboard onExit={() => setRoute('home')} />
        )}
      </main>
    </div>
  );
}
