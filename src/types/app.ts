export type GradeLevel = 2 | 3;

export type PunctuationId =
  | 'period'
  | 'question'
  | 'exclamation'
  | 'comma'
  | 'colon'
  | 'dash'
  | 'quotes';

export type PracticeLevel = 1 | 2 | 3;

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type ExerciseType =
  | 'identify'
  | 'match_pair'
  | 'choose_function'
  | 'odd_one_out'
  | 'fill_blank'
  | 'context_choice'
  | 'multi_blank'
  | 'order_sentence'
  | 'dialogue_fill'
  | 'detective_find'
  | 'fix_error'
  | 'complete_paragraph'
  | 'complete_dialogue'
  | 'editor_challenge';

export interface MatchPairItem {
  id: string;
  symbol: string;
  label: string;
  usage: string;
}

export interface BlankSlot {
  id: string;
  correctAnswer: string;
  acceptedAnswers?: string[];
  choices: string[];
}

export interface EditorSegment {
  id: string;
  text: string;
  isError: boolean;
  wrongMark?: string;
  correctMark?: string;
  explanation?: string;
}

export interface Question {
  id: string;
  grade: GradeLevel;
  level: PracticeLevel;
  exerciseType: ExerciseType;
  punctuationSkill: PunctuationId;
  difficulty: DifficultyLevel;
  isAdvancedBonus?: boolean;
  prompt: string;
  content: string;
  highlightSymbol?: string;
  options?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  pairs?: MatchPairItem[];
  blanks?: BlankSlot[];
  tokens?: string[];
  editorSegments?: EditorSegment[];
  hint: string;
  explanation: string;
}

export interface PunctuationMeta {
  id: PunctuationId;
  symbol: string;
  name: string;
  shortName: string;
  gradeIntroduced: GradeLevel;
  roleTitle: string;
  usageSummary: string;
  detailedGuide: string[];
  examples: { sentence: string; note: string }[];
  commonMistake: string;
  colorHex: string;
  bgTintClass: string;
  borderTintClass: string;
  textAccentClass: string;
}

export interface RemediationDrill {
  id: string;
  skill: PunctuationId;
  prompt: string;
  sentence: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface StudentRecord {
  id: string;
  studentCode: string;
  displayName: string;
  classId: string;
  className: string;
  grade: GradeLevel;
  status: 'active' | 'locked';
  hasPin: boolean;
  createdAt: string;
}

export interface ClassRecord {
  id: string;
  classCode: string;
  name: string;
  grade: GradeLevel;
  teacherName: string;
  accessCode: string;
  status: 'active' | 'archived';
  createdAt: string;
}

export interface TeacherRecord {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'teacher';
  assignedClassIds: string[];
  createdAt: string;
}

export interface StudentAnswerRecord {
  sessionId: string;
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

export interface LearningSessionRecord {
  id: string;
  studentId: string;
  studentCode: string;
  displayName: string;
  classId: string;
  className: string;
  grade: GradeLevel;
  level: PracticeLevel;
  mode: 'standard' | 'skill_focus' | 'advanced';
  focusSkill?: PunctuationId;
  startedAt: string;
  endedAt: string;
  totalQuestions: number;
  correctCount: number;
  totalScore: number;
  accuracy: number;
  durationSec: number;
  earnedStars: number;
  weakSkills: PunctuationId[];
  answers: StudentAnswerRecord[];
}

export interface SkillStatisticRecord {
  studentId: string;
  punctuation: PunctuationId;
  totalAttempts: number;
  correctCount: number;
  wrongCount: number;
  accuracy: number;
  masteryLevel: 'chưa luyện' | 'cần cố gắng' | 'khá' | 'thành thạo';
  updatedAt: string;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  conditionText: string;
  accentColor: string;
}

export interface StudentProgressSummary {
  student: StudentRecord;
  sessions: LearningSessionRecord[];
  skills: SkillStatisticRecord[];
  earnedBadgeIds: string[];
  unlockedAdvanced: boolean;
  totalPoints: number;
  totalSessions: number;
  averageAccuracy: number;
}
