import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import {
  AcademySettings,
  AuditLog,
  BOOTSTRAPPED_ADMIN_EMAIL,
  BlockProgress,
  DEFAULT_EMBLEM_URL,
  FlaggedQuestion,
  Level,
  Module,
  Question,
  QuestionAttempt,
  SimuladoSession,
  SimuladoTemplate,
  StudyBlock,
  Subject,
} from '../types';

const DEFAULT_SETTINGS: AcademySettings = {
  id: 'main',
  institutionName: 'Academia do Bombeiro',
  subtitle: 'Base Técnica e Científica em Bombeiro Civil',
  logoUrl: DEFAULT_EMBLEM_URL,
  primaryColor: '#DC2626',
  secondaryColor: '#EA580C',
  institutionalInfo:
    'Ambiente modular de estudo contínuo voltado à consulta técnica, revisão normativa e prática teórica em Bombeiro Civil.',
  normDisclaimer:
    'Consulte sempre as Instruções Técnicas do Corpo de Bombeiros do seu estado e as normas ABNT vigentes.',
  updatedBy: '',
};

interface AcademyContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isBootstrappedAdmin: boolean;
  viewMode: 'student' | 'admin';
  setViewMode: (mode: 'student' | 'admin') => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  settings: AcademySettings;
  levels: Level[];
  modules: Module[];
  subjects: Subject[];
  studyBlocks: StudyBlock[];
  questions: Question[];
  simulados: SimuladoTemplate[];
  blockProgress: Record<string, BlockProgress>;
  questionAttempts: QuestionAttempt[];
  flaggedQuestions: Record<string, FlaggedQuestion>;
  simuladoSessions: SimuladoSession[];
  auditLogs: AuditLog[];
  dataLoading: boolean;
}

const AcademyContext = createContext<AcademyContextValue | null>(null);

export const AcademyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isBootstrappedAdmin, setIsBootstrappedAdmin] = useState(false);
  const [viewMode, setViewMode] = useState<'student' | 'admin'>('student');
  const [dataLoading, setDataLoading] = useState(true);

  const [settings, setSettings] = useState<AcademySettings>(DEFAULT_SETTINGS);
  const [levels, setLevels] = useState<Level[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [studyBlocks, setStudyBlocks] = useState<StudyBlock[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [simulados, setSimulados] = useState<SimuladoTemplate[]>([]);
  const [blockProgress, setBlockProgress] = useState<Record<string, BlockProgress>>({});
  const [questionAttempts, setQuestionAttempts] = useState<QuestionAttempt[]>([]);
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, FlaggedQuestion>>({});
  const [simuladoSessions, setSimuladoSessions] = useState<SimuladoSession[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    testConnection();
    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const bootstrapped =
          (firebaseUser.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
          firebaseUser.emailVerified === true;
        setIsBootstrappedAdmin(bootstrapped);

        let adminFlag = bootstrapped;
        if (!adminFlag) {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
            adminFlag = adminDoc.exists();
          } catch {
            adminFlag = false;
          }
        }
        setIsAdmin(adminFlag);

        // Ensure user profile exists
        try {
          const userRef = doc(db, 'users', firebaseUser.uid);
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              uid: firebaseUser.uid,
              displayName: (firebaseUser.displayName || firebaseUser.email || 'Estudante').slice(0, 120),
              email: (firebaseUser.email || '').slice(0, 200),
              photoURL: (firebaseUser.photoURL || '').slice(0, 1000),
              role: 'student',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.error('Erro ao verificar perfil do usuário:', err);
        }
      } else {
        setIsAdmin(false);
        setIsBootstrappedAdmin(false);
        setViewMode('student');
        setDataLoading(false);
      }
      setAuthReady(true);
    });

    return () => unsubAuth();
  }, []);

  // Apply dynamic institution primary/secondary colors to CSS custom properties
  useEffect(() => {
    document.documentElement.style.setProperty('--academy-primary', settings.primaryColor || '#DC2626');
    document.documentElement.style.setProperty('--academy-secondary', settings.secondaryColor || '#EA580C');
  }, [settings.primaryColor, settings.secondaryColor]);

  // Attach real-time Firestore listeners ONLY after authentication is ready
  useEffect(() => {
    if (!authReady || !user) return;
    setDataLoading(true);
    const unsubs: (() => void)[] = [];

    // 1. Academy Settings
    unsubs.push(
      onSnapshot(
        doc(db, 'academySettings', 'main'),
        (snap) => {
          if (snap.exists()) {
            setSettings({ ...(snap.data() as AcademySettings), id: snap.id });
          } else {
            setSettings(DEFAULT_SETTINGS);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'academySettings/main')
      )
    );

    // Helper: Bootstrapped admin lists all (including drafts); others list published only
    const levelsQ = isBootstrappedAdmin
      ? collection(db, 'levels')
      : query(collection(db, 'levels'), where('published', '==', true));

    unsubs.push(
      onSnapshot(
        levelsQ,
        (snap) => {
          const items = snap.docs
            .map((d) => ({ ...(d.data() as Omit<Level, 'id'>), id: d.id }))
            .sort((a, b) => a.order - b.order);
          setLevels(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'levels')
      )
    );

    const modulesQ = isBootstrappedAdmin
      ? collection(db, 'modules')
      : query(collection(db, 'modules'), where('published', '==', true));

    unsubs.push(
      onSnapshot(
        modulesQ,
        (snap) => {
          const items = snap.docs
            .map((d) => ({ ...(d.data() as Omit<Module, 'id'>), id: d.id }))
            .sort((a, b) => a.order - b.order);
          setModules(items);
          setDataLoading(false);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'modules')
      )
    );

    const subjectsQ = isBootstrappedAdmin
      ? collection(db, 'subjects')
      : query(collection(db, 'subjects'), where('published', '==', true));

    unsubs.push(
      onSnapshot(
        subjectsQ,
        (snap) => {
          const items = snap.docs
            .map((d) => ({ ...(d.data() as Omit<Subject, 'id'>), id: d.id }))
            .sort((a, b) => a.order - b.order);
          setSubjects(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'subjects')
      )
    );

    const blocksQ = isBootstrappedAdmin
      ? collection(db, 'studyBlocks')
      : query(collection(db, 'studyBlocks'), where('status', '==', 'published'));

    unsubs.push(
      onSnapshot(
        blocksQ,
        (snap) => {
          const items = snap.docs
            .map((d) => ({ ...(d.data() as Omit<StudyBlock, 'id'>), id: d.id }))
            .sort((a, b) => a.order - b.order);
          setStudyBlocks(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'studyBlocks')
      )
    );

    const questionsQ = isBootstrappedAdmin
      ? collection(db, 'questions')
      : query(collection(db, 'questions'), where('status', '==', 'published'));

    unsubs.push(
      onSnapshot(
        questionsQ,
        (snap) => {
          const items = snap.docs.map((d) => ({
            ...(d.data() as Omit<Question, 'id'>),
            id: d.id,
          }));
          setQuestions(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'questions')
      )
    );

    const simuladosQ = isBootstrappedAdmin
      ? collection(db, 'simulados')
      : query(collection(db, 'simulados'), where('published', '==', true));

    unsubs.push(
      onSnapshot(
        simuladosQ,
        (snap) => {
          const items = snap.docs.map((d) => ({
            ...(d.data() as Omit<SimuladoTemplate, 'id'>),
            id: d.id,
          }));
          setSimulados(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'simulados')
      )
    );

    // User Private Collections (strictly filtered by userId == user.uid to match Security Rules)
    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'users', user.uid, 'blockProgress'),
          where('userId', '==', user.uid)
        ),
        (snap) => {
          const map: Record<string, BlockProgress> = {};
          snap.docs.forEach((d) => {
            map[d.id] = { ...(d.data() as Omit<BlockProgress, 'id'>), id: d.id };
          });
          setBlockProgress(map);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/blockProgress`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'users', user.uid, 'questionAttempts'),
          where('userId', '==', user.uid)
        ),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ ...(d.data() as Omit<QuestionAttempt, 'id'>), id: d.id }))
            .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
          setQuestionAttempts(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/questionAttempts`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'users', user.uid, 'flaggedQuestions'),
          where('userId', '==', user.uid)
        ),
        (snap) => {
          const map: Record<string, FlaggedQuestion> = {};
          snap.docs.forEach((d) => {
            map[d.id] = { ...(d.data() as Omit<FlaggedQuestion, 'id'>), id: d.id };
          });
          setFlaggedQuestions(map);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/flaggedQuestions`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'users', user.uid, 'simuladoSessions'),
          where('userId', '==', user.uid)
        ),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ ...(d.data() as Omit<SimuladoSession, 'id'>), id: d.id }))
            .sort((a, b) => (b.completedAt?.toMillis() || 0) - (a.completedAt?.toMillis() || 0));
          setSimuladoSessions(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/simuladoSessions`)
      )
    );

    if (isBootstrappedAdmin) {
      unsubs.push(
        onSnapshot(
          collection(db, 'auditLogs'),
          (snap) => {
            const items = snap.docs
              .map((d) => ({ ...(d.data() as Omit<AuditLog, 'id'>), id: d.id }))
              .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0))
              .slice(0, 30);
            setAuditLogs(items);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'auditLogs')
        )
      );
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, user, isBootstrappedAdmin]);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AcademyContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        isBootstrappedAdmin,
        viewMode,
        setViewMode,
        signInWithGoogle,
        logout,
        settings,
        levels,
        modules,
        subjects,
        studyBlocks,
        questions,
        simulados,
        blockProgress,
        questionAttempts,
        flaggedQuestions,
        simuladoSessions,
        auditLogs,
        dataLoading,
      }}
    >
      {children}
    </AcademyContext.Provider>
  );
};

export function useAcademy(): AcademyContextValue {
  const ctx = useContext(AcademyContext);
  if (!ctx) throw new Error('useAcademy deve ser usado dentro de AcademyProvider');
  return ctx;
}
