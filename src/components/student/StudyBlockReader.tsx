import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Clock,
  ExternalLink,
  HelpCircle,
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { recordBlockProgress } from '../../lib/firestoreService';
import { RichContentRenderer } from '../../utils/richContent';
import { StudyImage } from '../StudyImage';
import { QuestionSolver } from './QuestionSolver';

interface StudyBlockReaderProps {
  blockId: string;
  onSelectBlock: (blockId: string) => void;
  onBack: () => void;
}

export const StudyBlockReader: React.FC<StudyBlockReaderProps> = ({
  blockId,
  onSelectBlock,
  onBack,
}) => {
  const { studyBlocks, modules, subjects, levels, questions, blockProgress } = useAcademy();
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [toggling, setToggling] = useState(false);

  const block = studyBlocks.find((b) => b.id === blockId);

  useEffect(() => {
    setPracticeOpen(false);
    if (block) {
      const existing = blockProgress[block.id];
      recordBlockProgress(block, existing?.completed ?? false).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blockId]);

  if (!block) {
    return (
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-8 text-center space-y-4">
        <p className="text-slate-300">Tópico de estudo não encontrado.</p>
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-lg bg-[#1F2430] text-sm font-medium text-white"
        >
          Voltar às Áreas de Estudo
        </button>
      </div>
    );
  }

  const mod = modules.find((m) => m.id === block.moduleId);
  const subj = subjects.find((s) => s.id === block.subjectId);
  const lvl = levels.find((l) => l.id === block.levelId);
  const siblingBlocks = studyBlocks
    .filter((b) => b.subjectId === block.subjectId && b.levelId === block.levelId)
    .sort((a, b) => a.order - b.order);
  const currentPos = siblingBlocks.findIndex((b) => b.id === block.id);
  const prevBlock = currentPos > 0 ? siblingBlocks[currentPos - 1] : null;
  const nextBlock =
    currentPos >= 0 && currentPos < siblingBlocks.length - 1
      ? siblingBlocks[currentPos + 1]
      : null;

  const relatedQuestions = questions.filter((q) =>
    q.studyBlockIds.includes(block.id)
  );
  const validImages = (block.images || []).filter((img) => Boolean(img.url && img.url.trim()));
  const isCompleted = Boolean(blockProgress[block.id]?.completed);

  const handleToggleComplete = async () => {
    setToggling(true);
    try {
      await recordBlockProgress(block, !isCompleted);
    } finally {
      setToggling(false);
    }
  };

  if (practiceOpen) {
    return (
      <QuestionSolver
        title={`Questões — ${block.title}`}
        questionsList={relatedQuestions}
        mode="practice"
        onExit={() => setPracticeOpen(false)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para {subj?.title || 'Conteúdos'}</span>
        </button>

        <div className="flex items-center gap-3 flex-wrap">
          {relatedQuestions.length > 0 && (
            <button
              onClick={() => setPracticeOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1C2029] hover:bg-[#252B37] border border-[#2D3442] text-sm font-medium text-white transition-colors"
            >
              <HelpCircle className="w-4 h-4 text-orange-400" />
              <span>Praticar Questões ({relatedQuestions.length})</span>
            </button>
          )}
          <button
            onClick={handleToggleComplete}
            disabled={toggling}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              isCompleted
                ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30'
                : 'bg-red-600 hover:bg-red-500 text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isCompleted ? 'Tópico Concluído' : 'Marcar como Concluído'}</span>
          </button>
        </div>
      </div>

      {/* Main Article Surface */}
      <article className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 sm:p-10 space-y-8">
        <header className="space-y-4 border-b border-[#222732] pb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>{mod?.title || 'Área de Estudo'}</span>
            <span aria-hidden="true">/</span>
            <span>{subj?.title || 'Assunto'}</span>
            <span aria-hidden="true">/</span>
            <span className="text-orange-400 font-medium">{lvl?.name || 'Nível'}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              {block.estimatedMinutes} min de leitura
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
            {block.title}
          </h1>

          {block.subtitle && (
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-[68ch]">
              {block.subtitle}
            </p>
          )}

          {(block.authorName || block.normReference || block.sourceInfo) && (
            <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
              {block.authorName && <span>Responsável: {block.authorName}</span>}
              {block.normReference && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-300">Norma: {block.normReference}</span>
                </>
              )}
              {block.sourceInfo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Fonte: {block.sourceInfo}</span>
                </>
              )}
            </div>
          )}
        </header>

        {/* Rich Content */}
        <RichContentRenderer content={block.content} />

        {/* Technical Diagrams & Images */}
        {validImages.length > 0 && (
          <section className="space-y-4 pt-4 border-t border-[#222732]">
            <h3 className="text-sm font-semibold text-slate-200">
              Imagens, Diagramas e Esquemas Ilustrativos
            </h3>
            <div
              className={`grid gap-5 ${
                validImages.length === 1 ? 'grid-cols-1 max-w-2xl' : 'grid-cols-1 md:grid-cols-2'
              }`}
            >
              {validImages.map((img, idx) => (
                <figure
                  key={`${img.url}-${idx}`}
                  className="rounded-lg overflow-hidden border border-[#262B36] bg-[#0E1117]"
                >
                  <StudyImage
                    url={img.url}
                    caption={img.caption}
                    altFallback={`Diagrama ${idx + 1}`}
                  />
                  {img.caption && (
                    <figcaption className="px-4 py-3 text-xs text-slate-300 border-t border-[#222732]">
                      {img.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* Limitations & Safety Disclaimer */}
        {block.limitationsNote && (
          <section className="p-4 sm:p-5 rounded-lg bg-[#0E1117] border border-[#262B36] flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-semibold text-amber-300">
                Limitações do Conteúdo e Escopo Operacional
              </h4>
              <p className="text-sm text-slate-300 leading-relaxed">{block.limitationsNote}</p>
            </div>
          </section>
        )}

        {/* References & External Links */}
        {((block.references && block.references.length > 0) ||
          (block.externalLinks && block.externalLinks.length > 0)) && (
          <footer className="pt-6 border-t border-[#222732] grid grid-cols-1 md:grid-cols-2 gap-6">
            {block.references && block.references.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                  <BookMarked className="w-4 h-4 text-orange-400" />
                  Referências Bibliográficas e Normas
                </h4>
                <ul className="space-y-2 text-xs text-slate-400">
                  {block.references.map((ref, idx) => (
                    <li key={idx} className="leading-relaxed">
                      <span className="text-slate-200 font-medium">{ref.title}</span>
                      {ref.source && ` — ${ref.source}`}
                      {ref.normCode && (
                        <span className="font-mono text-slate-300"> ({ref.normCode})</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {block.externalLinks && block.externalLinks.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold text-slate-300">Links Complementares</h4>
                <ul className="space-y-2 text-xs">
                  {block.externalLinks.map((lnk, idx) => (
                    <li key={idx}>
                      <a
                        href={lnk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-orange-400 hover:text-orange-300 underline-offset-2 hover:underline"
                      >
                        <span>{lnk.label || lnk.url}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </footer>
        )}
      </article>

      {/* Previous / Next Navigation */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {prevBlock ? (
          <button
            onClick={() => onSelectBlock(prevBlock.id)}
            className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#14171E] border border-[#262B36] hover:border-slate-500 text-left transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-slate-400 shrink-0" />
            <div>
              <div className="text-[11px] text-slate-400">Tópico Anterior</div>
              <div className="text-sm font-medium text-white">{prevBlock.title}</div>
            </div>
          </button>
        ) : (
          <div />
        )}

        {nextBlock && (
          <button
            onClick={() => onSelectBlock(nextBlock.id)}
            className="flex items-center justify-end gap-3 px-4 py-3 rounded-xl bg-[#14171E] border border-[#262B36] hover:border-orange-500/60 text-right transition-colors"
          >
            <div>
              <div className="text-[11px] text-slate-400">Próximo Tópico</div>
              <div className="text-sm font-medium text-white">{nextBlock.title}</div>
            </div>
            <ArrowRight className="w-4 h-4 text-orange-400 shrink-0" />
          </button>
        )}
      </div>
    </div>
  );
};
