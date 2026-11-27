import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  HelpCircle,
  Layers,
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { QuestionSolver } from './QuestionSolver';

interface CourseExplorerProps {
  initialModuleId?: string;
  onOpenBlock: (blockId: string) => void;
}

export const CourseExplorer: React.FC<CourseExplorerProps> = ({
  initialModuleId,
  onOpenBlock,
}) => {
  const { modules, subjects, levels, studyBlocks, questions, blockProgress } = useAcademy();
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    initialModuleId || modules[0]?.id || ''
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedLevelId, setSelectedLevelId] = useState<string>('');
  const [practiceSubjectQuestions, setPracticeSubjectQuestions] = useState<boolean>(false);

  useEffect(() => {
    if (initialModuleId) {
      setSelectedModuleId(initialModuleId);
    } else if (!selectedModuleId && modules.length > 0) {
      setSelectedModuleId(modules[0].id);
    }
  }, [initialModuleId, modules, selectedModuleId]);

  const moduleSubjects = subjects.filter((s) => s.moduleId === selectedModuleId);

  useEffect(() => {
    if (
      moduleSubjects.length > 0 &&
      !moduleSubjects.some((s) => s.id === selectedSubjectId)
    ) {
      setSelectedSubjectId(moduleSubjects[0].id);
    } else if (moduleSubjects.length === 0) {
      setSelectedSubjectId('');
    }
  }, [selectedModuleId, moduleSubjects, selectedSubjectId]);

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId);

  // Dynamic levels associated with the active subject (or all published levels if none explicitly pinned)
  const availableLevels = activeSubject
    ? levels.filter(
        (l) =>
          activeSubject.levelIds.length === 0 || activeSubject.levelIds.includes(l.id)
      )
    : levels;

  useEffect(() => {
    if (
      availableLevels.length > 0 &&
      !availableLevels.some((l) => l.id === selectedLevelId)
    ) {
      setSelectedLevelId(availableLevels[0].id);
    } else if (availableLevels.length === 0) {
      setSelectedLevelId('');
    }
  }, [selectedSubjectId, availableLevels, selectedLevelId]);

  const activeBlocks = studyBlocks
    .filter(
      (b) =>
        b.subjectId === selectedSubjectId &&
        (!selectedLevelId || b.levelId === selectedLevelId)
    )
    .sort((a, b) => a.order - b.order);

  const subjectQuestions = questions.filter((q) =>
    q.subjectIds.includes(selectedSubjectId)
  );

  if (practiceSubjectQuestions && activeSubject) {
    return (
      <QuestionSolver
        title={`Exercícios — ${activeSubject.title}`}
        questionsList={subjectQuestions}
        mode="practice"
        onExit={() => setPracticeSubjectQuestions(false)}
      />
    );
  }

  if (modules.length === 0) {
    return (
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-10 text-center space-y-3">
        <Flame className="w-8 h-8 text-orange-500 mx-auto" />
        <h2 className="text-lg font-semibold text-white">Nenhuma área de estudo disponível ainda</h2>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Seus temas e materiais de estudo aparecerão aqui.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Module Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {modules.map((mod) => {
          const isActive = mod.id === selectedModuleId;
          const modBlocks = studyBlocks.filter((b) => b.moduleId === mod.id);
          const completedCount = modBlocks.filter(
            (b) => blockProgress[b.id]?.completed
          ).length;

          return (
            <button
              key={mod.id}
              onClick={() => setSelectedModuleId(mod.id)}
              className={`px-4 py-2.5 rounded-lg border text-left transition-colors shrink-0 ${
                isActive
                  ? 'bg-[#1D222D] border-orange-500/70 text-white'
                  : 'bg-[#14171E] border-[#262B36] text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="text-sm font-semibold whitespace-nowrap">{mod.title}</div>
              <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                {completedCount}/{modBlocks.length} tópicos concluídos
              </div>
            </button>
          );
        })}
      </div>

      {/* Two-Column Hierarchy: Subjects Sidebar + Level & Blocks Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Subjects within Module */}
        <aside className="lg:col-span-4 bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#222732]">
            <h2 className="text-sm font-semibold text-white">Assuntos da Área</h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {moduleSubjects.length} assuntos disponíveis
            </p>
          </div>
          {moduleSubjects.length === 0 ? (
            <div className="p-6 text-sm text-slate-400">
              Nenhum assunto disponível nesta área de estudo ainda.
            </div>
          ) : (
            <div className="divide-y divide-[#202530]">
              {moduleSubjects.map((subj, idx) => {
                const isSelected = subj.id === selectedSubjectId;
                const subjBlocks = studyBlocks.filter((b) => b.subjectId === subj.id);
                const done = subjBlocks.filter((b) => blockProgress[b.id]?.completed).length;

                return (
                  <button
                    key={subj.id}
                    onClick={() => setSelectedSubjectId(subj.id)}
                    className={`w-full text-left px-5 py-4 transition-colors flex items-start justify-between gap-3 ${
                      isSelected ? 'bg-[#1C212C] text-white' : 'hover:bg-[#181C24] text-slate-300'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-mono text-orange-400 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </div>
                      <div className="text-sm font-semibold leading-snug">{subj.title}</div>
                      <div className="text-xs text-slate-400 tabular-nums">
                        {done}/{subjBlocks.length} tópicos
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 mt-1 ${
                        isSelected ? 'text-orange-400' : 'text-slate-500'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right: Dynamic Levels & Study Blocks */}
        <section className="lg:col-span-8 space-y-5">
          {activeSubject ? (
            <>
              <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="space-y-1.5">
                    <h2 className="text-xl font-bold text-white">{activeSubject.title}</h2>
                    {activeSubject.description && (
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {activeSubject.description}
                      </p>
                    )}
                  </div>
                  {subjectQuestions.length > 0 && (
                    <button
                      onClick={() => setPracticeSubjectQuestions(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors shrink-0 whitespace-nowrap"
                    >
                      <HelpCircle className="w-4 h-4" />
                      <span>Questões ({subjectQuestions.length})</span>
                    </button>
                  )}
                </div>

                {/* Dynamic Levels Selector */}
                {availableLevels.length > 0 && (
                  <div className="pt-3 border-t border-[#222732] space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Layers className="w-3.5 h-3.5 text-orange-400" />
                      <span>Nível de Aprofundamento</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {availableLevels.map((lvl) => {
                        const isLvlActive = lvl.id === selectedLevelId;
                        const countInLvl = studyBlocks.filter(
                          (b) => b.subjectId === activeSubject.id && b.levelId === lvl.id
                        ).length;

                        return (
                          <button
                            key={lvl.id}
                            onClick={() => setSelectedLevelId(lvl.id)}
                            className={`px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                              isLvlActive
                                ? 'bg-orange-600 border-orange-500 text-white'
                                : 'bg-[#0E1117] border-[#262B36] text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            {lvl.name}{' '}
                            <span className="opacity-75 font-mono tabular-nums">({countInLvl})</span>
                          </button>
                        );
                      })}
                    </div>
                    {availableLevels.find((l) => l.id === selectedLevelId)?.description && (
                      <p className="text-xs text-slate-400">
                        {availableLevels.find((l) => l.id === selectedLevelId)?.description}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Study Blocks List */}
              <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#222732] flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Tópicos de Estudo</h3>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {activeBlocks.length} disponíveis neste nível
                  </span>
                </div>

                {activeBlocks.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-400">
                    Nenhum material de estudo disponível neste nível ainda.
                  </div>
                ) : (
                  <div className="divide-y divide-[#202530]">
                    {activeBlocks.map((blk, idx) => {
                      const done = Boolean(blockProgress[blk.id]?.completed);
                      const qCount = questions.filter((q) =>
                        q.studyBlockIds.includes(blk.id)
                      ).length;

                      return (
                        <button
                          key={blk.id}
                          onClick={() => onOpenBlock(blk.id)}
                          className="w-full text-left px-6 py-5 hover:bg-[#191D26] transition-colors flex items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
                              <span className="font-mono text-orange-400">
                                Tópico {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {blk.estimatedMinutes} min
                              </span>
                              {qCount > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{qCount} questões</span>
                                </>
                              )}
                              {done && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-emerald-400 font-medium inline-flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Concluído
                                  </span>
                                </>
                              )}
                            </div>
                            <div className="text-base font-semibold text-white">
                              {blk.title}
                            </div>
                            {blk.subtitle && (
                              <p className="text-xs sm:text-sm text-slate-400 line-clamp-2">
                                {blk.subtitle}
                              </p>
                            )}
                          </div>
                          <BookOpen className="w-5 h-5 text-slate-400 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-8 text-center text-sm text-slate-400">
              Selecione um assunto para visualizar seus níveis e tópicos de estudo.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
