import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Flag,
  History,
  RotateCcw,
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { toggleFlagQuestion } from '../../lib/firestoreService';
import { Question } from '../../types';
import { QuestionSolver } from './QuestionSolver';

interface MyReviewsViewProps {
  onOpenBlock: (blockId: string) => void;
}

export const MyReviewsView: React.FC<MyReviewsViewProps> = ({ onOpenBlock }) => {
  const {
    modules,
    subjects,
    levels,
    studyBlocks,
    questions,
    blockProgress,
    questionAttempts,
    flaggedQuestions,
  } = useAcademy();

  const [tab, setTab] = useState<'wrong' | 'flagged' | 'completed' | 'analytics'>('wrong');
  const [retrySet, setRetrySet] = useState<{ title: string; list: Question[] } | null>(null);

  // Questions that the student answered wrongly at least once (preserving full attempt history!)
  const wrongQuestionsData = useMemo(() => {
    const wrongByQ: Record<string, { wrongCount: number; totalCount: number; lastCorrect: boolean }> = {};
    // questionAttempts is newest first
    questionAttempts.forEach((att) => {
      if (!wrongByQ[att.questionId]) {
        wrongByQ[att.questionId] = {
          wrongCount: 0,
          totalCount: 0,
          lastCorrect: att.isCorrect,
        };
      }
      wrongByQ[att.questionId].totalCount += 1;
      if (!att.isCorrect) wrongByQ[att.questionId].wrongCount += 1;
    });

    return questions
      .filter((q) => (wrongByQ[q.id]?.wrongCount || 0) > 0)
      .map((q) => ({ question: q, stats: wrongByQ[q.id] }));
  }, [questions, questionAttempts]);

  const flaggedQuestionsList = useMemo(() => {
    return Object.keys(flaggedQuestions)
      .map((qId) => questions.find((q) => q.id === qId))
      .filter((q): q is Question => Boolean(q));
  }, [flaggedQuestions, questions]);

  const completedBlocks = useMemo(() => {
    return studyBlocks.filter((b) => blockProgress[b.id]?.completed);
  }, [studyBlocks, blockProgress]);

  // Performance breakdown by Module, Subject, and Level
  const breakdown = useMemo(() => {
    const calcFor = (
      items: { id: string; label: string }[],
      getIds: (att: (typeof questionAttempts)[number]) => string[]
    ) => {
      return items
        .map((item) => {
          const matching = questionAttempts.filter((a) => getIds(a).includes(item.id));
          const total = matching.length;
          const correct = matching.filter((a) => a.isCorrect).length;
          const pct = total > 0 ? Math.round((correct / total) * 100) : null;
          return { ...item, total, correct, pct };
        })
        .sort((a, b) => (a.pct ?? 101) - (b.pct ?? 101));
    };

    return {
      byModule: calcFor(
        modules.map((m) => ({ id: m.id, label: m.title })),
        (a) => a.moduleIds
      ),
      bySubject: calcFor(
        subjects.map((s) => ({ id: s.id, label: s.title })),
        (a) => a.subjectIds
      ),
      byLevel: calcFor(
        levels.map((l) => ({ id: l.id, label: l.name })),
        (a) => a.levelIds
      ),
    };
  }, [modules, subjects, levels, questionAttempts]);

  const difficultSubjects = breakdown.bySubject.filter(
    (s) => s.pct !== null && s.pct < 70
  );

  if (retrySet) {
    return (
      <QuestionSolver
        title={retrySet.title}
        questionsList={retrySet.list}
        mode="review"
        onExit={() => setRetrySet(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white">Minhas Revisões</h1>
            <p className="text-sm text-slate-400 mt-1">
              Histórico completo preservado, revisão de erros, questões salvas e diagnóstico de dificuldades.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-400">
            {questionAttempts.length} tentativas registradas no histórico
          </div>
        </div>

        <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-[#0E1117] border border-[#242936] w-fit">
          {[
            { id: 'wrong', label: `Questões Erradas (${wrongQuestionsData.length})` },
            { id: 'flagged', label: `Marcadas (${flaggedQuestionsList.length})` },
            { id: 'completed', label: `Tópicos Concluídos (${completedBlocks.length})` },
            { id: 'analytics', label: 'Desempenho por Área' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Difficult Topics Alert Banner */}
      {difficultSubjects.length > 0 && (
        <div className="bg-[#14171E] border border-amber-500/35 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-amber-300">
                Assuntos que requerem atenção (aproveitamento abaixo de 70%)
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {difficultSubjects.map((s) => `${s.label} (${s.pct}%)`).join(' · ')}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              const targetIds = new Set(difficultSubjects.map((s) => s.id));
              const qList = questions.filter((q) =>
                q.subjectIds.some((sid) => targetIds.has(sid))
              );
              if (qList.length > 0) {
                setRetrySet({
                  title: 'Reforço — Assuntos com Maior Dificuldade',
                  list: qList,
                });
              }
            }}
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors"
          >
            Praticar Assuntos Críticos
          </button>
        </div>
      )}

      {/* Tab 1: Wrong Questions */}
      {tab === 'wrong' && (
        <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#222732] flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-white">
              Questões com Erros no Histórico
            </h2>
            {wrongQuestionsData.length > 0 && (
              <button
                onClick={() =>
                  setRetrySet({
                    title: 'Revisão — Questões Erradas',
                    list: wrongQuestionsData.map((w) => w.question),
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Refazer Todas ({wrongQuestionsData.length})
              </button>
            )}
          </div>

          {wrongQuestionsData.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              Nenhuma questão errada encontrada no seu histórico até o momento.
            </div>
          ) : (
            <div className="divide-y divide-[#202530]">
              {wrongQuestionsData.map(({ question, stats }) => (
                <div
                  key={question.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs text-slate-400 tabular-nums flex items-center gap-2">
                      <span>{stats.wrongCount} erro(s) em {stats.totalCount} tentativa(s)</span>
                      <span aria-hidden="true">·</span>
                      <span className={stats.lastCorrect ? 'text-emerald-400' : 'text-red-400'}>
                        Última tentativa: {stats.lastCorrect ? 'Acertou' : 'Errou'}
                      </span>
                    </div>
                    <p className="text-sm text-white line-clamp-2">{question.prompt}</p>
                  </div>
                  <button
                    onClick={() =>
                      setRetrySet({
                        title: 'Revisão Individual',
                        list: [question],
                      })
                    }
                    className="px-3.5 py-1.5 rounded-lg bg-[#1C2029] hover:bg-[#252B37] text-xs font-medium text-white shrink-0 transition-colors"
                  >
                    Refazer
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Flagged Questions */}
      {tab === 'flagged' && (
        <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#222732] flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-white">Questões Marcadas para Revisão</h2>
            {flaggedQuestionsList.length > 0 && (
              <button
                onClick={() =>
                  setRetrySet({
                    title: 'Revisão — Questões Marcadas',
                    list: flaggedQuestionsList,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Resolver Marcadas ({flaggedQuestionsList.length})
              </button>
            )}
          </div>

          {flaggedQuestionsList.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              Você ainda não marcou nenhuma questão para revisão posterior.
            </div>
          ) : (
            <div className="divide-y divide-[#202530]">
              {flaggedQuestionsList.map((q) => (
                <div
                  key={q.id}
                  className="px-6 py-4 flex items-center justify-between gap-4"
                >
                  <p className="text-sm text-slate-100 line-clamp-2">{q.prompt}</p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setRetrySet({ title: 'Revisão Marcada', list: [q] })}
                      className="px-3 py-1.5 rounded-lg bg-[#1C2029] hover:bg-[#252B37] text-xs font-medium text-white"
                    >
                      Resolver
                    </button>
                    <button
                      onClick={() => toggleFlagQuestion(q.id, true)}
                      className="px-3 py-1.5 rounded-lg bg-amber-950/40 hover:bg-amber-950/60 border border-amber-500/30 text-xs text-amber-300"
                    >
                      <Flag className="w-3.5 h-3.5 inline mr-1" />
                      Desmarcar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Completed Study Blocks */}
      {tab === 'completed' && (
        <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#222732]">
            <h2 className="text-sm font-semibold text-white">Conteúdos Concluídos</h2>
          </div>
          {completedBlocks.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              Nenhum tópico de estudo concluído ainda.
            </div>
          ) : (
            <div className="divide-y divide-[#202530]">
              {completedBlocks.map((blk) => {
                const subj = subjects.find((s) => s.id === blk.subjectId);
                const lvl = levels.find((l) => l.id === blk.levelId);
                return (
                  <div
                    key={blk.id}
                    className="px-6 py-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-slate-400 flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{subj?.title || 'Assunto'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{lvl?.name || 'Nível'}</span>
                      </div>
                      <div className="text-sm font-semibold text-white mt-0.5 truncate">
                        {blk.title}
                      </div>
                    </div>
                    <button
                      onClick={() => onOpenBlock(blk.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1C2029] hover:bg-[#252B37] text-xs font-medium text-white shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Rever Conteúdo
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Analytics by Module, Subject, Level + Recent Attempts History */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[
              { title: 'Aproveitamento por Área de Estudo', rows: breakdown.byModule },
              { title: 'Aproveitamento por Assunto', rows: breakdown.bySubject },
              { title: 'Aproveitamento por Nível', rows: breakdown.byLevel },
            ].map((section) => (
              <div
                key={section.title}
                className="bg-[#14171E] border border-[#262B36] rounded-xl p-5 space-y-4"
              >
                <h3 className="text-sm font-semibold text-white">{section.title}</h3>
                {section.rows.length === 0 ? (
                  <p className="text-xs text-slate-400">Sem dados disponíveis.</p>
                ) : (
                  <div className="space-y-3">
                    {section.rows.map((r) => (
                      <div key={r.id} className="space-y-1">
                        <div className="flex justify-between text-xs gap-2">
                          <span className="text-slate-200 truncate">{r.label}</span>
                          <span className="font-mono tabular-nums text-slate-300 shrink-0">
                            {r.pct !== null ? `${r.pct}% (${r.correct}/${r.total})` : 'Sem tentativas'}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#0C0E12] overflow-hidden">
                          <div
                            className={`h-full ${
                              r.pct === null
                                ? 'bg-slate-700'
                                : r.pct >= 70
                                ? 'bg-emerald-500'
                                : 'bg-orange-500'
                            }`}
                            style={{ width: `${r.pct ?? 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#222732] flex items-center gap-2">
              <History className="w-4 h-4 text-orange-400" />
              <h3 className="text-sm font-semibold text-white">
                Últimas Tentativas Preservadas
              </h3>
            </div>
            {questionAttempts.length === 0 ? (
              <div className="p-6 text-sm text-slate-400">Nenhuma tentativa registrada.</div>
            ) : (
              <div className="divide-y divide-[#202530]">
                {questionAttempts.slice(0, 15).map((att) => {
                  const q = questions.find((item) => item.id === att.questionId);
                  return (
                    <div
                      key={att.id}
                      className="px-6 py-3.5 flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="text-slate-200 truncate font-medium">
                          {q?.prompt || `Questão ${att.questionId}`}
                        </div>
                        <div className="text-slate-400 tabular-nums mt-0.5">
                          Modo: {att.mode} · Tempo: {att.timeSpentSeconds}s
                        </div>
                      </div>
                      <span
                        className={`font-semibold shrink-0 ${
                          att.isCorrect ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {att.isCorrect ? 'Acerto' : 'Erro'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
