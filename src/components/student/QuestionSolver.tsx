import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Flag,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import {
  recordQuestionAttempt,
  saveSimuladoSession,
  toggleFlagQuestion,
} from '../../lib/firestoreService';
import { Question, QuizMode, SimuladoScopeType } from '../../types';

interface QuestionSolverProps {
  title: string;
  questionsList: Question[];
  mode: QuizMode;
  simuladoId?: string;
  scopeType?: SimuladoScopeType;
  timeLimitMinutes?: number;
  allowModeSwitch?: boolean;
  initialImmediateFeedback?: boolean;
  onExit: () => void;
}

interface AnswerState {
  answer: string;
  matchingMap: Record<string, string>;
  confirmed: boolean;
  isCorrect: boolean;
  selfEvaluated: boolean;
  recorded?: boolean;
  timeSpentSeconds: number;
}

function normalizeText(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export const QuestionSolver: React.FC<QuestionSolverProps> = ({
  title,
  questionsList,
  mode,
  simuladoId = '',
  scopeType = 'custom',
  timeLimitMinutes = 0,
  allowModeSwitch = true,
  initialImmediateFeedback = true,
  onExit,
}) => {
  const { flaggedQuestions, levels } = useAcademy();
  const [immediateFeedback, setImmediateFeedback] = useState(initialImmediateFeedback);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [finished, setFinished] = useState(false);
  const [pendingWrittenReview, setPendingWrittenReview] = useState(false);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [questionStartSec, setQuestionStartSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const currentQuestion = questionsList[currentIdx];

  const isExactShortAnswerMatch = (q: Question, rawAnswer: string): boolean => {
    const accepted = q.correctAnswer
      .split('|')
      .map((a) => normalizeText(a))
      .filter(Boolean);
    const userNorm = normalizeText(rawAnswer);
    return Boolean(userNorm) && accepted.includes(userNorm);
  };

  const formatExpectedAnswer = (q: Question): string => {
    if (q.type === 'multiple_choice' || q.type === 'true_false') {
      return q.options.find((o) => o.id === q.correctAnswer)?.text || q.correctAnswer;
    }
    if (q.type === 'short_answer') {
      return q.correctAnswer
        .split('|')
        .map((part) => part.trim())
        .filter(Boolean)
        .join('  /  ');
    }
    if (q.type === 'matching' && q.matchingPairs.length > 0) {
      return q.matchingPairs.map((p) => `${p.left} → ${p.right}`).join(' · ');
    }
    return q.correctAnswer;
  };

  // Timer
  useEffect(() => {
    if (finished || pendingWrittenReview || questionsList.length === 0) return;
    const timer = setInterval(() => {
      setTotalSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [finished, pendingWrittenReview, questionsList.length]);

  // Auto-submit if timeLimitMinutes expires
  useEffect(() => {
    if (
      timeLimitMinutes > 0 &&
      !finished &&
      !pendingWrittenReview &&
      totalSeconds >= timeLimitMinutes * 60
    ) {
      handleFinishSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalSeconds, timeLimitMinutes, finished, pendingWrittenReview]);

  const shuffledRightOptions = useMemo(() => {
    if (!currentQuestion || currentQuestion.type !== 'matching') return [];
    const rights = currentQuestion.matchingPairs.map((p) => p.right);
    return [...rights].sort((a, b) => a.localeCompare(b));
  }, [currentQuestion]);

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  if (questionsList.length === 0) {
    return (
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-8 text-center space-y-4">
        <p className="text-slate-300">Nenhuma questão encontrada para os critérios selecionados.</p>
        <button
          onClick={onExit}
          className="px-4 py-2 rounded-lg bg-[#1F2430] hover:bg-[#2A3140] text-sm font-medium text-white transition-colors"
        >
          Voltar
        </button>
      </div>
    );
  }

  const currentState: AnswerState = answers[currentQuestion.id] || {
    answer: '',
    matchingMap: {},
    confirmed: false,
    isCorrect: false,
    selfEvaluated: false,
    timeSpentSeconds: 0,
  };

  const updateAnswerDraft = (patch: Partial<AnswerState>) => {
    if (currentState.confirmed && immediateFeedback) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...currentState,
        ...patch,
      },
    }));
  };

  const evaluateQuestion = (q: Question, st: AnswerState): { isCorrect: boolean; serialized: string } => {
    if (q.type === 'multiple_choice' || q.type === 'true_false') {
      return {
        isCorrect: st.answer === q.correctAnswer,
        serialized: st.answer,
      };
    }
    if (q.type === 'short_answer') {
      if (st.selfEvaluated) {
        return {
          isCorrect: st.isCorrect,
          serialized: st.answer,
        };
      }
      return {
        isCorrect: isExactShortAnswerMatch(q, st.answer),
        serialized: st.answer,
      };
    }
    if (q.type === 'matching') {
      let allMatch = q.matchingPairs.length > 0;
      for (const pair of q.matchingPairs) {
        if (st.matchingMap[pair.left] !== pair.right) {
          allMatch = false;
          break;
        }
      }
      return {
        isCorrect: allMatch,
        serialized: JSON.stringify(st.matchingMap),
      };
    }
    // Essay: evaluated manually via self-evaluation
    return {
      isCorrect: st.selfEvaluated ? st.isCorrect : false,
      serialized: st.answer,
    };
  };

  const needsManualSelfReview = (q: Question, st?: AnswerState): boolean => {
    if (!st || st.selfEvaluated) return false;
    if (q.type === 'essay') {
      return Boolean(st.answer.trim());
    }
    if (q.type === 'short_answer') {
      return Boolean(st.answer.trim()) && !isExactShortAnswerMatch(q, st.answer);
    }
    return false;
  };

  const handleConfirmCurrent = async () => {
    const spent = Math.max(1, totalSeconds - questionStartSec);

    if (currentQuestion.type === 'short_answer') {
      const exactMatch = isExactShortAnswerMatch(currentQuestion, currentState.answer);
      if (!exactMatch) {
        // Abre a etapa de auto-revisão sem marcar como errada automaticamente
        setAnswers((prev) => ({
          ...prev,
          [currentQuestion.id]: {
            ...currentState,
            confirmed: true,
            selfEvaluated: false,
            timeSpentSeconds: spent,
          },
        }));
        return;
      }
    }

    const { isCorrect, serialized } = evaluateQuestion(currentQuestion, currentState);
    const shouldRecordNow = currentQuestion.type !== 'essay';

    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...currentState,
        confirmed: true,
        isCorrect,
        recorded: shouldRecordNow,
        timeSpentSeconds: spent,
      },
    }));

    if (shouldRecordNow) {
      await recordQuestionAttempt({
        question: currentQuestion,
        selectedAnswer: serialized,
        isCorrect,
        selfEvaluated: false,
        timeSpentSeconds: spent,
        mode,
        simuladoSessionId: simuladoId,
      });
    }
  };

  const handleRevealShortAnswerForSelfReview = () => {
    const spent = Math.max(1, totalSeconds - questionStartSec);
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...currentState,
        confirmed: true,
        selfEvaluated: false,
        recorded: false,
        timeSpentSeconds: spent,
      },
    }));
  };

  const handleWrittenSelfGrade = async (markedCorrect: boolean) => {
    const spent = Math.max(1, currentState.timeSpentSeconds || totalSeconds - questionStartSec);
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...currentState,
        confirmed: true,
        isCorrect: markedCorrect,
        selfEvaluated: true,
        recorded: true,
        timeSpentSeconds: spent,
      },
    }));
    await recordQuestionAttempt({
      question: currentQuestion,
      selectedAnswer: currentState.answer.trim() || '(Sem resposta escrita)',
      isCorrect: markedCorrect,
      selfEvaluated: true,
      timeSpentSeconds: spent,
      mode,
      simuladoSessionId: simuladoId,
    });
  };

  const handleGoToIndex = (idx: number) => {
    setCurrentIdx(idx);
    setQuestionStartSec(totalSeconds);
  };

  const finalizeAndSaveSession = async (currentAnswersMap: Record<string, AnswerState>) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const updatedAnswers = { ...currentAnswersMap };
      const wrongIds: string[] = [];
      let correctCount = 0;

      for (const q of questionsList) {
        const st = updatedAnswers[q.id] || {
          answer: '',
          matchingMap: {},
          confirmed: false,
          isCorrect: false,
          selfEvaluated: false,
          timeSpentSeconds: 0,
        };
        const { isCorrect, serialized } = evaluateQuestion(q, st);
        if (!st.recorded) {
          const willSave = Boolean(serialized || mode === 'simulado' || !immediateFeedback);
          updatedAnswers[q.id] = {
            ...st,
            confirmed: true,
            isCorrect,
            recorded: willSave,
          };
          if (willSave) {
            await recordQuestionAttempt({
              question: q,
              selectedAnswer: serialized || '(Não respondida)',
              isCorrect,
              selfEvaluated: st.selfEvaluated,
              timeSpentSeconds:
                st.timeSpentSeconds ||
                Math.max(1, Math.round(totalSeconds / questionsList.length)),
              mode,
              simuladoSessionId: simuladoId,
            });
          }
        }
        if (isCorrect) {
          correctCount++;
        } else {
          wrongIds.push(q.id);
        }
      }

      setAnswers(updatedAnswers);

      if (mode === 'simulado') {
        const accuracy = Math.round((correctCount / questionsList.length) * 100);
        await saveSimuladoSession({
          simuladoId: simuladoId || 'custom_simulado',
          title,
          scopeType,
          totalQuestions: questionsList.length,
          correctCount,
          wrongCount: questionsList.length - correctCount,
          accuracy,
          durationSeconds: totalSeconds,
          wrongQuestionIds: wrongIds,
        });
      }
      setPendingWrittenReview(false);
      setFinished(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishSession = async () => {
    if (submitting) return;
    const pendingWritten = questionsList.filter((q) =>
      needsManualSelfReview(q, answers[q.id])
    );
    if (pendingWritten.length > 0) {
      setPendingWrittenReview(true);
      return;
    }
    await finalizeAndSaveSession(answers);
  };

  const handleRestart = () => {
    setAnswers({});
    setCurrentIdx(0);
    setTotalSeconds(0);
    setQuestionStartSec(0);
    setPendingWrittenReview(false);
    setFinished(false);
  };

  // --- Pre-Report Written Self-Review Screen (for Feedback ao Final / Simulado) ---
  if (pendingWrittenReview) {
    const writtenToReview = questionsList.filter((q) => {
      const st = answers[q.id];
      if (!st || st.recorded || !st.answer.trim()) return false;
      if (q.type === 'essay') return true;
      if (q.type === 'short_answer') return !isExactShortAnswerMatch(q, st.answer);
      return false;
    });
    const allEvaluated = writtenToReview.every((q) => answers[q.id]?.selfEvaluated);

    return (
      <div className="space-y-6">
        <div className="bg-[#14171E] border border-orange-500/40 rounded-xl p-6 space-y-2">
          <p className="text-xs font-medium text-orange-400">Auto-Revisão das Respostas Escritas</p>
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Compare suas respostas objetivas e discursivas com o gabarito abaixo. Como você pode ter explicado com palavras diferentes, avalie manualmente cada questão antes de gerar o relatório final.
          </p>
        </div>

        <div className="space-y-4">
          {writtenToReview.map((q, idx) => {
            const st = answers[q.id];
            return (
              <div
                key={q.id}
                className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-4"
              >
                <div className="space-y-1">
                  <div className="text-xs text-slate-400">
                    Questão Escrita #{idx + 1} ·{' '}
                    {q.type === 'short_answer' ? 'Resposta Curta / Objetiva' : 'Discursiva'}
                  </div>
                  <p className="text-base font-medium text-white leading-relaxed">{q.prompt}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-[#0E1117] border border-[#242936] space-y-1">
                    <div className="text-xs font-semibold text-slate-400">Sua resposta</div>
                    <p className="text-sm text-slate-100 whitespace-pre-wrap">{st?.answer}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-[#0E1117] border border-emerald-500/30 space-y-1.5">
                    <div className="text-xs font-semibold text-emerald-400">
                      Resposta / Padrão esperado
                    </div>
                    <p className="text-sm text-slate-100 leading-relaxed">
                      {formatExpectedAnswer(q)}
                    </p>
                    {q.explanation && (
                      <p className="text-xs text-slate-400 leading-relaxed">{q.explanation}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#222732]">
                  <span className="text-xs text-slate-300">
                    Sua resposta contemplou o conceito esperado?
                  </span>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: {
                            ...prev[q.id],
                            confirmed: true,
                            selfEvaluated: true,
                            isCorrect: true,
                          },
                        }))
                      }
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        st?.selfEvaluated && st.isCorrect
                          ? 'bg-emerald-600 text-white ring-2 ring-emerald-400/50'
                          : 'bg-[#1C2029] hover:bg-emerald-700/40 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      Sim, acertei
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: {
                            ...prev[q.id],
                            confirmed: true,
                            selfEvaluated: true,
                            isCorrect: false,
                          },
                        }))
                      }
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        st?.selfEvaluated && !st.isCorrect
                          ? 'bg-red-600 text-white ring-2 ring-red-400/50'
                          : 'bg-[#1C2029] hover:bg-red-700/40 text-red-300 border border-red-500/30'
                      }`}
                    >
                      Não, preciso revisar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={!allEvaluated || submitting}
            onClick={() => finalizeAndSaveSession(answers)}
            className="px-6 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold text-white transition-colors"
          >
            {submitting
              ? 'Salvando Relatório...'
              : allEvaluated
              ? 'Concluir Auto-Revisão e Gerar Relatório'
              : 'Avalie todas as questões acima para concluir'}
          </button>
        </div>
      </div>
    );
  }

  // --- Summary Report Screen ---
  if (finished) {
    const results = questionsList.map((q) => {
      const st = answers[q.id];
      const evalRes = st
        ? evaluateQuestion(q, st)
        : { isCorrect: false, serialized: '' };
      return { q, st, isCorrect: st?.isCorrect ?? evalRes.isCorrect };
    });
    const correctCount = results.filter((r) => r.isCorrect).length;
    const wrongResults = results.filter((r) => !r.isCorrect);
    const accuracy = Math.round((correctCount / questionsList.length) * 100);

    return (
      <div className="space-y-6">
        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#222732] pb-5">
            <div>
              <p className="text-xs text-slate-400 mb-1">Relatório de Desempenho</p>
              <h2 className="text-2xl font-bold text-white">{title}</h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleRestart}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1F2430] hover:bg-[#2A3140] text-sm font-medium text-slate-100 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Refazer Questões
              </button>
              <button
                onClick={onExit}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-sm font-medium text-white transition-colors"
              >
                Concluir e Voltar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-[#0E1117] border border-[#222732]">
              <div className="text-xs text-slate-400">Aproveitamento</div>
              <div className="mt-1 text-3xl font-bold text-white tabular-nums font-mono">
                {accuracy}%
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#0E1117] border border-[#222732]">
              <div className="text-xs text-emerald-400">Acertos</div>
              <div className="mt-1 text-3xl font-bold text-emerald-400 tabular-nums font-mono">
                {correctCount}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#0E1117] border border-[#222732]">
              <div className="text-xs text-red-400">Erros</div>
              <div className="mt-1 text-3xl font-bold text-red-400 tabular-nums font-mono">
                {wrongResults.length}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#0E1117] border border-[#222732]">
              <div className="text-xs text-slate-400">Tempo Gasto</div>
              <div className="mt-1 text-3xl font-bold text-slate-100 tabular-nums font-mono">
                {formatDuration(totalSeconds)}
              </div>
            </div>
          </div>
        </div>

        {/* Review All / Wrong Questions */}
        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-5">
          <h3 className="text-lg font-semibold text-white">
            {wrongResults.length > 0
              ? `Revisão das Questões Erradas (${wrongResults.length})`
              : 'Todas as questões foram respondidas corretamente'}
          </h3>

          <div className="divide-y divide-[#222732]">
            {results.map(({ q, st, isCorrect }, idx) => (
              <div key={q.id} className="py-5 first:pt-0 last:pb-0 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
                      <span>Questão {idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span className={isCorrect ? 'text-emerald-400 font-medium' : 'text-red-400 font-medium'}>
                        {isCorrect ? 'Correta' : 'Incorreta'}
                      </span>
                      {st?.selfEvaluated && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-400">Autoavaliada</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm sm:text-base font-medium text-white leading-relaxed">
                      {q.prompt}
                    </p>
                  </div>
                  {isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-1" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-1" />
                  )}
                </div>

                {st?.answer && (
                  <p className="text-xs text-slate-400">
                    Sua resposta:{' '}
                    <span className="text-slate-200 font-medium">
                      {q.type === 'multiple_choice' || q.type === 'true_false'
                        ? q.options.find((o) => o.id === st.answer)?.text || st.answer
                        : st.answer}
                    </span>
                  </p>
                )}

                <div className="p-4 rounded-lg bg-[#0E1117] border border-[#222732] space-y-2 text-sm">
                  <div className="text-xs font-semibold text-emerald-400">
                    Gabarito: {formatExpectedAnswer(q)}
                  </div>
                  {q.explanation && (
                    <p className="text-slate-300 leading-relaxed">{q.explanation}</p>
                  )}
                  {q.reference && (
                    <p className="text-xs text-slate-400">Referência: {q.reference}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const isFlagged = Boolean(flaggedQuestions[currentQuestion.id]);
  const difficultyLabel =
    currentQuestion.difficulty === 'easy'
      ? 'Fácil'
      : currentQuestion.difficulty === 'medium'
      ? 'Média'
      : 'Difícil';
  const typeLabel = {
    multiple_choice: 'Múltipla Escolha',
    true_false: 'Verdadeiro ou Falso',
    short_answer: 'Resposta Curta',
    essay: 'Discursiva',
    matching: 'Associação',
  }[currentQuestion.type];
  const levelNames = currentQuestion.levelIds
    .map((lid) => levels.find((l) => l.id === lid)?.code)
    .filter(Boolean)
    .join(', ');

  const remainingSeconds =
    timeLimitMinutes > 0 ? Math.max(0, timeLimitMinutes * 60 - totalSeconds) : null;

  return (
    <div className="space-y-5">
      {/* Top Quiz Control Bar */}
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onExit}
            className="p-2 rounded-lg bg-[#1C2029] hover:bg-[#252B37] text-slate-300 transition-colors shrink-0"
            title="Sair da resolução"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white truncate">{title}</h2>
            <div className="text-xs text-slate-400 flex items-center gap-2 tabular-nums">
              <span>
                Questão {currentIdx + 1} de {questionsList.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{typeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>Dificuldade {difficultyLabel}</span>
              {levelNames && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{levelNames}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {allowModeSwitch && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0E1117] border border-[#242936]">
              <button
                onClick={() => setImmediateFeedback(true)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  immediateFeedback
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Feedback Imediato
              </button>
              <button
                onClick={() => setImmediateFeedback(false)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  !immediateFeedback
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Feedback ao Final
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1117] border border-[#242936] font-mono text-xs tabular-nums text-slate-200">
            <Clock className="w-3.5 h-3.5 text-orange-400" />
            <span>
              {remainingSeconds !== null
                ? `Restante: ${formatDuration(remainingSeconds)}`
                : formatDuration(totalSeconds)}
            </span>
          </div>
        </div>
      </div>

      {/* Question Index Bar */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {questionsList.map((q, idx) => {
          const st = answers[q.id];
          const isCurrent = idx === currentIdx;
          const isQuestionFlagged = Boolean(flaggedQuestions[q.id]);
          let btnStyle = 'bg-[#14171E] border-[#262B36] text-slate-400 hover:text-white';
          if (isCurrent) {
            btnStyle = 'bg-orange-600 border-orange-500 text-white';
          } else if (st?.confirmed && immediateFeedback) {
            btnStyle = st.isCorrect
              ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
              : 'bg-red-950/50 border-red-500/40 text-red-300';
          } else if (st?.answer || Object.keys(st?.matchingMap || {}).length > 0) {
            btnStyle = 'bg-[#1D2330] border-slate-600 text-slate-100';
          }

          return (
            <button
              key={q.id}
              onClick={() => handleGoToIndex(idx)}
              className={`relative w-9 h-9 rounded-lg border text-xs font-mono tabular-nums font-medium transition-colors ${btnStyle}`}
            >
              {idx + 1}
              {isQuestionFlagged && (
                <Bookmark className="w-2.5 h-2.5 text-amber-400 fill-amber-400 absolute -top-1 -right-1" />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Question Card */}
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <p className="text-base sm:text-lg font-medium text-white leading-relaxed whitespace-pre-wrap">
            {currentQuestion.prompt}
          </p>
          <button
            onClick={() => toggleFlagQuestion(currentQuestion.id, isFlagged)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors shrink-0 ${
              isFlagged
                ? 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                : 'bg-[#1A1F29] border-[#2A3140] text-slate-300 hover:text-white'
            }`}
          >
            <Flag className="w-3.5 h-3.5" />
            <span>{isFlagged ? 'Marcada p/ Revisão' : 'Marcar Revisão'}</span>
          </button>
        </div>

        {/* Multiple Choice & True/False */}
        {(currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'true_false') && (
          <div className="space-y-3">
            {(currentQuestion.options.length > 0
              ? currentQuestion.options
              : [
                  { id: 'true', text: 'Verdadeiro', wrongJustification: '' },
                  { id: 'false', text: 'Falso', wrongJustification: '' },
                ]
            ).map((opt, idx) => {
              const selected = currentState.answer === opt.id;
              const showCorrection = currentState.confirmed && immediateFeedback;
              const isCorrectOption = opt.id === currentQuestion.correctAnswer;

              let borderClass = 'border-[#262B36] bg-[#0E1117] hover:border-slate-500';
              if (showCorrection) {
                if (isCorrectOption) {
                  borderClass = 'border-emerald-500/60 bg-emerald-950/25';
                } else if (selected) {
                  borderClass = 'border-red-500/60 bg-red-950/25';
                }
              } else if (selected) {
                borderClass = 'border-orange-500 bg-orange-950/20';
              }

              return (
                <div key={opt.id} className="space-y-1.5">
                  <button
                    type="button"
                    disabled={showCorrection}
                    onClick={() => updateAnswerDraft({ answer: opt.id })}
                    className={`w-full text-left p-4 rounded-lg border transition-colors flex items-start gap-3.5 ${borderClass}`}
                  >
                    <span className="w-6 h-6 rounded-md bg-[#1B202A] border border-[#2D3442] text-xs font-mono flex items-center justify-center shrink-0 mt-0.5 text-slate-300">
                      {currentQuestion.type === 'true_false'
                        ? opt.id === 'true'
                          ? 'V'
                          : 'F'
                        : String.fromCharCode(65 + idx)}
                    </span>
                    <span className="text-sm sm:text-[15px] text-slate-100 leading-relaxed flex-1">
                      {opt.text}
                    </span>
                    {showCorrection && isCorrectOption && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    )}
                    {showCorrection && selected && !isCorrectOption && (
                      <XCircle className="w-5 h-5 text-red-400 shrink-0" />
                    )}
                  </button>
                  {showCorrection && opt.wrongJustification && !isCorrectOption && (
                    <p className="text-xs text-slate-400 pl-3">{opt.wrongJustification}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Short Answer */}
        {currentQuestion.type === 'short_answer' && (
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-400">
              Digite sua resposta objetiva (você poderá comparar com o gabarito na auto-revisão se usar outras palavras):
            </label>
            <input
              type="text"
              disabled={currentState.confirmed && immediateFeedback}
              value={currentState.answer}
              onChange={(e) => updateAnswerDraft({ answer: e.target.value })}
              placeholder="Escreva o termo técnico, valor ou resposta..."
              className="w-full px-4 py-3 rounded-lg bg-[#0E1117] border border-[#2A3140] focus:border-orange-500 focus:outline-none text-sm text-white"
            />
          </div>
        )}

        {/* Essay */}
        {currentQuestion.type === 'essay' && (
          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-400">
              Desenvolva sua resposta discursiva abaixo e compare com o padrão de correção:
            </label>
            <textarea
              rows={4}
              disabled={currentState.confirmed && immediateFeedback}
              value={currentState.answer}
              onChange={(e) => updateAnswerDraft({ answer: e.target.value })}
              placeholder="Redija sua fundamentação técnica..."
              className="w-full px-4 py-3 rounded-lg bg-[#0E1117] border border-[#2A3140] focus:border-orange-500 focus:outline-none text-sm text-white leading-relaxed"
            />
          </div>
        )}

        {/* Matching */}
        {currentQuestion.type === 'matching' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-400">
              Selecione a correspondência correta para cada item à esquerda:
            </p>
            {currentQuestion.matchingPairs.map((pair) => {
              const chosen = currentState.matchingMap[pair.left] || '';
              const showCorrection = currentState.confirmed && immediateFeedback;
              const isPairCorrect = chosen === pair.right;
              return (
                <div
                  key={pair.id}
                  className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center p-3 rounded-lg bg-[#0E1117] border border-[#242936]"
                >
                  <div className="text-sm font-medium text-slate-100">{pair.left}</div>
                  <div className="flex items-center gap-2">
                    <select
                      disabled={showCorrection}
                      value={chosen}
                      onChange={(e) =>
                        updateAnswerDraft({
                          matchingMap: {
                            ...currentState.matchingMap,
                            [pair.left]: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#161A22] border border-[#2D3442] text-sm text-slate-100 focus:border-orange-500 focus:outline-none"
                    >
                      <option value="">Selecionar correspondência...</option>
                      {shuffledRightOptions.map((rOpt, i) => (
                        <option key={i} value={rOpt}>
                          {rOpt}
                        </option>
                      ))}
                    </select>
                    {showCorrection &&
                      (isPairCorrect ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-400 shrink-0" />
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Action & Immediate Feedback */}
        {immediateFeedback && !currentState.confirmed && (
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {currentQuestion.type === 'essay' ? (
              <button
                onClick={() => updateAnswerDraft({ confirmed: true })}
                className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-sm font-semibold text-white transition-colors"
              >
                Conferir Resposta Modelo
              </button>
            ) : currentQuestion.type === 'short_answer' ? (
              <>
                <button
                  onClick={handleConfirmCurrent}
                  disabled={!currentState.answer.trim()}
                  className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold text-white transition-colors"
                >
                  Verificar Resposta
                </button>
                <button
                  type="button"
                  onClick={handleRevealShortAnswerForSelfReview}
                  className="px-4 py-2.5 rounded-lg bg-[#1C2029] hover:bg-[#252B37] border border-[#2D3442] text-xs font-medium text-slate-300 transition-colors"
                >
                  Não sei / Ver Gabarito
                </button>
              </>
            ) : (
              <button
                onClick={handleConfirmCurrent}
                disabled={
                  currentQuestion.type === 'matching'
                    ? Object.keys(currentState.matchingMap).length <
                      currentQuestion.matchingPairs.length
                    : !currentState.answer.trim()
                }
                className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold text-white transition-colors"
              >
                Confirmar Resposta
              </button>
            )}
          </div>
        )}

        {/* Self-Evaluation Prompt (for Essay and non-verbatim Short Answer) */}
        {immediateFeedback &&
          (currentQuestion.type === 'essay' ||
            (currentQuestion.type === 'short_answer' &&
              !isExactShortAnswerMatch(currentQuestion, currentState.answer))) &&
          currentState.confirmed &&
          !currentState.selfEvaluated && (
            <div className="p-5 rounded-lg bg-[#0E1117] border border-orange-500/35 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-orange-300">
                  Auto-Revisão — Compare com o Gabarito
                </span>
                {currentQuestion.type === 'short_answer' && (
                  <span className="text-[11px] text-slate-400">
                    Resposta com palavras diferentes do termo padrão
                  </span>
                )}
              </div>

              {currentState.answer.trim() && (
                <div className="text-xs text-slate-400">
                  Sua resposta:{' '}
                  <span className="text-slate-100 font-medium">{currentState.answer}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-emerald-400">
                  Resposta / Padrão Esperado
                </div>
                <p className="text-sm text-slate-100 leading-relaxed">
                  {formatExpectedAnswer(currentQuestion)}
                </p>
              </div>

              {currentQuestion.explanation && (
                <p className="text-sm text-slate-300 leading-relaxed">
                  {currentQuestion.explanation}
                </p>
              )}

              {currentQuestion.reference && (
                <p className="text-xs text-slate-400">
                  Fonte / Referência: {currentQuestion.reference}
                </p>
              )}

              <div className="pt-2 border-t border-[#222732] flex flex-wrap items-center gap-3">
                <span className="text-xs text-slate-300">
                  Autoavaliação: sua resposta está correta ou contemplou os pontos essenciais?
                </span>
                <button
                  onClick={() => handleWrittenSelfGrade(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white transition-colors"
                >
                  Sim, acertei
                </button>
                <button
                  onClick={() => handleWrittenSelfGrade(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-medium text-white transition-colors"
                >
                  Não, preciso revisar
                </button>
              </div>
            </div>
          )}

        {/* Immediate Feedback Box */}
        {currentState.confirmed &&
          immediateFeedback &&
          ((currentQuestion.type !== 'essay' &&
            !(
              currentQuestion.type === 'short_answer' &&
              !isExactShortAnswerMatch(currentQuestion, currentState.answer)
            )) ||
            currentState.selfEvaluated) && (
            <div
              className={`p-5 rounded-lg border space-y-2.5 ${
                currentState.isCorrect
                  ? 'bg-emerald-950/20 border-emerald-500/35'
                  : 'bg-red-950/20 border-red-500/35'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                {currentState.isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-300">
                      Resposta Correta
                      {currentState.selfEvaluated ? ' (confirmada na auto-revisão)' : ''}
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-red-400" />
                    <span className="text-red-300">
                      Resposta Incorreta
                      {currentState.selfEvaluated ? ' (marcada para revisão)' : ''}
                    </span>
                  </>
                )}
              </div>
              {!currentState.isCorrect && (
                <div className="text-xs text-slate-200">
                  Resposta esperada:{' '}
                  <span className="font-semibold text-emerald-300">
                    {formatExpectedAnswer(currentQuestion)}
                  </span>
                </div>
              )}
              {currentQuestion.explanation && (
                <p className="text-sm text-slate-200 leading-relaxed">
                  {currentQuestion.explanation}
                </p>
              )}
              {currentQuestion.reference && (
                <p className="text-xs text-slate-400">
                  Fonte / Referência: {currentQuestion.reference}
                </p>
              )}
            </div>
          )}

        {/* Bottom Prev / Next / Finish */}
        <div className="flex items-center justify-between pt-4 border-t border-[#222732]">
          <button
            disabled={currentIdx === 0}
            onClick={() => handleGoToIndex(currentIdx - 1)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A1F29] hover:bg-[#242A37] disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium text-slate-200 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Anterior
          </button>

          <div className="flex items-center gap-3">
            {currentIdx < questionsList.length - 1 ? (
              <button
                onClick={() => handleGoToIndex(currentIdx + 1)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1F2430] hover:bg-[#2A3140] text-sm font-medium text-white transition-colors"
              >
                Próxima
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleFinishSession}
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-sm font-semibold text-white transition-colors"
              >
                {submitting ? 'Salvando...' : 'Finalizar e Ver Relatório'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
