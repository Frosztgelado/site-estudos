import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  AcademySettings,
  AdminRecord,
  AuditLog,
  DEFAULT_EMBLEM_URL,
  DEFAULT_EXTINGUISHER_IMG,
  DEFAULT_TETRAHEDRON_IMG,
  LIMITS,
  Level,
  Module,
  Question,
  SimuladoSession,
  SimuladoTemplate,
  StudyBlock,
  Subject,
} from '../types';

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

function clamp(str: string | undefined | null, max: number): string {
  return (str ?? '').toString().trim().slice(0, max);
}

function clampIdList(arr: string[] | undefined, max: number): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((id) => id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, LIMITS.ID_MAX))
    .filter(Boolean)
    .slice(0, max);
}

async function upsertDocPreservingCreatedAt(
  collectionName: string,
  id: string,
  data: Record<string, unknown>
): Promise<void> {
  const path = `${collectionName}/${id}`;
  const { createdAt: _ignored, ...rest } = data;
  try {
    const ref = doc(db, collectionName, id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function logAdminAction(
  action: AuditLog['action'],
  entityType: AuditLog['entityType'],
  entityTitle: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const id = makeId('log');
  const path = `auditLogs/${id}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      action,
      entityType,
      entityTitle: clamp(entityTitle, 200) || 'Item',
      actorUid: user.uid,
      actorName: clamp(user.displayName || user.email || 'Administrador', 120),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveAcademySettings(
  data: Omit<AcademySettings, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = 'academySettings/main';
  const payload = {
    institutionName: clamp(data.institutionName, LIMITS.INSTITUTION_NAME_MAX) || 'Academia do Bombeiro',
    subtitle: clamp(data.subtitle, LIMITS.SUBTITLE_MAX),
    logoUrl: clamp(data.logoUrl, LIMITS.URL_MAX),
    primaryColor: /^#[0-9a-fA-F]{6}$/.test(data.primaryColor) ? data.primaryColor : '#DC2626',
    secondaryColor: /^#[0-9a-fA-F]{6}$/.test(data.secondaryColor) ? data.secondaryColor : '#EA580C',
    institutionalInfo: clamp(data.institutionalInfo, LIMITS.INSTITUTIONAL_INFO_MAX),
    normDisclaimer: clamp(data.normDisclaimer, LIMITS.DISCLAIMER_MAX),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  };
  try {
    const existing = await getDoc(doc(db, 'academySettings', 'main'));
    if (existing.exists()) {
      await updateDoc(doc(db, 'academySettings', 'main'), payload);
    } else {
      await setDoc(doc(db, 'academySettings', 'main'), payload);
    }
    await logAdminAction('settings', 'settings', payload.institutionName);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addAdminRecord(record: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const uid = record.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, LIMITS.ID_MAX);
  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      email: clamp(record.email, 200),
      displayName: clamp(record.displayName, 120) || 'Administrador',
      grantedBy: user.uid,
      createdAt: serverTimestamp(),
    });
    await logAdminAction('create', 'admin', record.email);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminRecord(uid: string, email: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
    await logAdminAction('delete', 'admin', email);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveLevel(
  level: Partial<Level> & { name: string; code: string }
): Promise<string> {
  const id = level.id || makeId('lvl');
  const path = `levels/${id}`;
  const isNew = !level.id;
  try {
    if (isNew) {
      await setDoc(doc(db, 'levels', id), {
        name: clamp(level.name, LIMITS.LEVEL_NAME_MAX),
        code: clamp(level.code, LIMITS.LEVEL_CODE_MAX),
        description: clamp(level.description, LIMITS.DESCRIPTION_SHORT_MAX),
        order: Number.isFinite(level.order) ? Math.max(0, Math.min(1000, Number(level.order))) : 0,
        accentTone: level.accentTone || 'amber',
        published: level.published ?? true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAdminAction('create', 'level', level.name);
    } else {
      await updateDoc(doc(db, 'levels', id), {
        name: clamp(level.name, LIMITS.LEVEL_NAME_MAX),
        code: clamp(level.code, LIMITS.LEVEL_CODE_MAX),
        description: clamp(level.description, LIMITS.DESCRIPTION_SHORT_MAX),
        order: Number.isFinite(level.order) ? Math.max(0, Math.min(1000, Number(level.order))) : 0,
        accentTone: level.accentTone || 'amber',
        published: level.published ?? true,
        updatedAt: serverTimestamp(),
      });
      await logAdminAction('update', 'level', level.name);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteLevel(id: string, name: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'levels', id));
    await logAdminAction('delete', 'level', name);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `levels/${id}`);
  }
}

export async function saveModule(
  mod: Partial<Module> & { title: string }
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Usuário não autenticado.');
  const id = mod.id || makeId('mod');
  const path = `modules/${id}`;
  const isNew = !mod.id;
  try {
    const base = {
      title: clamp(mod.title, LIMITS.TITLE_MAX),
      description: clamp(mod.description, LIMITS.DESCRIPTION_MAX),
      iconName: clamp(mod.iconName, 50) || 'Flame',
      order: Number.isFinite(mod.order) ? Math.max(0, Math.min(1000, Number(mod.order))) : 0,
      published: mod.published ?? true,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    };
    if (isNew) {
      await setDoc(doc(db, 'modules', id), { ...base, createdAt: serverTimestamp() });
      await logAdminAction('create', 'module', mod.title);
    } else {
      await updateDoc(doc(db, 'modules', id), base);
      await logAdminAction('update', 'module', mod.title);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteModule(
  id: string,
  title: string,
  knownChildIds?: { subjectIds?: string[]; studyBlockIds?: string[] }
): Promise<void> {
  try {
    const subjIds = new Set<string>(knownChildIds?.subjectIds || []);
    const blockIds = new Set<string>(knownChildIds?.studyBlockIds || []);

    try {
      const subjSnap = await getDocs(
        query(collection(db, 'subjects'), where('moduleId', '==', id))
      );
      subjSnap.forEach((d) => subjIds.add(d.id));
    } catch {
      // Fallback to knownChildIds if list query on drafts is restricted
    }

    try {
      const blkSnap = await getDocs(
        query(collection(db, 'studyBlocks'), where('moduleId', '==', id))
      );
      blkSnap.forEach((d) => blockIds.add(d.id));
    } catch {
      // Fallback to knownChildIds
    }

    await Promise.all([
      ...Array.from(blockIds).map((bid) => deleteDoc(doc(db, 'studyBlocks', bid))),
      ...Array.from(subjIds).map((sid) => deleteDoc(doc(db, 'subjects', sid))),
      deleteDoc(doc(db, 'modules', id)),
    ]);

    await logAdminAction('delete', 'module', title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `modules/${id}`);
  }
}

export async function saveSubject(
  subj: Partial<Subject> & { moduleId: string; title: string }
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Usuário não autenticado.');
  const id = subj.id || makeId('subj');
  const path = `subjects/${id}`;
  const isNew = !subj.id;
  try {
    const base = {
      moduleId: clamp(subj.moduleId, LIMITS.ID_MAX),
      title: clamp(subj.title, LIMITS.TITLE_MAX),
      description: clamp(subj.description, LIMITS.DESCRIPTION_MAX),
      order: Number.isFinite(subj.order) ? Math.max(0, Math.min(1000, Number(subj.order))) : 0,
      levelIds: clampIdList(subj.levelIds, 30),
      published: subj.published ?? true,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    };
    if (isNew) {
      await setDoc(doc(db, 'subjects', id), { ...base, createdAt: serverTimestamp() });
      await logAdminAction('create', 'subject', subj.title);
    } else {
      await updateDoc(doc(db, 'subjects', id), base);
      await logAdminAction('update', 'subject', subj.title);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSubject(
  id: string,
  title: string,
  knownChildIds?: { studyBlockIds?: string[] }
): Promise<void> {
  try {
    const blockIds = new Set<string>(knownChildIds?.studyBlockIds || []);
    try {
      const blkSnap = await getDocs(
        query(collection(db, 'studyBlocks'), where('subjectId', '==', id))
      );
      blkSnap.forEach((d) => blockIds.add(d.id));
    } catch {
      // Fallback to knownChildIds
    }

    await Promise.all([
      ...Array.from(blockIds).map((bid) => deleteDoc(doc(db, 'studyBlocks', bid))),
      deleteDoc(doc(db, 'subjects', id)),
    ]);

    await logAdminAction('delete', 'subject', title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `subjects/${id}`);
  }
}

export async function cleanupOrphanedContent(
  orphanSubjectIds: string[],
  orphanBlockIds: string[]
): Promise<void> {
  try {
    await Promise.all([
      ...orphanBlockIds.map((bid) => deleteDoc(doc(db, 'studyBlocks', bid))),
      ...orphanSubjectIds.map((sid) => deleteDoc(doc(db, 'subjects', sid))),
    ]);
    await logAdminAction(
      'delete',
      'backup',
      `Limpeza de órfãos (${orphanSubjectIds.length} assuntos, ${orphanBlockIds.length} blocos)`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'subjects');
  }
}

export async function saveStudyBlock(
  block: Partial<StudyBlock> & {
    moduleId: string;
    subjectId: string;
    levelId: string;
    title: string;
    content: string;
  }
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Usuário não autenticado.');
  const id = block.id || makeId('blk');
  const path = `studyBlocks/${id}`;
  const isNew = !block.id;
  try {
    const base = {
      moduleId: clamp(block.moduleId, LIMITS.ID_MAX),
      subjectId: clamp(block.subjectId, LIMITS.ID_MAX),
      levelId: clamp(block.levelId, LIMITS.ID_MAX),
      title: clamp(block.title, LIMITS.BLOCK_TITLE_MAX),
      subtitle: clamp(block.subtitle, LIMITS.BLOCK_SUBTITLE_MAX),
      content: clamp(block.content, LIMITS.BLOCK_CONTENT_MAX) || 'Conteúdo em construção.',
      images: (block.images || [])
        .map((img) => ({
          url: clamp(img.url, LIMITS.URL_MAX),
          caption: clamp(img.caption, 200),
        }))
        .filter((img) => img.url.length > 0)
        .slice(0, 20),
      references: (block.references || []).slice(0, 30).map((ref) => ({
        title: clamp(ref.title, 200),
        source: clamp(ref.source, 200),
        normCode: clamp(ref.normCode, 100),
        url: clamp(ref.url, LIMITS.URL_MAX),
      })),
      externalLinks: (block.externalLinks || []).slice(0, 20).map((lnk) => ({
        label: clamp(lnk.label, 150),
        url: clamp(lnk.url, LIMITS.URL_MAX),
      })),
      estimatedMinutes: Math.max(1, Math.min(600, Number(block.estimatedMinutes) || 10)),
      order: Math.max(0, Math.min(1000, Number(block.order) || 0)),
      status: block.status === 'draft' ? 'draft' : 'published',
      authorName: clamp(block.authorName, 120),
      sourceInfo: clamp(block.sourceInfo, 300),
      normReference: clamp(block.normReference, 200),
      limitationsNote: clamp(block.limitationsNote, 1000),
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    };
    if (isNew) {
      await setDoc(doc(db, 'studyBlocks', id), { ...base, createdAt: serverTimestamp() });
      await logAdminAction('create', 'studyBlock', block.title);
    } else {
      await updateDoc(doc(db, 'studyBlocks', id), base);
      await logAdminAction(base.status === 'published' ? 'publish' : 'update', 'studyBlock', block.title);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteStudyBlock(id: string, title: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'studyBlocks', id));
    await logAdminAction('delete', 'studyBlock', title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `studyBlocks/${id}`);
  }
}

export async function saveQuestion(
  q: Partial<Question> & { prompt: string }
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Usuário não autenticado.');
  const id = q.id || makeId('q');
  const path = `questions/${id}`;
  const isNew = !q.id;
  try {
    const base = {
      prompt: clamp(q.prompt, LIMITS.QUESTION_PROMPT_MAX),
      type: q.type || 'multiple_choice',
      options: (q.options || []).slice(0, 10).map((opt, idx) => ({
        id: clamp(opt.id || `opt_${idx}`, 50),
        text: clamp(opt.text, 1000),
        wrongJustification: clamp(opt.wrongJustification, 1000),
      })),
      matchingPairs: (q.matchingPairs || []).slice(0, 10).map((p, idx) => ({
        id: clamp(p.id || `pair_${idx}`, 50),
        left: clamp(p.left, 300),
        right: clamp(p.right, 300),
      })),
      correctAnswer: clamp(q.correctAnswer, LIMITS.ANSWER_MAX),
      explanation: clamp(q.explanation, LIMITS.QUESTION_EXPLANATION_MAX),
      difficulty: q.difficulty || 'medium',
      moduleIds: clampIdList(q.moduleIds, 20),
      subjectIds: clampIdList(q.subjectIds, 30),
      levelIds: clampIdList(q.levelIds, 20),
      studyBlockIds: clampIdList(q.studyBlockIds, 30),
      reference: clamp(q.reference, LIMITS.REFERENCE_MAX),
      status: q.status === 'draft' ? 'draft' : 'published',
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    };
    if (isNew) {
      await setDoc(doc(db, 'questions', id), { ...base, createdAt: serverTimestamp() });
      await logAdminAction('create', 'question', base.prompt.slice(0, 80));
    } else {
      await updateDoc(doc(db, 'questions', id), base);
      await logAdminAction('update', 'question', base.prompt.slice(0, 80));
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteQuestion(id: string, promptPreview: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'questions', id));
    await logAdminAction('delete', 'question', promptPreview.slice(0, 80));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `questions/${id}`);
  }
}

export async function saveSimuladoTemplate(
  sim: Partial<SimuladoTemplate> & { title: string }
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Usuário não autenticado.');
  const id = sim.id || makeId('sim');
  const path = `simulados/${id}`;
  const isNew = !sim.id;
  try {
    const base = {
      title: clamp(sim.title, LIMITS.BLOCK_TITLE_MAX),
      description: clamp(sim.description, LIMITS.DESCRIPTION_MAX),
      scopeType: sim.scopeType || 'general',
      moduleId: clamp(sim.moduleId, LIMITS.ID_MAX),
      subjectId: clamp(sim.subjectId, LIMITS.ID_MAX),
      levelId: clamp(sim.levelId, LIMITS.ID_MAX),
      questionCount: Math.max(1, Math.min(200, Number(sim.questionCount) || 10)),
      difficultyFilter: sim.difficultyFilter || 'all',
      timeLimitMinutes: Math.max(0, Math.min(360, Number(sim.timeLimitMinutes) || 0)),
      selectionMode: sim.selectionMode || 'random',
      manualQuestionIds: clampIdList(sim.manualQuestionIds, 200),
      showAnswersDuringQuiz: Boolean(sim.showAnswersDuringQuiz),
      maxAttempts: Math.max(0, Math.min(100, Number(sim.maxAttempts) || 0)),
      published: sim.published ?? true,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    };
    if (isNew) {
      await setDoc(doc(db, 'simulados', id), { ...base, createdAt: serverTimestamp() });
      await logAdminAction('create', 'simulado', sim.title);
    } else {
      await updateDoc(doc(db, 'simulados', id), base);
      await logAdminAction('update', 'simulado', sim.title);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSimuladoTemplate(id: string, title: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'simulados', id));
    await logAdminAction('delete', 'simulado', title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `simulados/${id}`);
  }
}

// --- Student Progress & Attempts ---

export async function recordBlockProgress(
  block: StudyBlock,
  completed: boolean
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `users/${user.uid}/blockProgress/${block.id}`;
  try {
    const ref = doc(db, 'users', user.uid, 'blockProgress', block.id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        completed,
        lastAccessedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: user.uid,
        blockId: block.id,
        moduleId: block.moduleId,
        subjectId: block.subjectId,
        levelId: block.levelId,
        completed,
        lastAccessedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function recordQuestionAttempt(params: {
  question: Question;
  selectedAnswer: string;
  isCorrect: boolean;
  selfEvaluated: boolean;
  timeSpentSeconds: number;
  mode: 'practice' | 'exam' | 'simulado' | 'review';
  simuladoSessionId?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const id = makeId('att');
  const path = `users/${user.uid}/questionAttempts/${id}`;
  try {
    await setDoc(doc(db, 'users', user.uid, 'questionAttempts', id), {
      userId: user.uid,
      questionId: params.question.id,
      moduleIds: clampIdList(params.question.moduleIds, 20),
      subjectIds: clampIdList(params.question.subjectIds, 30),
      levelIds: clampIdList(params.question.levelIds, 20),
      studyBlockIds: clampIdList(params.question.studyBlockIds, 30),
      selectedAnswer: clamp(params.selectedAnswer, LIMITS.ATTEMPT_ANSWER_MAX),
      isCorrect: params.isCorrect,
      selfEvaluated: params.selfEvaluated,
      timeSpentSeconds: Math.max(0, Math.min(86400, Math.round(params.timeSpentSeconds))),
      mode: params.mode,
      simuladoSessionId: clamp(params.simuladoSessionId || '', LIMITS.ID_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleFlagQuestion(
  questionId: string,
  currentlyFlagged: boolean,
  note = ''
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `users/${user.uid}/flaggedQuestions/${questionId}`;
  try {
    const ref = doc(db, 'users', user.uid, 'flaggedQuestions', questionId);
    if (currentlyFlagged) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        userId: user.uid,
        questionId,
        note: clamp(note, LIMITS.NOTE_MAX),
        flaggedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSimuladoSession(
  session: Omit<SimuladoSession, 'id' | 'userId' | 'completedAt'>
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Usuário não autenticado.');
  const id = makeId('sess');
  const path = `users/${user.uid}/simuladoSessions/${id}`;
  try {
    await setDoc(doc(db, 'users', user.uid, 'simuladoSessions', id), {
      userId: user.uid,
      simuladoId: clamp(session.simuladoId, LIMITS.ID_MAX),
      title: clamp(session.title, 200),
      scopeType: session.scopeType,
      totalQuestions: Math.max(1, Math.min(200, session.totalQuestions)),
      correctCount: Math.max(0, Math.min(200, session.correctCount)),
      wrongCount: Math.max(0, Math.min(200, session.wrongCount)),
      accuracy: Math.max(0, Math.min(100, Math.round(session.accuracy))),
      durationSeconds: Math.max(0, Math.min(86400, Math.round(session.durationSeconds))),
      wrongQuestionIds: clampIdList(session.wrongQuestionIds, 200),
      completedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Seed Initial Bombeiro Civil Structure (writes real editable Firestore docs) ---

export async function seedInitialCurriculum(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Usuário não autenticado.');

  const stage1: Array<{ col: string; id: string; data: Record<string, unknown> }> = [];
  const stage2: Array<{ col: string; id: string; data: Record<string, unknown> }> = [];
  const stage3: Array<{ col: string; id: string; data: Record<string, unknown> }> = [];
  const stage4: Array<{ col: string; id: string; data: Record<string, unknown> }> = [];

  // Settings (written directly without createdAt)
  const settingsPayload = {
    institutionName: 'Academia do Bombeiro',
    subtitle: 'Formação Técnica e Científica em Bombeiro Civil',
    logoUrl: DEFAULT_EMBLEM_URL,
    primaryColor: '#DC2626',
    secondaryColor: '#EA580C',
    institutionalInfo:
      'Plataforma modular de aprendizagem contínua voltada à formação, atualização normativa e treinamento teórico-operacional de Bombeiros Civis.',
    normDisclaimer:
      'Os procedimentos operacionais apresentados seguem referências da ABNT NBR 14608, ABNT NBR 12693 e NR-23. Verifique sempre as Instruções Técnicas do Corpo de Bombeiros do seu estado.',
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  };
  try {
    const settingsRef = doc(db, 'academySettings', 'main');
    const settingsSnap = await getDoc(settingsRef);
    if (settingsSnap.exists()) {
      await updateDoc(settingsRef, settingsPayload);
    } else {
      await setDoc(settingsRef, settingsPayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'academySettings/main');
  }

  // 3 Customizable Levels
  const lvl1 = 'lvl_fundamental';
  const lvl2 = 'lvl_aprofundamento';
  const lvl3 = 'lvl_avancado';

  stage1.push({ col: 'levels', id: lvl1, data: {
    name: 'Nível 1 — Fundamental',
    code: 'N1',
    description: 'Conteúdo essencial para compreender o tema e acompanhar as aulas práticas e teóricas do curso.',
    order: 1,
    accentTone: 'emerald',
    published: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }});

  stage1.push({ col: 'levels', id: lvl2, data: {
    name: 'Nível 2 — Aprofundamento',
    code: 'N2',
    description: 'Explicações detalhadas, princípios físico-químicos e aplicação tática das técnicas de combate e prevenção.',
    order: 2,
    accentTone: 'amber',
    published: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }});

  stage1.push({ col: 'levels', id: lvl3, data: {
    name: 'Nível 3 — Avançado',
    code: 'N3',
    description: 'Estudo científico avançado envolvendo termodinâmica, cinética química, estequiometria e análise normativa rigorosa.',
    order: 3,
    accentTone: 'crimson',
    published: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }});

  // Modules
  const modFire = 'mod_combate_incendio';
  const modAph = 'mod_aph_resgate';

  stage1.push({ col: 'modules', id: modFire, data: {
    title: 'Prevenção e Combate a Incêndios',
    description: 'Fundamentos da combustão, propagação do calor, classes de incêndio, agentes extintores, métodos de extinção e normas técnicas.',
    iconName: 'Flame',
    order: 1,
    published: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage1.push({ col: 'modules', id: modAph, data: {
    title: 'Atendimento Pré-Hospitalar (APH)',
    description: 'Avaliação primária e secundária da vítima, controle de hemorragias, suporte básico de vida e imobilização tática.',
    iconName: 'HeartPulse',
    order: 2,
    published: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  // Subjects
  const subjCombustao = 'subj_fundamentos_fogo';
  const subjTetraedro = 'subj_tetraedro_fogo';
  const subjClasses = 'subj_classes_incendio';
  const subjAgentes = 'subj_agentes_extintores';
  const subjAvaliacao = 'subj_avaliacao_primaria';

  stage2.push({ col: 'subjects', id: subjCombustao, data: {
    moduleId: modFire,
    title: 'Fundamentos do Fogo e Combustão',
    description: 'Natureza da reação de combustão, ponto de fulgor, ponto de combustão, temperatura de ignição e propagação térmica.',
    order: 1,
    levelIds: [lvl1, lvl2, lvl3],
    published: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage2.push({ col: 'subjects', id: subjTetraedro, data: {
    moduleId: modFire,
    title: 'Triângulo e Tetraedro do Fogo',
    description: 'Os quatro elementos essenciais da combustão com chama e como os métodos de extinção atuam sobre cada vértice.',
    order: 2,
    levelIds: [lvl1, lvl2, lvl3],
    published: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage2.push({ col: 'subjects', id: subjClasses, data: {
    moduleId: modFire,
    title: 'Classes de Incêndio (A, B, C, D e K)',
    description: 'Classificação dos incêndios conforme a natureza do combustível e implicações diretas na seleção do agente extintor.',
    order: 3,
    levelIds: [lvl1, lvl2],
    published: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage2.push({ col: 'subjects', id: subjAgentes, data: {
    moduleId: modFire,
    title: 'Agentes Extintores e Equipamentos',
    description: 'Água, espuma mecânica, CO₂, pós químicos (BC/ABC), agentes halogenados e inspeção de extintores portáteis.',
    order: 4,
    levelIds: [lvl1, lvl2],
    published: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage2.push({ col: 'subjects', id: subjAvaliacao, data: {
    moduleId: modAph,
    title: 'Avaliação da Cena e Protocolo XABCDE',
    description: 'Segurança de cena, controle de hemorragias exsanguinantes, vias aéreas, respiração, circulação e estado neurológico.',
    order: 1,
    levelIds: [lvl1, lvl2],
    published: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  // Study Blocks
  const blk1 = 'blk_oque_combustao_n1';
  const blk2 = 'blk_cinetica_combustao_n3';
  const blk3 = 'blk_tetraedro_elementos_n1';
  const blk4 = 'blk_classes_tabela_n1';
  const blk5 = 'blk_agentes_extintores_n2';
  const blk6 = 'blk_xabcde_n1';

  stage3.push({ col: 'studyBlocks', id: blk1, data: {
    moduleId: modFire,
    subjectId: subjCombustao,
    levelId: lvl1,
    title: 'O que é combustão e seus pontos críticos de temperatura',
    subtitle: 'Compreendendo a oxidação rápida e os limites térmicos dos materiais combustíveis.',
    content: `## Conceito Fundamental de Combustão

A **combustão** é uma reação química exotérmica de oxidação rápida entre um material combustível (agente redutor) e um comburente (geralmente o oxigênio do ar, \`O₂\`), liberando calor, luz e gases.

> [TEORIA] Na maioria dos incêndios estruturais, não é o sólido ou líquido que queima diretamente, mas sim os **vapores inflamáveis** liberados pelo aquecimento do material (pirólise ou vaporização).

### Pontos Críticos de Temperatura

| Parâmetro Térmico | Definição Técnica | Comportamento da Chama |
| :--- | :--- | :--- |
| **Ponto de Fulgor** (*Flash Point*) | Temperatura mínima em que o combustível libera vapores suficientes para inflamar na presença de fonte externa de ignição. | Ocorre um lampejo rápido; a chama **não se sustenta** ao retirar a fonte. |
| **Ponto de Combustão** (*Fire Point*) | Temperatura mínima em que os vapores são gerados em taxa suficiente para manter a queima contínua. | A chama **se mantém** mesmo após a retirada da fonte de ignição. |
| **Temperatura de Ignição** (*Autoignition*) | Temperatura na qual o combustível entra em combustão espontânea, sem necessidade de chama ou centelha externa. | Ignição autossustentada pelo calor do próprio ambiente. |

> [PROCEDIMENTO] Em ocorrências envolvendo líquidos inflamáveis cujo ponto de fulgor esteja abaixo da temperatura ambiente (como a gasolina, ~\`-43 °C\`), qualquer faísca elétrica estática é suficiente para iniciar o incêndio. Priorize o isolamento da área e eliminação de fontes de ignição antes da aproximação.`,
    images: [],
    references: [
      {
        title: 'Manual Básico de Combate a Incêndio — CBMESP',
        source: 'Corpo de Bombeiros da Polícia Militar do Estado de São Paulo',
        normCode: 'MTB-01 / ABNT NBR 14608',
        url: '',
      },
    ],
    externalLinks: [],
    estimatedMinutes: 8,
    order: 1,
    status: 'published',
    authorName: 'Coordenação Técnica de Formação',
    sourceInfo: 'Literatura Técnica de Bombeiro Civil e Manuais Estaduais de CB',
    normReference: 'ABNT NBR 14608 / NBR 13860',
    limitationsNote: 'Valores de ponto de fulgor variam conforme pureza do produto e pressão atmosférica local; consulte sempre a FISPQ/FDS do produto.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage3.push({ col: 'studyBlocks', id: blk2, data: {
    moduleId: modFire,
    subjectId: subjCombustao,
    levelId: lvl3,
    title: 'Termodinâmica, Energia de Ativação e Estequiometria da Chama',
    subtitle: 'Análise quantitativa de entalpia de reação, radicais livres e razão ar-combustível.',
    content: `## Cinética e Mecanismo de Radicais Livres

Em nível molecular, a combustão com chama em fase gasosa não ocorre em uma única colisão molecular, mas através de uma **reação em cadeia ramificada** mediada por radicais livres altamente reativos, especialmente \`H•\`, \`O•\` e \`OH•\`.

$$2\\,\\text{H}_2 + \\text{O}_2 \\longrightarrow 2\\,\\text{H}_2\\text{O} + \\Delta H \\quad (\\Delta H < 0)$$

> [TEORIA] A **Energia de Ativação** (\`E_a\`) representa a barreira energética mínima que as moléculas reagentes precisam superar para romper ligações químicas iniciais e formar o complexo ativado. Quando a reação é exotérmica, parte da entalpia liberada (\`ΔH\`) realimenta a pirólise de novas moléculas, sustentando o incêndio.

### Estequiometria da Combustão Completa (Exemplo: Metano)

$$\\text{CH}_4 + 2\\,\\text{O}_2 \\longrightarrow \\text{CO}_2 + 2\\,\\text{H}_2\\text{O} + 890\\,\\text{kJ/mol}$$

- **Mistura Pobre**: Excesso de comburente além do limite inferior de inflamabilidade (LII); não propaga chama.
- **Mistura Rica**: Excesso de combustível acima do limite superior de inflamabilidade (LSI); gera combustão incompleta, fuligem (\`C\`) e monóxido de carbono (\`CO\`), aumentando o risco de *backdraft*.

> [NORMA] Em espaços confinados ou compartimentos subventilados, a presença de fumaça densa, amarelada/cinza pulsante sob pressão indica concentração acima do LSI e risco iminente de ignição explosiva ao admitir oxigênio.`,
    images: [],
    references: [
      {
        title: 'Principles of Fire Behavior',
        source: 'James G. Quintiere — CRC Press',
        normCode: 'NFPA 921 (Referência Científica)',
        url: '',
      },
    ],
    externalLinks: [],
    estimatedMinutes: 14,
    order: 1,
    status: 'published',
    authorName: 'Coordenação Técnica de Formação',
    sourceInfo: 'Físico-química da combustão aplicada à engenharia de incêndio',
    normReference: 'NFPA 921 / ABNT NBR 13860',
    limitationsNote: 'Cálculos estequiométricos ideais assumem mistura homogênea em fase gasosa; incêndios reais apresentam gradientes turbulentos e múltiplos compostos.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage3.push({ col: 'studyBlocks', id: blk3, data: {
    moduleId: modFire,
    subjectId: subjTetraedro,
    levelId: lvl1,
    title: 'Os 4 Elementos do Tetraedro do Fogo e Métodos de Extinção',
    subtitle: 'Como cada vértice sustenta a chama e como interrompê-la com segurança.',
    content: `## Do Triângulo ao Tetraedro do Fogo

Classicamente utilizava-se o **Triângulo do Fogo** (Combustível, Comburente e Calor). A ciência moderna incorporou um quarto elemento fundamental para a combustão com chama: a **Reação em Cadeia**.

### Os Quatro Elementos

1. **Combustível**: Toda substância capaz de queimar e alimentar a combustão (sólidos, líquidos ou gases).
2. **Comburente**: Elemento químico que ativa e mantém a combustão — normalmente o **oxigênio** (\`O₂\`), presente a ~21% no ar atmosférico (abaixo de ~16% a maioria das chamas cessa).
3. **Calor (Energia de Ativação)**: Energia térmica necessária para elevar o combustível até a emissão de vapores e iniciar a reação.
4. **Reação em Cadeia**: Transferência contínua de energia entre moléculas excitadas e radicais livres que mantém a chama ativa.

### Correlação Direta com os Métodos de Extinção

| Elemento Removido | Método de Extinção | Exemplo Operacional |
| :--- | :--- | :--- |
| **Combustível** | **Isolamento / Retirada** | Fechar válvula de gás GLP ou abrir aceiro florestal. |
| **Comburente** | **Abafamento** | Aplicar espuma mecânica sobre líquido inflamável ou usar \`CO₂\`. |
| **Calor** | **Resfriamento** | Aplicar água em jato neblinado sobre incêndio Classe A. |
| **Reação em Cadeia** | **Extinção Química** | Aplicar Pó Químico Seco (PQS) que sequestra radicais livres \`H•\` e \`OH•\`. |`,
    images: [
      {
        url: DEFAULT_TETRAHEDRON_IMG,
        caption: 'Representação isométrica do Tetraedro do Fogo: Combustível, Comburente, Calor e Reação em Cadeia.',
      },
    ],
    references: [
      {
        title: 'Norma Técnica ABNT NBR 14608 — Bombeiro Profissional Civil',
        source: 'Associação Brasileira de Normas Técnicas',
        normCode: 'ABNT NBR 14608',
        url: '',
      },
    ],
    externalLinks: [],
    estimatedMinutes: 10,
    order: 1,
    status: 'published',
    authorName: 'Coordenação Técnica de Formação',
    sourceInfo: 'Doutrina Nacional de Prevenção e Combate a Incêndios',
    normReference: 'ABNT NBR 14608',
    limitationsNote: 'A remoção de um único elemento interrompe a combustão ativa, porém se o combustível permanecer aquecido acima do ponto de ignição pode ocorrer reignição.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage3.push({ col: 'studyBlocks', id: blk4, data: {
    moduleId: modFire,
    subjectId: subjClasses,
    levelId: lvl1,
    title: 'Classificação dos Incêndios segundo a ABNT NBR 12693',
    subtitle: 'Identificação correta das classes A, B, C, D e K antes do emprego de extintores.',
    content: `## Classes de Incêndio

A correta identificação da classe do incêndio determina qual agente extintor é seguro e eficaz. O uso de agente inadequado pode agravar o sinistro ou causar choque elétrico e projeção de material incandescente.

| Classe | Natureza do Combustível | Exemplos Comuns | Agentes Recomendados |
| :--- | :--- | :--- | :--- |
| **Classe A** | Sólidos fibrosos que queimam em superfície e profundidade, deixando brasas/cinzas. | Madeira, papel, tecido, borracha, plásticos comuns. | Água press., Pó **ABC**, Espuma mecânica. |
| **Classe B** | Líquidos inflamáveis, graxas e gases combustíveis (queima superficial sem brasa). | Gasolina, álcool, óleo diesel, tintas, GLP. | Pó **BC** / **ABC**, \`CO₂\`, Espuma mecânica. |
| **Classe C** | Equipamentos e instalações elétricas energizadas. | Painéis elétricos, transformadores, servidores. | \`CO₂\`, Pó **BC** / **ABC** (não condutivos). |
| **Classe D** | Metais pirofóricos combustíveis de alta temperatura. | Magnésio, titânio, sódio metálico, potássio, zircônio. | Pó químico especial para Classe D (ex: cloreto de sódio grafite). |
| **Classe K** | Óleos e gorduras animais ou vegetais em cozinhas industriais. | Fritadeiras comerciais, coifas com gordura vegetal. | Agente químico úmido (acetato de potássio — saponificação). |

> [PROCEDIMENTO] **Nunca** utilize água em jato pleno ou espuma sobre equipamentos energizados (**Classe C**) devido ao risco fatal de eletrocussão. Da mesma forma, nunca utilize água em **Classe D** (risco de reação exotérmica explosiva com liberação de hidrogênio \`H₂\`) ou **Classe K** (projeção violenta do óleo superaquecido).`,
    images: [],
    references: [
      {
        title: 'Sistemas de proteção por extintores de incêndio',
        source: 'ABNT',
        normCode: 'ABNT NBR 12693',
        url: '',
      },
    ],
    externalLinks: [],
    estimatedMinutes: 9,
    order: 1,
    status: 'published',
    authorName: 'Coordenação Técnica de Formação',
    sourceInfo: 'Norma Técnica Brasileira de Extintores',
    normReference: 'ABNT NBR 12693',
    limitationsNote: 'Quando um equipamento Classe C tem sua energia elétrica totalmente seccionada e testada, o incêndio remanescente passa a ser tratado como Classe A ou B conforme os materiais presentes.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage3.push({ col: 'studyBlocks', id: blk5, data: {
    moduleId: modFire,
    subjectId: subjAgentes,
    levelId: lvl2,
    title: 'Anatomia Funcional e Mecanismo dos Agentes Extintores',
    subtitle: 'Pressurização direta, tubo sifão, manômetro e mecanismos físico-químicos de extinção.',
    content: `## Funcionamento Interno do Extintor Pressurizado

Um extintor portátil de pressurização direta mantém o agente extintor e o gás propelente (geralmente Nitrogênio seco, \`N₂\`) juntos no interior do cilindro. Ao acionar o gatilho, a pressão interna empurra o agente através do **tubo sifão** até o bico difusor ou esguicho.

### Principais Agentes Extintores e Ação Predominante

- **Água Pressurizada**: Alto calor específico (\`4,18 kJ/kg·K\`) e alto calor latente de vaporização (\`2.257 kJ/kg\`). Extingue primariamente por **resfriamento**.
- **Dióxido de Carbono (\`CO₂\`)**: Gás inerte mais denso que o ar (~1,5×). Extingue por **abafamento** e leve resfriamento local. Não deixa resíduos e não conduz eletricidade.
- **Pó Químico Seco BC (Bicarbonato de Sódio/Potássio)**: Atua por **extinção química** interrompendo a reação em cadeia e formando barreira momentânea contra radiação térmica.
- **Pó Químico ABC (Fosfato Monoamônico)**: Ao entrar em contato com brasas Classe A, funde-se formando uma película vítrea isolante que impede a re-oxidação da brasa.

> [PROCEDIMENTO] Durante a inspeção mensal prevista pela NR-23 e NBR 12693, verifique: ponteiro do manômetro na faixa verde de operação, integridade do lacre e pino de segurança, validade do teste hidrostático (a cada 5 anos), desobstrução do mangote e sinalização livre.`,
    images: [
      {
        url: DEFAULT_EXTINGUISHER_IMG,
        caption: 'Corte técnico de extintor pressurizado com nitrogênio (N₂), tubo sifão, válvula e manômetro.',
      },
    ],
    references: [
      {
        title: 'NR-23 — Proteção Contra Incêndios',
        source: 'Ministério do Trabalho e Emprego',
        normCode: 'NR-23 / ABNT NBR 12962',
        url: '',
      },
    ],
    externalLinks: [],
    estimatedMinutes: 11,
    order: 1,
    status: 'published',
    authorName: 'Coordenação Técnica de Formação',
    sourceInfo: 'Normas Brasileiras de Inspeção e Manutenção de Extintores',
    normReference: 'ABNT NBR 12962 / NBR 12693',
    limitationsNote: 'Extintores de CO₂ são armazenados sob alta pressão sem manômetro convencional; sua verificação de carga é feita exclusivamente por pesagem periódica.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage3.push({ col: 'studyBlocks', id: blk6, data: {
    moduleId: modAph,
    subjectId: subjAvaliacao,
    levelId: lvl1,
    title: 'Avaliação da Cena e Sequência XABCDE no Trauma',
    subtitle: 'Priorização de risco iminente à vida no atendimento pré-hospitalar pelo Bombeiro Civil.',
    content: `## Segurança de Cena antes do Contato

Nenhuma intervenção de APH deve iniciar antes da avaliação rigorosa da **segurança da cena** (riscos elétricos, tráfego, gases tóxicos, colapso estrutural) e do uso completo de EPIs (luvas de procedimento, óculos de proteção e máscara).

### Mnemonico Atualizado — XABCDE (PHTLS)

1. **X — Hemorragia Exsanguinante**: Controle imediato de sangramentos externos graves com compressão direta, curativo hemostático ou torniquete tático antes de abordar vias aéreas.
2. **A — Vias Aéreas e Estabilização Cervical**: Verificação de permeabilidade, aspiração se necessário e restrição de movimento da coluna cervical.
3. **B — Boa Ventilação / Respiração**: Inspeção de expansão torácica, frequência respiratória e detecção de lesões com risco imediato (pneumotórax hipertensivo).
4. **C — Circulação e Perfusão**: Avaliação de pulso, enchimento capilar, coloração/temperatura da pele e controle de hemorragias secundárias.
5. **D — Disfunção Neurológica**: Escala de Coma de Glasgow (ECG) e reatividade pupilar.
6. **E — Exposição e Prevenção de Hipotermia**: Avaliação corporal rápida buscando lesões ocultas, cobrindo a vítima imediatamente após o exame.

> [PROCEDIMENTO] Caso encontre sangramento arterial em jato ou poça crescente em membro, aplique o **X** imediatamente antes do **A**. A perda volêmica maciça leva ao choque irreversível em poucos minutos.`,
    images: [],
    references: [
      {
        title: 'PHTLS — Prehospital Trauma Life Support',
        source: 'NAEMT (National Association of Emergency Medical Technicians)',
        normCode: 'Protocolo PHTLS 9ª/10ª Ed.',
        url: '',
      },
    ],
    externalLinks: [],
    estimatedMinutes: 10,
    order: 1,
    status: 'published',
    authorName: 'Coordenação Técnica de Formação',
    sourceInfo: 'Diretrizes PHTLS e Protocolos de APH',
    normReference: 'ABNT NBR 14608 / PHTLS',
    limitationsNote: 'Procedimentos invasivos avançados (como descompressão torácica por agulha ou acesso venoso) são privativos de profissionais médicos ou enfermeiros habilitados conforme legislação vigente.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  // Questions (all 5 types represented!)
  const q1 = 'q_ponto_fulgor';
  const q2 = 'q_tetraedro_vf';
  const q3 = 'q_classes_associacao';
  const q4 = 'q_classe_k_curta';
  const q5 = 'q_xabcde_discursiva';
  const q6 = 'q_classe_c_agente';

  stage4.push({ col: 'questions', id: q1, data: {
    prompt: 'Qual é a diferença fundamental entre o Ponto de Fulgor e o Ponto de Combustão de um líquido inflamável?',
    type: 'multiple_choice',
    options: [
      {
        id: 'a',
        text: 'No ponto de fulgor os vapores sustentam a chama de forma contínua; no ponto de combustão ocorre apenas um lampejo.',
        wrongJustification: 'Incorreto: os conceitos estão invertidos. O lampejo passageiro ocorre no ponto de fulgor.',
      },
      {
        id: 'b',
        text: 'No ponto de fulgor a chama se extingue ao retirar a fonte de ignição; no ponto de combustão a queima se mantém de forma contínua.',
        wrongJustification: '',
      },
      {
        id: 'c',
        text: 'No ponto de fulgor o líquido entra em ignição espontânea sem qualquer centelha externa.',
        wrongJustification: 'Incorreto: a ignição espontânea sem fonte externa define a Temperatura de Ignição (autoignição).',
      },
      {
        id: 'd',
        text: 'O ponto de combustão é sempre inferior ao ponto de fulgor na escala Celsius.',
        wrongJustification: 'Incorreto: o ponto de combustão ocorre tipicamente alguns graus acima do ponto de fulgor.',
      },
    ],
    matchingPairs: [],
    correctAnswer: 'b',
    explanation: 'No ponto de fulgor a taxa de liberação de vapores ainda não é suficiente para manter a chama após a retirada da fonte externa de calor. Já no ponto de combustão, o calor da própria chama sustenta a vaporização contínua.',
    difficulty: 'easy',
    moduleIds: [modFire],
    subjectIds: [subjCombustao],
    levelIds: [lvl1],
    studyBlockIds: [blk1],
    reference: 'ABNT NBR 13860 / Manual Técnico CBMESP',
    status: 'published',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage4.push({ col: 'questions', id: q2, data: {
    prompt: 'Julgue a afirmação: "O Pó Químico Seco (PQS) atua predominantemente por resfriamento, reduzindo a temperatura da água contida no combustível."',
    type: 'true_false',
    options: [
      { id: 'true', text: 'Verdadeiro', wrongJustification: 'Incorreto: o PQS atua por extinção química (quebra da reação em cadeia), e não por resfriamento significativo.' },
      { id: 'false', text: 'Falso', wrongJustification: '' },
    ],
    matchingPairs: [],
    correctAnswer: 'false',
    explanation: 'Falso. O mecanismo principal do Pó Químico Seco é a extinção química: suas partículas interferem diretamente na reação em cadeia sequestrando radicais livres (H• e OH•) na zona da chama.',
    difficulty: 'easy',
    moduleIds: [modFire],
    subjectIds: [subjTetraedro, subjAgentes],
    levelIds: [lvl1, lvl2],
    studyBlockIds: [blk3, blk5],
    reference: 'ABNT NBR 12693',
    status: 'published',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage4.push({ col: 'questions', id: q3, data: {
    prompt: 'Associe corretamente cada Classe de Incêndio ao seu respectivo grupo de materiais combustíveis ou equipamentos:',
    type: 'matching',
    options: [],
    matchingPairs: [
      { id: 'p1', left: 'Classe A', right: 'Sólidos fibrosos que deixam brasas (madeira, papel)' },
      { id: 'p2', left: 'Classe B', right: 'Líquidos inflamáveis e gases combustíveis' },
      { id: 'p3', left: 'Classe C', right: 'Equipamentos elétricos energizados' },
      { id: 'p4', left: 'Classe K', right: 'Óleos e gorduras em cozinhas comerciais' },
    ],
    correctAnswer: JSON.stringify({
      'Classe A': 'Sólidos fibrosos que deixam brasas (madeira, papel)',
      'Classe B': 'Líquidos inflamáveis e gases combustíveis',
      'Classe C': 'Equipamentos elétricos energizados',
      'Classe K': 'Óleos e gorduras em cozinhas comerciais',
    }),
    explanation: 'A ABNT NBR 12693 padroniza as classes A, B, C, D (metais pirofóricos) e K (óleos/gorduras de cozinha) para orientar a seleção segura do agente extintor.',
    difficulty: 'medium',
    moduleIds: [modFire],
    subjectIds: [subjClasses],
    levelIds: [lvl1],
    studyBlockIds: [blk4],
    reference: 'ABNT NBR 12693',
    status: 'published',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage4.push({ col: 'questions', id: q4, data: {
    prompt: 'Qual é o gás propelente mais utilizado para pressurizar internamente extintores portáteis de água e pó químico (indique o nome ou fórmula)?',
    type: 'short_answer',
    options: [],
    matchingPairs: [],
    correctAnswer: 'Nitrogênio|N2|Nitrogênio seco',
    explanation: 'O Nitrogênio seco (N₂) é um gás inerte, não inflamável e isento de umidade, ideal para manter a pressão de trabalho no cilindro sem reagir com o agente extintor.',
    difficulty: 'medium',
    moduleIds: [modFire],
    subjectIds: [subjAgentes],
    levelIds: [lvl2],
    studyBlockIds: [blk5],
    reference: 'ABNT NBR 12962',
    status: 'published',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage4.push({ col: 'questions', id: q5, data: {
    prompt: 'Explique por que, no protocolo atualizado XABCDE do trauma, o controle da letra "X" antecede a abordagem das vias aéreas ("A"), e cite um recurso utilizado pelo Bombeiro Civil nessa etapa.',
    type: 'essay',
    options: [],
    matchingPairs: [],
    correctAnswer: 'A hemorragia exsanguinante (X) mata em poucos minutos por choque hipovolêmico; portanto, deve ser contida imediatamente com compressão direta, curativo compressivo ou torniquete tático antes da via aérea.',
    explanation: 'No atendimento pré-hospitalar moderno (PHTLS), sangramentos arteriais graves ou maciços causam perda volêmica fatal mais rapidamente que a obstrução parcial de vias aéreas. O socorrista aplica pressão direta firme, curativo hemostático ou torniquete em extremidades.',
    difficulty: 'hard',
    moduleIds: [modAph],
    subjectIds: [subjAvaliacao],
    levelIds: [lvl1, lvl2],
    studyBlockIds: [blk6],
    reference: 'Protocolo PHTLS / NAEMT',
    status: 'published',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage4.push({ col: 'questions', id: q6, data: {
    prompt: 'Em um princípio de incêndio em quadro elétrico energizado de baixa tensão (Classe C), qual agente extintor oferece menor dano aos componentes eletrônicos e não conduz eletricidade?',
    type: 'multiple_choice',
    options: [
      {
        id: 'a',
        text: 'Água pressurizada em jato compacto',
        wrongJustification: 'Incorreto: a água conduz corrente elétrica, gerando risco grave de choque elétrico.',
      },
      {
        id: 'b',
        text: 'Espuma mecânica AFFF',
        wrongJustification: 'Incorreto: a espuma contém grande percentual de água e é condutora de eletricidade.',
      },
      {
        id: 'c',
        text: 'Dióxido de Carbono (CO₂)',
        wrongJustification: '',
      },
      {
        id: 'd',
        text: 'Agente químico úmido Classe K',
        wrongJustification: 'Incorreto: solução aquosa salina indicada exclusivamente para óleos e gorduras (Classe K), sendo condutora.',
      },
    ],
    matchingPairs: [],
    correctAnswer: 'c',
    explanation: 'O CO₂ é um gás inerte não condutor de eletricidade e evapora sem deixar resíduos sólidos, sendo o agente mais limpo para equipamentos eletrônicos e painéis elétricos energizados.',
    difficulty: 'easy',
    moduleIds: [modFire],
    subjectIds: [subjClasses, subjAgentes],
    levelIds: [lvl1, lvl2],
    studyBlockIds: [blk4, blk5],
    reference: 'ABNT NBR 12693',
    status: 'published',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  // Simulado Templates
  stage4.push({ col: 'simulados', id: 'sim_geral_bombeiro', data: {
    title: 'Simulado Geral — Formação Bombeiro Civil',
    description: 'Avaliação abrangente contemplando combate a incêndio, agentes extintores, classes e atendimento pré-hospitalar.',
    scopeType: 'general',
    moduleId: '',
    subjectId: '',
    levelId: '',
    questionCount: 6,
    difficultyFilter: 'all',
    timeLimitMinutes: 20,
    selectionMode: 'random',
    manualQuestionIds: [],
    showAnswersDuringQuiz: false,
    maxAttempts: 0,
    published: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  stage4.push({ col: 'simulados', id: 'sim_combate_n1', data: {
    title: 'Simulado Focado — Prevenção e Combate a Incêndios',
    description: 'Simulado temático com feedback imediato para fixação dos fundamentos do fogo e classificação de incêndios.',
    scopeType: 'module',
    moduleId: modFire,
    subjectId: '',
    levelId: '',
    questionCount: 5,
    difficultyFilter: 'all',
    timeLimitMinutes: 15,
    selectionMode: 'random',
    manualQuestionIds: [],
    showAnswersDuringQuiz: true,
    maxAttempts: 0,
    published: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  }});

  await Promise.all(stage1.map((item) => upsertDocPreservingCreatedAt(item.col, item.id, item.data)));
  await Promise.all(stage2.map((item) => upsertDocPreservingCreatedAt(item.col, item.id, item.data)));
  await Promise.all(stage3.map((item) => upsertDocPreservingCreatedAt(item.col, item.id, item.data)));
  await Promise.all(stage4.map((item) => upsertDocPreservingCreatedAt(item.col, item.id, item.data)));
  await logAdminAction('seed', 'backup', 'Estrutura Inicial Bombeiro Civil');
}

// --- Import / Export & Backup Utilities ---

export interface FullBackupPayload {
  version: string;
  exportedAt: string;
  settings?: Omit<AcademySettings, 'id' | 'updatedAt' | 'updatedBy'>;
  levels: Omit<Level, 'createdAt' | 'updatedAt'>[];
  modules: Omit<Module, 'createdAt' | 'updatedAt' | 'updatedBy'>[];
  subjects: Omit<Subject, 'createdAt' | 'updatedAt' | 'updatedBy'>[];
  studyBlocks: Omit<StudyBlock, 'createdAt' | 'updatedAt' | 'updatedBy'>[];
  questions: Omit<Question, 'createdAt' | 'updatedAt' | 'updatedBy'>[];
  simulados: Omit<SimuladoTemplate, 'createdAt' | 'updatedAt' | 'updatedBy'>[];
}

export function exportQuestionsToCSV(questions: Question[]): string {
  const esc = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
  const headers = [
    'id',
    'prompt',
    'type',
    'difficulty',
    'correctAnswer',
    'explanation',
    'reference',
    'status',
    'options_json',
    'moduleIds',
    'subjectIds',
    'levelIds',
    'studyBlockIds',
  ];
  const rows = questions.map((q) => [
    esc(q.id),
    esc(q.prompt),
    esc(q.type),
    esc(q.difficulty),
    esc(q.correctAnswer),
    esc(q.explanation),
    esc(q.reference),
    esc(q.status),
    esc(JSON.stringify(q.options || [])),
    esc((q.moduleIds || []).join(';')),
    esc((q.subjectIds || []).join(';')),
    esc((q.levelIds || []).join(';')),
    esc((q.studyBlockIds || []).join(';')),
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

export function validateQuestionsImport(
  rawText: string,
  format: 'json' | 'csv'
): { valid: Partial<Question>[]; errors: string[] } {
  const errors: string[] = [];
  const valid: Partial<Question>[] = [];

  if (format === 'json') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return { valid: [], errors: ['JSON inválido: verifique a sintaxe do arquivo.'] };
    }
    const list = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { questions?: unknown[] }).questions)
      ? (parsed as { questions: unknown[] }).questions
      : null;

    if (!list) {
      return { valid: [], errors: ['O JSON deve ser um array de questões ou um objeto com a propriedade "questions".'] };
    }

    list.forEach((item, idx) => {
      if (typeof item !== 'object' || item === null) {
        errors.push(`Item #${idx + 1}: formato inválido (não é objeto).`);
        return;
      }
      const q = item as Record<string, unknown>;
      if (typeof q.prompt !== 'string' || !q.prompt.trim()) {
        errors.push(`Item #${idx + 1}: campo obrigatório "prompt" (enunciado) ausente ou vazio.`);
        return;
      }
      const validTypes = ['multiple_choice', 'true_false', 'short_answer', 'essay', 'matching'];
      const qType = typeof q.type === 'string' && validTypes.includes(q.type) ? (q.type as Question['type']) : 'multiple_choice';
      const validDiffs = ['easy', 'medium', 'hard'];
      const diff = typeof q.difficulty === 'string' && validDiffs.includes(q.difficulty) ? (q.difficulty as Question['difficulty']) : 'medium';

      valid.push({
        prompt: q.prompt,
        type: qType,
        options: Array.isArray(q.options) ? q.options : [],
        matchingPairs: Array.isArray(q.matchingPairs) ? q.matchingPairs : [],
        correctAnswer: typeof q.correctAnswer === 'string' ? q.correctAnswer : '',
        explanation: typeof q.explanation === 'string' ? q.explanation : '',
        difficulty: diff,
        moduleIds: Array.isArray(q.moduleIds) ? (q.moduleIds as string[]) : [],
        subjectIds: Array.isArray(q.subjectIds) ? (q.subjectIds as string[]) : [],
        levelIds: Array.isArray(q.levelIds) ? (q.levelIds as string[]) : [],
        studyBlockIds: Array.isArray(q.studyBlockIds) ? (q.studyBlockIds as string[]) : [],
        reference: typeof q.reference === 'string' ? q.reference : '',
        status: q.status === 'draft' ? 'draft' : 'published',
      });
    });
  } else {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      return { valid: [], errors: ['O CSV precisa conter cabeçalho e ao menos uma linha de dados.'] };
    }
    const headers = parseCSVLine(lines[0]).map((h) => h.trim());
    const promptIdx = headers.indexOf('prompt');
    if (promptIdx === -1) {
      return { valid: [], errors: ['Coluna obrigatória "prompt" não encontrada no cabeçalho CSV.'] };
    }
    for (let r = 1; r < lines.length; r++) {
      const cols = parseCSVLine(lines[r]);
      const getCol = (name: string) => {
        const idx = headers.indexOf(name);
        return idx >= 0 ? (cols[idx] || '').trim() : '';
      };
      const prompt = getCol('prompt');
      if (!prompt) {
        errors.push(`Linha ${r + 1}: enunciado ("prompt") vazio.`);
        continue;
      }
      let options: Question['options'] = [];
      const optJson = getCol('options_json');
      if (optJson) {
        try {
          const parsedOpt = JSON.parse(optJson);
          if (Array.isArray(parsedOpt)) options = parsedOpt;
        } catch {
          errors.push(`Linha ${r + 1}: "options_json" não é um JSON válido.`);
          continue;
        }
      }
      const qType = getCol('type');
      const diff = getCol('difficulty');
      valid.push({
        prompt,
        type: (['multiple_choice', 'true_false', 'short_answer', 'essay', 'matching'].includes(qType)
          ? qType
          : 'multiple_choice') as Question['type'],
        difficulty: (['easy', 'medium', 'hard'].includes(diff) ? diff : 'medium') as Question['difficulty'],
        correctAnswer: getCol('correctAnswer'),
        explanation: getCol('explanation'),
        reference: getCol('reference'),
        status: getCol('status') === 'draft' ? 'draft' : 'published',
        options,
        matchingPairs: [],
        moduleIds: getCol('moduleIds') ? getCol('moduleIds').split(';').filter(Boolean) : [],
        subjectIds: getCol('subjectIds') ? getCol('subjectIds').split(';').filter(Boolean) : [],
        levelIds: getCol('levelIds') ? getCol('levelIds').split(';').filter(Boolean) : [],
        studyBlockIds: getCol('studyBlockIds') ? getCol('studyBlockIds').split(';').filter(Boolean) : [],
      });
    }
  }

  return { valid, errors };
}

export async function importQuestionsBatch(items: Partial<Question>[]): Promise<number> {
  const user = auth.currentUser;
  if (!user) throw new Error('Usuário não autenticado.');
  let count = 0;
  for (const q of items) {
    if (!q.prompt) continue;
    await saveQuestion({ ...q, id: undefined, prompt: q.prompt });
    count++;
  }
  await logAdminAction('import', 'question', `Importação de ${count} questões`);
  return count;
}

export async function restoreFullBackup(payload: FullBackupPayload): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Usuário não autenticado.');

  // First write settings and levels (no parent dependencies)
  if (payload.settings) {
    await saveAcademySettings(payload.settings);
  }
  for (const lvl of payload.levels || []) {
    await upsertDocPreservingCreatedAt('levels', lvl.id, {
      name: clamp(lvl.name, LIMITS.LEVEL_NAME_MAX),
      code: clamp(lvl.code, LIMITS.LEVEL_CODE_MAX),
      description: clamp(lvl.description, LIMITS.DESCRIPTION_SHORT_MAX),
      order: Number(lvl.order) || 0,
      accentTone: lvl.accentTone || 'amber',
      published: Boolean(lvl.published),
    });
  }
  for (const mod of payload.modules || []) {
    await upsertDocPreservingCreatedAt('modules', mod.id, {
      title: clamp(mod.title, LIMITS.TITLE_MAX),
      description: clamp(mod.description, LIMITS.DESCRIPTION_MAX),
      iconName: clamp(mod.iconName, 50) || 'Flame',
      order: Number(mod.order) || 0,
      published: Boolean(mod.published),
      updatedBy: user.uid,
    });
  }
  for (const subj of payload.subjects || []) {
    await upsertDocPreservingCreatedAt('subjects', subj.id, {
      moduleId: clamp(subj.moduleId, LIMITS.ID_MAX),
      title: clamp(subj.title, LIMITS.TITLE_MAX),
      description: clamp(subj.description, LIMITS.DESCRIPTION_MAX),
      order: Number(subj.order) || 0,
      levelIds: clampIdList(subj.levelIds, 30),
      published: Boolean(subj.published),
      updatedBy: user.uid,
    });
  }
  for (const blk of payload.studyBlocks || []) {
    await upsertDocPreservingCreatedAt('studyBlocks', blk.id, {
      moduleId: clamp(blk.moduleId, LIMITS.ID_MAX),
      subjectId: clamp(blk.subjectId, LIMITS.ID_MAX),
      levelId: clamp(blk.levelId, LIMITS.ID_MAX),
      title: clamp(blk.title, LIMITS.BLOCK_TITLE_MAX),
      subtitle: clamp(blk.subtitle, LIMITS.BLOCK_SUBTITLE_MAX),
      content: clamp(blk.content, LIMITS.BLOCK_CONTENT_MAX) || 'Conteúdo restaurado.',
      images: (blk.images || []).slice(0, 20),
      references: (blk.references || []).slice(0, 30),
      externalLinks: (blk.externalLinks || []).slice(0, 20),
      estimatedMinutes: Math.max(1, Number(blk.estimatedMinutes) || 10),
      order: Number(blk.order) || 0,
      status: blk.status === 'draft' ? 'draft' : 'published',
      authorName: clamp(blk.authorName, 120),
      sourceInfo: clamp(blk.sourceInfo, 300),
      normReference: clamp(blk.normReference, 200),
      limitationsNote: clamp(blk.limitationsNote, 1000),
      updatedBy: user.uid,
    });
  }
  for (const q of payload.questions || []) {
    await upsertDocPreservingCreatedAt('questions', q.id, {
      prompt: clamp(q.prompt, LIMITS.QUESTION_PROMPT_MAX),
      type: q.type || 'multiple_choice',
      options: (q.options || []).slice(0, 10),
      matchingPairs: (q.matchingPairs || []).slice(0, 10),
      correctAnswer: clamp(q.correctAnswer, LIMITS.ANSWER_MAX),
      explanation: clamp(q.explanation, LIMITS.QUESTION_EXPLANATION_MAX),
      difficulty: q.difficulty || 'medium',
      moduleIds: clampIdList(q.moduleIds, 20),
      subjectIds: clampIdList(q.subjectIds, 30),
      levelIds: clampIdList(q.levelIds, 20),
      studyBlockIds: clampIdList(q.studyBlockIds, 30),
      reference: clamp(q.reference, LIMITS.REFERENCE_MAX),
      status: q.status === 'draft' ? 'draft' : 'published',
      updatedBy: user.uid,
    });
  }
  for (const sim of payload.simulados || []) {
    await upsertDocPreservingCreatedAt('simulados', sim.id, {
      title: clamp(sim.title, LIMITS.BLOCK_TITLE_MAX),
      description: clamp(sim.description, LIMITS.DESCRIPTION_MAX),
      scopeType: sim.scopeType || 'general',
      moduleId: clamp(sim.moduleId, LIMITS.ID_MAX),
      subjectId: clamp(sim.subjectId, LIMITS.ID_MAX),
      levelId: clamp(sim.levelId, LIMITS.ID_MAX),
      questionCount: Math.max(1, Number(sim.questionCount) || 10),
      difficultyFilter: sim.difficultyFilter || 'all',
      timeLimitMinutes: Math.max(0, Number(sim.timeLimitMinutes) || 0),
      selectionMode: sim.selectionMode || 'random',
      manualQuestionIds: clampIdList(sim.manualQuestionIds, 200),
      showAnswersDuringQuiz: Boolean(sim.showAnswersDuringQuiz),
      maxAttempts: Math.max(0, Number(sim.maxAttempts) || 0),
      published: Boolean(sim.published),
      updatedBy: user.uid,
    });
  }

  await logAdminAction('import', 'backup', `Restauração completa (${payload.modules?.length || 0} módulos)`);
}

export async function fetchAllAdmins(): Promise<AdminRecord[]> {
  try {
    const snap = await getDocs(collection(db, 'admins'));
    return snap.docs.map((d) => ({ ...(d.data() as AdminRecord), uid: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}
