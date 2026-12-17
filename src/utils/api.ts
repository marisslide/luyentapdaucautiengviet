import type {
  ClassRecord,
  GradeLevel,
  LearningSessionRecord,
  PracticeLevel,
  Question,
  SkillStatisticRecord,
  StudentProgressSummary,
  StudentRecord,
  TeacherRecord,
} from '../types/app';

export interface PublicClassItem {
  id: string;
  classCode: string;
  name: string;
  grade: GradeLevel;
  teacherName: string;
}

export interface TeacherDashboardPayload {
  classes: ClassRecord[];
  students: StudentRecord[];
  sessions: LearningSessionRecord[];
  skillStats: SkillStatisticRecord[];
  teachers: TeacherRecord[];
  questions: Question[];
}

async function requestJson<T>(url: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Không thể kết nối máy chủ. Em vui lòng thử lại.');
  }
  return data as T;
}

export async function fetchPublicClasses(): Promise<PublicClassItem[]> {
  const data = await requestJson<{ classes: PublicClassItem[] }>('/api/public/classes');
  return data.classes;
}

export async function fetchQuestions(grade?: GradeLevel, level?: PracticeLevel): Promise<Question[]> {
  const params = new URLSearchParams();
  if (grade) params.set('grade', String(grade));
  if (level) params.set('level', String(level));
  const qs = params.toString();
  const data = await requestJson<{ questions: Question[] }>(`/api/questions${qs ? `?${qs}` : ''}`);
  return data.questions;
}

export async function studentLogin(payload: {
  studentCode: string;
  displayName?: string;
  classId: string;
  accessCode: string;
}): Promise<{ token: string; summary: StudentProgressSummary }> {
  return requestJson('/api/student/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchStudentSummary(token: string): Promise<StudentProgressSummary> {
  return requestJson('/api/student/me', {}, token);
}

export async function submitCompletedSession(
  token: string,
  payload: {
    id: string;
    grade: GradeLevel;
    level: PracticeLevel;
    mode: 'standard' | 'skill_focus' | 'advanced';
    focusSkill?: string;
    startedAt: string;
    durationSec: number;
    answers: {
      questionId: string;
      punctuationSkill: string;
      selectedAnswer: string;
      isCorrect: boolean;
      attempts: number;
      usedHint: boolean;
      durationSec: number;
      answeredAt: string;
    }[];
  }
): Promise<{ session: LearningSessionRecord; summary: StudentProgressSummary }> {
  return requestJson(
    '/api/student/sessions',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export async function fetchTeacherAuthStatus(): Promise<{ configured: boolean; mode: 'env' | 'claimed' | 'unclaimed' }> {
  return requestJson('/api/teacher/auth-status');
}

export async function claimTeacherPasscode(payload: {
  passcode: string;
  displayName?: string;
}): Promise<{ token: string; teacher: TeacherRecord }> {
  return requestJson('/api/teacher/claim', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function teacherLogin(payload: {
  username?: string;
  passcode: string;
}): Promise<{ token: string; teacher: TeacherRecord }> {
  return requestJson('/api/teacher/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchTeacherDashboard(token: string): Promise<TeacherDashboardPayload> {
  return requestJson('/api/teacher/dashboard', {}, token);
}

export async function createClassApi(
  token: string,
  payload: { classCode: string; name: string; grade: GradeLevel; teacherName: string; accessCode: string }
): Promise<{ classItem: ClassRecord }> {
  return requestJson('/api/teacher/classes', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export async function createStudentApi(
  token: string,
  payload: { studentCode: string; displayName: string; classId: string; pin?: string }
): Promise<{ student: StudentRecord }> {
  return requestJson('/api/teacher/students', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export async function updateStudentApi(
  token: string,
  studentId: string,
  payload: { studentCode?: string; displayName?: string; classId?: string; status?: 'active' | 'locked'; pin?: string }
): Promise<{ student: StudentRecord }> {
  return requestJson(`/api/teacher/students/${studentId}`, { method: 'PATCH', body: JSON.stringify(payload) }, token);
}

export async function createTeacherAccountApi(
  token: string,
  payload: { username: string; displayName: string; passcode: string; assignedClassIds: string[] }
): Promise<{ teacher: TeacherRecord }> {
  return requestJson('/api/teacher/accounts', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export async function createQuestionApi(token: string, payload: Partial<Question>): Promise<{ question: Question }> {
  return requestJson('/api/teacher/questions', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export async function deleteQuestionApi(token: string, questionId: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/teacher/questions/${questionId}`, { method: 'DELETE' }, token);
}

export async function downloadTeacherCsv(
  token: string,
  filters: {
    classId: string;
    grade: string;
    studentId: string;
    level: string;
    fromDate: string;
    toDate: string;
  }
): Promise<void> {
  const params = new URLSearchParams(filters);
  const res = await fetch(`/api/teacher/export-csv?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error('Không thể xuất báo cáo CSV.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'bao-cao-dau-cau-tieng-viet.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
