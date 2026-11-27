import React, { useMemo, useState } from 'react';
import { BookOpen, FileText, HelpCircle, Layers, Search } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { Question, QuestionDifficulty } from '../../types';
import { QuestionSolver } from './QuestionSolver';

interface GlobalSearchViewProps {
  onOpenModule: (moduleId: string) => void;
  onOpenBlock: (blockId: string) => void;
}

export const GlobalSearchView: React.FC<GlobalSearchViewProps> = ({
  onOpenModule,
  onOpenBlock,
}) => {
  const { modules, subjects, levels, studyBlocks, questions } = useAcademy();
  const [queryText, setQueryText] = useState('');
  const [category, setCategory] = useState<'all' | 'modules' | 'subjects' | 'blocks' | 'questions'>('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | QuestionDifficulty>('all');
  const [solvingQuestion, setSolvingQuestion] = useState<Question | null>(null);

  const term = queryText.trim().toLowerCase();

  const results = useMemo(() => {
    const matchText = (t?: string) => !term || (t || '').toLowerCase().includes(term);

    const modHits =
      category === 'all' || category === 'modules'
        ? modules.filter((m) => matchText(m.title) || matchText(m.description))
        : [];

    const subjHits =
      category === 'all' || category === 'subjects'
        ? subjects.filter((s) => {
            if (levelFilter !== 'all' && !s.levelIds.includes(levelFilter)) return false;
            return matchText(s.title) || matchText(s.description);
          })
        : [];

    const blockHits =
      category === 'all' || category === 'blocks'
        ? studyBlocks.filter((b) => {
            if (levelFilter !== 'all' && b.levelId !== levelFilter) return false;
            return (
              matchText(b.title) ||
              matchText(b.subtitle) ||
              matchText(b.content) ||
              matchText(b.normReference)
            );
          })
        : [];

    const qHits =
      category === 'all' || category === 'questions'
        ? questions.filter((q) => {
            if (levelFilter !== 'all' && !q.levelIds.includes(levelFilter)) return false;
            if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
            return matchText(q.prompt) || matchText(q.explanation) || matchText(q.reference);
          })
        : [];

    return { modHits, subjHits, blockHits, qHits };
  }, [term, category, levelFilter, difficultyFilter, modules, subjects, studyBlocks, questions]);

  if (solvingQuestion) {
    return (
      <QuestionSolver
        title="Resolução a partir da Busca"
        questionsList={[solvingQuestion]}
        mode="practice"
        onExit={() => setSolvingQuestion(null)}
      />
    );
  }

  const totalHits =
    results.modHits.length +
    results.subjHits.length +
    results.blockHits.length +
    results.qHits.length;

  return (
    <div className="space-y-6">
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-4">
        <div>
          <h1 className="text-xl font-bold text-white">Busca Global</h1>
          <p className="text-sm text-slate-400 mt-1">
            Localize áreas de estudo, assuntos, tópicos de estudo, normas técnicas e questões para consulta rápida.
          </p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Buscar por termo, norma (ex: NBR 12693), substância ou assunto..."
            className="w-full pl-10 pr-4 py-3 rounded-lg bg-[#0E1117] border border-[#2A3140] focus:border-orange-500 focus:outline-none text-sm text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as typeof category)}
            className="px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
          >
            <option value="all">Todas as categorias</option>
            <option value="modules">Áreas de Estudo</option>
            <option value="subjects">Assuntos</option>
            <option value="blocks">Tópicos de Estudo</option>
            <option value="questions">Questões</option>
          </select>

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
          >
            <option value="all">Todos os níveis</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) =>
              setDifficultyFilter(e.target.value as 'all' | QuestionDifficulty)
            }
            className="px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
          >
            <option value="all">Dificuldade (questões): Todas</option>
            <option value="easy">Fácil</option>
            <option value="medium">Média</option>
            <option value="hard">Difícil</option>
          </select>
        </div>

        <div className="text-xs text-slate-400 tabular-nums">
          {totalHits} resultados encontrados
        </div>
      </div>

      {/* Results Sections */}
      <div className="space-y-5">
        {results.modHits.length > 0 && (
          <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#222732] flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Layers className="w-4 h-4 text-orange-400" />
              Áreas de Estudo ({results.modHits.length})
            </div>
            <div className="divide-y divide-[#202530]">
              {results.modHits.map((m) => (
                <button
                  key={m.id}
                  onClick={() => onOpenModule(m.id)}
                  className="w-full px-5 py-4 text-left hover:bg-[#191D26] transition-colors"
                >
                  <div className="text-sm font-semibold text-white">{m.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5 line-clamp-1">{m.description}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {results.subjHits.length > 0 && (
          <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#222732] flex items-center gap-2 text-xs font-semibold text-slate-300">
              <BookOpen className="w-4 h-4 text-orange-400" />
              Assuntos ({results.subjHits.length})
            </div>
            <div className="divide-y divide-[#202530]">
              {results.subjHits.map((s) => (
                <button
                  key={s.id}
                  onClick={() => onOpenModule(s.moduleId)}
                  className="w-full px-5 py-4 text-left hover:bg-[#191D26] transition-colors"
                >
                  <div className="text-sm font-semibold text-white">{s.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5 line-clamp-1">{s.description}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {results.blockHits.length > 0 && (
          <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#222732] flex items-center gap-2 text-xs font-semibold text-slate-300">
              <FileText className="w-4 h-4 text-orange-400" />
              Tópicos de Estudo ({results.blockHits.length})
            </div>
            <div className="divide-y divide-[#202530]">
              {results.blockHits.map((b) => {
                const lvl = levels.find((l) => l.id === b.levelId);
                return (
                  <button
                    key={b.id}
                    onClick={() => onOpenBlock(b.id)}
                    className="w-full px-5 py-4 text-left hover:bg-[#191D26] transition-colors"
                  >
                    <div className="text-xs text-slate-400">
                      {lvl?.name || 'Nível'} {b.normReference ? `· ${b.normReference}` : ''}
                    </div>
                    <div className="text-sm font-semibold text-white mt-0.5">{b.title}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {results.qHits.length > 0 && (
          <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#222732] flex items-center gap-2 text-xs font-semibold text-slate-300">
              <HelpCircle className="w-4 h-4 text-orange-400" />
              Questões ({results.qHits.length})
            </div>
            <div className="divide-y divide-[#202530]">
              {results.qHits.map((q) => (
                <button
                  key={q.id}
                  onClick={() => setSolvingQuestion(q)}
                  className="w-full px-5 py-4 text-left hover:bg-[#191D26] transition-colors"
                >
                  <div className="text-xs text-slate-400">
                    {q.difficulty === 'easy' ? 'Fácil' : q.difficulty === 'medium' ? 'Média' : 'Difícil'}
                    {q.reference ? ` · ${q.reference}` : ''}
                  </div>
                  <div className="text-sm text-white mt-0.5 line-clamp-2">{q.prompt}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
