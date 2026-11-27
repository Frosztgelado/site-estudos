import React, { useMemo, useState } from 'react';
import { Clock, FileCheck2, Play, Sliders } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { Question, QuestionDifficulty, SimuladoScopeType, SimuladoTemplate } from '../../types';
import { QuestionSolver } from './QuestionSolver';

interface ActiveSimuladoRun {
  id: string;
  title: string;
  scopeType: SimuladoScopeType;
  questionsList: Question[];
  timeLimitMinutes: number;
  immediateFeedback: boolean;
}

export const SimuladosView: React.FC = () => {
  const { simulados, questions, modules, subjects, levels, simuladoSessions } = useAcademy();
  const [activeRun, setActiveRun] = useState<ActiveSimuladoRun | null>(null);

  // Custom simulado builder state
  const [customScope, setCustomScope] = useState<SimuladoScopeType>('general');
  const [customModuleId, setCustomModuleId] = useState(modules[0]?.id || '');
  const [customSubjectId, setCustomSubjectId] = useState(subjects[0]?.id || '');
  const [customLevelId, setCustomLevelId] = useState(levels[0]?.id || '');
  const [customCount, setCustomCount] = useState(10);
  const [customDifficulty, setCustomDifficulty] = useState<'all' | QuestionDifficulty>('all');
  const [customMinutes, setCustomMinutes] = useState(20);
  const [customShowAnswers, setCustomShowAnswers] = useState(false);

  const pickQuestionsForTemplate = (tpl: SimuladoTemplate): Question[] => {
    if (tpl.selectionMode === 'manual' && tpl.manualQuestionIds.length > 0) {
      const manual = tpl.manualQuestionIds
        .map((id) => questions.find((q) => q.id === id))
        .filter((q): q is Question => Boolean(q));
      return manual;
    }

    let pool = [...questions];
    if (tpl.scopeType === 'module' && tpl.moduleId) {
      pool = pool.filter((q) => q.moduleIds.includes(tpl.moduleId));
    } else if (tpl.scopeType === 'subject' && tpl.subjectId) {
      pool = pool.filter((q) => q.subjectIds.includes(tpl.subjectId));
    } else if (tpl.scopeType === 'level' && tpl.levelId) {
      pool = pool.filter((q) => q.levelIds.includes(tpl.levelId));
    }

    if (tpl.difficultyFilter !== 'all') {
      pool = pool.filter((q) => q.difficulty === tpl.difficultyFilter);
    }

    const shuffled = pool.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, tpl.questionCount);
  };

  const handleStartTemplate = (tpl: SimuladoTemplate) => {
    const qList = pickQuestionsForTemplate(tpl);
    setActiveRun({
      id: tpl.id,
      title: tpl.title,
      scopeType: tpl.scopeType,
      questionsList: qList,
      timeLimitMinutes: tpl.timeLimitMinutes,
      immediateFeedback: tpl.showAnswersDuringQuiz,
    });
  };

  const customPool = useMemo(() => {
    let pool = [...questions];
    if (customScope === 'module' && customModuleId) {
      pool = pool.filter((q) => q.moduleIds.includes(customModuleId));
    } else if (customScope === 'subject' && customSubjectId) {
      pool = pool.filter((q) => q.subjectIds.includes(customSubjectId));
    } else if (customScope === 'level' && customLevelId) {
      pool = pool.filter((q) => q.levelIds.includes(customLevelId));
    }
    if (customDifficulty !== 'all') {
      pool = pool.filter((q) => q.difficulty === customDifficulty);
    }
    return pool;
  }, [questions, customScope, customModuleId, customSubjectId, customLevelId, customDifficulty]);

  const handleStartCustom = () => {
    const selected = [...customPool]
      .sort(() => Math.random() - 0.5)
      .slice(0, customCount);
    setActiveRun({
      id: `custom_${Date.now()}`,
      title: 'Simulado Personalizado',
      scopeType: customScope,
      questionsList: selected,
      timeLimitMinutes: customMinutes,
      immediateFeedback: customShowAnswers,
    });
  };

  if (activeRun) {
    return (
      <QuestionSolver
        title={activeRun.title}
        questionsList={activeRun.questionsList}
        mode="simulado"
        simuladoId={activeRun.id}
        scopeType={activeRun.scopeType}
        timeLimitMinutes={activeRun.timeLimitMinutes}
        allowModeSwitch={false}
        initialImmediateFeedback={activeRun.immediateFeedback}
        onExit={() => setActiveRun(null)}
      />
    );
  }

  return (
    <div className="space-y-8">
      {/* Official / Admin-Configured Simulados */}
      <section className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-white">Simulados Disponíveis</h1>
          <p className="text-sm text-slate-400 mt-1">
            Simulados para testar seus conhecimentos, com cronômetro e relatório detalhado de desempenho.
          </p>
        </div>

        {simulados.length === 0 ? (
          <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-8 text-center text-sm text-slate-400">
            Nenhum simulado pronto disponível ainda. Você pode montar seu próprio simulado abaixo.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {simulados.map((tpl) => {
              const attemptsUsed = simuladoSessions.filter(
                (s) => s.simuladoId === tpl.id
              ).length;
              const limitReached =
                tpl.maxAttempts > 0 && attemptsUsed >= tpl.maxAttempts;
              const qCount = pickQuestionsForTemplate(tpl).length;

              return (
                <div
                  key={tpl.id}
                  className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
                      <span className="font-mono text-orange-400">
                        {tpl.scopeType === 'general'
                          ? 'Geral'
                          : tpl.scopeType === 'module'
                          ? 'Por Área de Estudo'
                          : tpl.scopeType === 'subject'
                          ? 'Por Assunto'
                          : tpl.scopeType === 'level'
                          ? 'Por Nível'
                          : 'Seleção Especial'}
                      </span>
                      <span>
                        {tpl.maxAttempts > 0
                          ? `Tentativas: ${attemptsUsed}/${tpl.maxAttempts}`
                          : `Realizado ${attemptsUsed}x`}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-white">{tpl.title}</h2>
                    {tpl.description && (
                      <p className="text-sm text-slate-300 leading-relaxed">{tpl.description}</p>
                    )}
                    <div className="pt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <FileCheck2 className="w-3.5 h-3.5" />
                        {qCount} questões
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {tpl.timeLimitMinutes > 0
                          ? `${tpl.timeLimitMinutes} min`
                          : 'Sem tempo limite'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {tpl.showAnswersDuringQuiz
                          ? 'Feedback imediato'
                          : 'Gabarito ao final'}
                      </span>
                    </div>
                  </div>

                  <button
                    disabled={limitReached || qCount === 0}
                    onClick={() => handleStartTemplate(tpl)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold text-white transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    <span>
                      {limitReached
                        ? 'Limite de tentativas atingido'
                        : qCount === 0
                        ? 'Sem questões compatíveis'
                        : 'Iniciar Simulado'}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Custom Simulado Builder */}
      <section className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-[#222732] pb-4">
          <Sliders className="w-5 h-5 text-orange-400" />
          <div>
            <h2 className="text-lg font-bold text-white">Montar Simulado Personalizado</h2>
            <p className="text-xs text-slate-400">
              Escolha o recorte temático, quantidade de questões e tempo limite sob medida.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">Abrangência</label>
            <select
              value={customScope}
              onChange={(e) => setCustomScope(e.target.value as SimuladoScopeType)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
            >
              <option value="general">Simulado Geral</option>
              <option value="module">Por Área de Estudo</option>
              <option value="subject">Por Assunto</option>
              <option value="level">Por Nível</option>
            </select>
          </div>

          {customScope === 'module' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Área de Estudo</label>
              <select
                value={customModuleId}
                onChange={(e) => setCustomModuleId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              >
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {customScope === 'subject' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Assunto</label>
              <select
                value={customSubjectId}
                onChange={(e) => setCustomSubjectId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              >
                {subjects
                  .filter((s) => modules.some((m) => m.id === s.moduleId))
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
              </select>
            </div>
          )}

          {customScope === 'level' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Nível</label>
              <select
                value={customLevelId}
                onChange={(e) => setCustomLevelId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              >
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">Dificuldade</label>
            <select
              value={customDifficulty}
              onChange={(e) =>
                setCustomDifficulty(e.target.value as 'all' | QuestionDifficulty)
              }
              className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
            >
              <option value="all">Todas</option>
              <option value="easy">Fácil</option>
              <option value="medium">Média</option>
              <option value="hard">Difícil</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              Quantidade (disp: {customPool.length})
            </label>
            <input
              type="number"
              min={1}
              max={Math.max(1, customPool.length)}
              value={customCount}
              onChange={(e) => setCustomCount(Math.max(1, Number(e.target.value) || 1))}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              Tempo Limite (min, 0 = livre)
            </label>
            <input
              type="number"
              min={0}
              max={240}
              value={customMinutes}
              onChange={(e) => setCustomMinutes(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white font-mono tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#222732]">
          <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={customShowAnswers}
              onChange={(e) => setCustomShowAnswers(e.target.checked)}
              className="accent-orange-500 w-4 h-4"
            />
            <span>Mostrar respostas imediatamente durante o simulado</span>
          </label>

          <button
            disabled={customPool.length === 0}
            onClick={handleStartCustom}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-sm font-semibold text-white transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>Iniciar Simulado Personalizado</span>
          </button>
        </div>
      </section>

      {/* Simulados History */}
      {simuladoSessions.length > 0 && (
        <section className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#222732]">
            <h2 className="text-base font-semibold text-white">Histórico de Simulados Realizados</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#11141B] border-b border-[#222732] text-xs text-slate-400">
                <tr>
                  <th className="px-6 py-3 font-medium">Simulado</th>
                  <th className="px-6 py-3 font-medium text-right">Acertos</th>
                  <th className="px-6 py-3 font-medium text-right">Erros</th>
                  <th className="px-6 py-3 font-medium text-right">Duração</th>
                  <th className="px-6 py-3 font-medium text-right">Aproveitamento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#202530]">
                {simuladoSessions.map((sess) => (
                  <tr key={sess.id} className="hover:bg-[#191D26]">
                    <td className="px-6 py-3.5 text-white font-medium">{sess.title}</td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums text-emerald-400">
                      {sess.correctCount}/{sess.totalQuestions}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums text-red-400">
                      {sess.wrongCount}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums text-slate-300">
                      {Math.floor(sess.durationSeconds / 60)}m {sess.durationSeconds % 60}s
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums font-semibold text-orange-400">
                      {sess.accuracy}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
