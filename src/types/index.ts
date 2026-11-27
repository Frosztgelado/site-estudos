import { Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'admin';
export type ContentStatus = 'draft' | 'published';
export type QuestionType = 'multiple_choice' | 'true_false' | 'short_answer' | 'essay' | 'matching';
export type QuestionDifficulty = 'easy' | 'medium' | 'hard';
export type AccentTone = 'emerald' | 'amber' | 'crimson' | 'blue' | 'slate';
export type QuizMode = 'practice' | 'exam' | 'simulado' | 'review';
export type SimuladoScopeType = 'general' | 'module' | 'subject' | 'level' | 'custom';

export const DEFAULT_EMBLEM_URL = '/src/assets/images/academy_emblem_1795106185388.jpg';
export const DEFAULT_HERO_URL = '/src/assets/images/hero_fire_training_1795106187029.jpg';
export const DEFAULT_TETRAHEDRON_IMG = '/src/assets/images/diagram_fire_tetrahedron_1795106185660.jpg';
export const DEFAULT_EXTINGUISHER_IMG = '/src/assets/images/diagram_extinguisher_cutaway_1795106186051.jpg';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'raydouglasalmeidanascimento@gmail.com';

// Volumetric bounds synchronized with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  ID_MAX: 128,
  INSTITUTION_NAME_MAX: 120,
  SUBTITLE_MAX: 200,
  URL_MAX: 1000,
  INSTITUTIONAL_INFO_MAX: 2000,
  DISCLAIMER_MAX: 1000,
  LEVEL_NAME_MAX: 100,
  LEVEL_CODE_MAX: 30,
  DESCRIPTION_SHORT_MAX: 500,
  TITLE_MAX: 150,
  BLOCK_TITLE_MAX: 180,
  BLOCK_SUBTITLE_MAX: 300,
  BLOCK_CONTENT_MAX: 100000,
  DESCRIPTION_MAX: 1000,
  QUESTION_PROMPT_MAX: 5000,
  QUESTION_EXPLANATION_MAX: 5000,
  ANSWER_MAX: 2000,
  ATTEMPT_ANSWER_MAX: 4000,
  REFERENCE_MAX: 500,
  NOTE_MAX: 500,
};

export interface AcademySettings {
  id: string;
  institutionName: string;
  subtitle: string;
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  institutionalInfo: string;
  normDisclaimer: string;
  updatedAt?: Timestamp;
  updatedBy: string;
}

export interface AdminRecord {
  uid: string;
  email: string;
  displayName: string;
  grantedBy: string;
  createdAt?: Timestamp;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: UserRole;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Level {
  id: string;
  name: string;
  code: string;
  description: string;
  order: number;
  accentTone: AccentTone;
  published: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Module {
  id: string;
  title: string;
  description: string;
  iconName: string;
  order: number;
  published: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  updatedBy: string;
}

export interface Subject {
  id: string;
  moduleId: string;
  title: string;
  description: string;
  order: number;
  levelIds: string[];
  published: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  updatedBy: string;
}

export interface StudyBlockImage {
  url: string;
  caption: string;
}

export interface StudyBlockReference {
  title: string;
  source: string;
  normCode: string;
  url: string;
}

export interface StudyBlockExternalLink {
  label: string;
  url: string;
}

export interface StudyBlock {
  id: string;
  moduleId: string;
  subjectId: string;
  levelId: string;
  title: string;
  subtitle: string;
  content: string;
  images: StudyBlockImage[];
  references: StudyBlockReference[];
  externalLinks: StudyBlockExternalLink[];
  estimatedMinutes: number;
  order: number;
  status: ContentStatus;
  authorName: string;
  sourceInfo: string;
  normReference: string;
  limitationsNote: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  updatedBy: string;
}

export interface QuestionOption {
  id: string;
  text: string;
  wrongJustification: string;
}

export interface MatchingPair {
  id: string;
  left: string;
  right: string;
}

export interface Question {
  id: string;
  prompt: string;
  type: QuestionType;
  options: QuestionOption[];
  matchingPairs: MatchingPair[];
  correctAnswer: string;
  explanation: string;
  difficulty: QuestionDifficulty;
  moduleIds: string[];
  subjectIds: string[];
  levelIds: string[];
  studyBlockIds: string[];
  reference: string;
  status: ContentStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  updatedBy: string;
}

export interface SimuladoTemplate {
  id: string;
  title: string;
  description: string;
  scopeType: SimuladoScopeType;
  moduleId: string;
  subjectId: string;
  levelId: string;
  questionCount: number;
  difficultyFilter: 'all' | QuestionDifficulty;
  timeLimitMinutes: number;
  selectionMode: 'random' | 'manual';
  manualQuestionIds: string[];
  showAnswersDuringQuiz: boolean;
  maxAttempts: number;
  published: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  updatedBy: string;
}

export interface BlockProgress {
  id: string;
  userId: string;
  blockId: string;
  moduleId: string;
  subjectId: string;
  levelId: string;
  completed: boolean;
  lastAccessedAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface QuestionAttempt {
  id: string;
  userId: string;
  questionId: string;
  moduleIds: string[];
  subjectIds: string[];
  levelIds: string[];
  studyBlockIds: string[];
  selectedAnswer: string;
  isCorrect: boolean;
  selfEvaluated: boolean;
  timeSpentSeconds: number;
  mode: QuizMode;
  simuladoSessionId: string;
  createdAt?: Timestamp;
}

export interface FlaggedQuestion {
  id: string;
  userId: string;
  questionId: string;
  note: string;
  flaggedAt?: Timestamp;
}

export interface SimuladoSession {
  id: string;
  userId: string;
  simuladoId: string;
  title: string;
  scopeType: SimuladoScopeType;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  accuracy: number;
  durationSeconds: number;
  wrongQuestionIds: string[];
  completedAt?: Timestamp;
}

export interface AuditLog {
  id: string;
  action: 'create' | 'update' | 'delete' | 'publish' | 'unpublish' | 'import' | 'seed' | 'settings';
  entityType: 'module' | 'subject' | 'level' | 'studyBlock' | 'question' | 'simulado' | 'settings' | 'admin' | 'backup';
  entityTitle: string;
  actorUid: string;
  actorName: string;
  createdAt?: Timestamp;
}

export type ActiveView =
  | 'student_dashboard'
  | 'student_courses'
  | 'student_block_reader'
  | 'student_practice'
  | 'student_simulados'
  | 'student_reviews'
  | 'student_search'
  | 'admin_dashboard'
  | 'admin_modules'
  | 'admin_levels'
  | 'admin_blocks'
  | 'admin_questions'
  | 'admin_simulados'
  | 'admin_import_export'
  | 'admin_settings';
