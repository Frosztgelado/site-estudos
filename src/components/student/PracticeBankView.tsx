import React, { useMemo, useState } from 'react';
import { Play, SlidersHorizontal } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { QuestionDifficulty, QuestionType } from '../../types';
import { QuestionSolver } from './QuestionSolver';

export const PracticeBankView: React.FC = () => {
  const { modules, subjects, levels, questions } = useAcademy();
  const [moduleId, setModuleId] = useState('all');
  const [subjectId, setSubjectId] = useState('all');
  const [levelId, setLevelId] = useState('all');
  const [difficulty, setDifficulty] = useState<'all' | QuestionDifficulty>('all');
  const [qType, setQType] = useState<'all' | QuestionType>('all');
  const [immediateFeedback, setImmediateFeedback] = useState(true);
  const [activeSession, setActiveSession] = useState(false);

  const filteredSubjects = useMemo(
    () =>
      moduleId === 'all'
        ? subjects.filter((s) => modules.some((m) => m.id === s.moduleId))
        : subjects.filter((s) => s.moduleId === moduleId),
    [moduleId, modules, subjects]
  );

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (moduleId !== 'all' && !q.moduleIds.includes(moduleId)) return false;
      if (subjectId !== 'all' && !q.subjectIds.includes(subjectId)) return false;
      if (levelId !== 'all' && !q.levelIds.includes(levelId)) return false;
      if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
      if (qType !== 'all' && q.type !== qType) return false;
      return true;
    });
  }, [questions, moduleId, subjectId, levelId, difficulty, qType]);

  if (activeSession) {
    return (
      <QuestionSolver
        title="Treino Personalizado — Banco de Questões"
        questionsList={filteredQuestions}
        mode="practice"
        initialImmediateFeedback={immediateFeedback}
        onExit={() => setActiveSession(false)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#222732] pb-4">
          <div>
            <h1 className="text-xl font-bold text-white">Banco de Questões e Exercícios</h1>
            <p className="text-sm text-slate-400 mt-1">
              Filtre por área de estudo, assunto, nível de aprofundamento, tipo ou dificuldade para montar sua prática.
            </p>
          </div>
          <div className="text-sm font-mono tabular-nums text-orange-400 font-semibold shrink-0">
            {filteredQuestions.length} questões encontradas
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">Área de Estudo</label>
            <select
              value={moduleId}
              onChange={(e) => {
                setModuleId(e.target.value);
                setSubjectId('all');
              }}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white focus:border-orange-500 focus:outline-none"
            >
              <option value="all">Todas as áreas de estudo</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">Assunto</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white focus:border-orange-500 focus:outline-none"
            >
              <option value="all">Todos os assuntos</option>
              {filteredSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">Nível</label>
            <select
              value={levelId}
              onChange={(e) => setLevelId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white focus:border-orange-500 focus:outline-none"
            >
              <option value="all">Todos os níveis</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">Dificuldade</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'all' | QuestionDifficulty)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white focus:border-orange-500 focus:outline-none"
            >
              <option value="all">Todas</option>
              <option value="easy">Fácil</option>
              <option value="medium">Média</option>
              <option value="hard">Difícil</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">Tipo de Questão</label>
            <select
              value={qType}
              onChange={(e) => setQType(e.target.value as 'all' | QuestionType)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white focus:border-orange-500 focus:outline-none"
            >
              <option value="all">Todos os tipos</option>
              <option value="multiple_choice">Múltipla Escolha</option>
              <option value="true_false">Verdadeiro ou Falso</option>
              <option value="short_answer">Resposta Curta</option>
              <option value="essay">Discursiva</option>
              <option value="matching">Associação</option>
            </select>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#222732]">
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <SlidersHorizontal className="w-4 h-4 text-slate-400" />
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={immediateFeedback}
                onChange={(e) => setImmediateFeedback(e.target.checked)}
                className="accent-orange-500 w-4 h-4"
              />
              <span>Exibir feedback imediatamente após cada questão</span>
            </label>
          </div>

          <button
            disabled={filteredQuestions.length === 0}
            onClick={() => setActiveSession(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold text-white transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>Iniciar Resolução ({filteredQuestions.length})</span>
          </button>
        </div>
      </div>

      {/* Preview List */}
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#222732]">
          <h2 className="text-sm font-semibold text-white">Prévia das Questões Selecionadas</h2>
        </div>
        {filteredQuestions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Nenhuma questão encontrada para os filtros selecionados.
          </div>
        ) : (
          <div className="divide-y divide-[#202530]">
            {filteredQuestions.slice(0, 20).map((q, idx) => (
              <div key={q.id} className="px-6 py-4 flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="text-xs text-slate-400 tabular-nums">
                    #{idx + 1} ·{' '}
                    {q.difficulty === 'easy'
                      ? 'Fácil'
                      : q.difficulty === 'medium'
                      ? 'Média'
                      : 'Difícil'}{' '}
                    ·{' '}
                    {
                      {
                        multiple_choice: 'Múltipla Escolha',
                        true_false: 'Verdadeiro ou Falso',
                        short_answer: 'Resposta Curta',
                        essay: 'Discursiva',
                        matching: 'Associação',
                      }[q.type]
                    }
                  </div>
                  <p className="text-sm text-slate-200 line-clamp-2">{q.prompt}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
