import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Bold,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  Heading2,
  Image as ImageIcon,
  Italic,
  List,
  Plus,
  Sigma,
  Table,
  Trash2,
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { deleteStudyBlock, saveStudyBlock } from '../../lib/firestoreService';
import {
  ContentStatus,
  StudyBlock,
  StudyBlockExternalLink,
  StudyBlockImage,
  StudyBlockReference,
} from '../../types';
import { RichContentRenderer } from '../../utils/richContent';
import { normalizeImageUrl, StudyImage } from '../StudyImage';

export const StudyBlocksManager: React.FC = () => {
  const { modules, subjects, levels, studyBlocks } = useAcademy();

  const [filterModule, setFilterModule] = useState('all');
  const [filterSubject, setFilterSubject] = useState('all');
  const [filterLevel, setFilterLevel] = useState('all');

  const [editing, setEditing] = useState<Partial<StudyBlock> | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  // Form states
  const [moduleId, setModuleId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [levelId, setLevelId] = useState('');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [content, setContent] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(10);
  const [authorName, setAuthorName] = useState('');
  const [sourceInfo, setSourceInfo] = useState('');
  const [normReference, setNormReference] = useState('');
  const [limitationsNote, setLimitationsNote] = useState('');
  const [images, setImages] = useState<StudyBlockImage[]>([]);
  const [references, setReferences] = useState<StudyBlockReference[]>([]);
  const [externalLinks, setExternalLinks] = useState<StudyBlockExternalLink[]>([]);

  const filteredBlocks = useMemo(() => {
    return studyBlocks
      .filter((b) => {
        if (filterModule !== 'all' && b.moduleId !== filterModule) return false;
        if (filterSubject !== 'all' && b.subjectId !== filterSubject) return false;
        if (filterLevel !== 'all' && b.levelId !== filterLevel) return false;
        return true;
      })
      .sort((a, b) => a.order - b.order);
  }, [studyBlocks, filterModule, filterSubject, filterLevel]);

  const formSubjects = useMemo(
    () => subjects.filter((s) => !moduleId || s.moduleId === moduleId),
    [subjects, moduleId]
  );

  const openNew = () => {
    const defMod = modules[0]?.id || '';
    const defSubj = subjects.find((s) => s.moduleId === defMod)?.id || subjects[0]?.id || '';
    const defLvl = levels[0]?.id || '';
    setEditing({});
    setModuleId(defMod);
    setSubjectId(defSubj);
    setLevelId(defLvl);
    setTitle('');
    setSubtitle('');
    setContent('## Introdução\n\nEscreva aqui o conteúdo didático do bloco.\n\n> [TEORIA] Explique os princípios científicos sem misturar com procedimentos operacionais.\n\n> [PROCEDIMENTO] Descreva os passos seguros de atuação em campo.');
    setEstimatedMinutes(10);
    setAuthorName('Coordenação Técnica');
    setSourceInfo('');
    setNormReference('');
    setLimitationsNote('');
    setImages([]);
    setReferences([]);
    setExternalLinks([]);
    setSaveError(null);
    setSaveSuccess(null);
    setPreviewMode(false);
  };

  const openEdit = (b: StudyBlock) => {
    setEditing(b);
    setModuleId(b.moduleId);
    setSubjectId(b.subjectId);
    setLevelId(b.levelId);
    setTitle(b.title);
    setSubtitle(b.subtitle);
    setContent(b.content);
    setEstimatedMinutes(b.estimatedMinutes);
    setAuthorName(b.authorName);
    setSourceInfo(b.sourceInfo);
    setNormReference(b.normReference);
    setLimitationsNote(b.limitationsNote);
    setImages(b.images || []);
    setReferences(b.references || []);
    setExternalLinks(b.externalLinks || []);
    setSaveError(null);
    setSaveSuccess(null);
    setPreviewMode(false);
  };

  const insertSnippet = (snippet: string) => {
    setContent((prev) => `${prev}\n${snippet}`);
  };

  const handleSave = async (status: ContentStatus) => {
    setSaveError(null);
    if (!moduleId || !subjectId || !levelId) {
      setSaveError('Selecione o módulo, assunto e nível antes de salvar.');
      return;
    }
    if (!title.trim() || !content.trim()) {
      setSaveError('Preencha o título e o conteúdo didático do bloco.');
      return;
    }

    const cleanedImages = images
      .map((img) => ({ url: normalizeImageUrl(img.url), caption: img.caption.trim() }))
      .filter((img) => Boolean(img.url));
    const cleanedRefs = references.filter((ref) => Boolean(ref.title.trim()));
    const cleanedLinks = externalLinks.filter((lnk) => Boolean(lnk.url.trim()));

    setSaving(true);
    try {
      await saveStudyBlock({
        id: editing?.id,
        moduleId,
        subjectId,
        levelId,
        title,
        subtitle,
        content,
        images: cleanedImages,
        references: cleanedRefs,
        externalLinks: cleanedLinks,
        estimatedMinutes,
        order: editing?.order ?? studyBlocks.length + 1,
        status,
        authorName,
        sourceInfo,
        normReference,
        limitationsNote,
      });
      setSaveSuccess(
        status === 'published'
          ? `Bloco "${title.trim()}" publicado com sucesso.`
          : `Rascunho "${title.trim()}" salvo com sucesso.`
      );
      setEditing(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar bloco no Firestore.';
      setSaveError(msg);
    } finally {
      setSaving(false);
    }
  };

  const moveBlock = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= filteredBlocks.length) return;
    const a = filteredBlocks[idx];
    const b = filteredBlocks[target];
    await saveStudyBlock({ ...a, order: b.order });
    await saveStudyBlock({ ...b, order: a.order });
  };

  // --- Editor View ---
  if (editing) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white">
              {editing.id ? 'Editar Bloco de Estudo' : 'Criar Novo Bloco de Estudo'}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Editor didático com formatação rica, tabelas, fórmulas, normas técnicas e pré-visualização.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode(!previewMode)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C2029] hover:bg-[#252B37] text-xs font-medium text-white"
            >
              <Eye className="w-4 h-4 text-orange-400" />
              {previewMode ? 'Voltar ao Editor' : 'Pré-visualizar Aula'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-3.5 py-2 rounded-lg bg-[#1C2029] text-xs font-medium text-slate-300"
            >
              Cancelar
            </button>
          </div>
        </div>

        {saveError && (
          <div className="p-4 rounded-xl bg-red-950/35 border border-red-500/40 flex items-start gap-2.5 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{saveError}</span>
          </div>
        )}

        {previewMode ? (
          <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 sm:p-10 space-y-8">
            <div className="border-b border-[#222732] pb-4 space-y-2">
              <h2 className="text-2xl font-bold text-white">{title || 'Sem título'}</h2>
              {subtitle && <p className="text-slate-300">{subtitle}</p>}
            </div>
            <RichContentRenderer content={content} />

            {images.some((img) => img.url.trim()) && (
              <section className="space-y-4 pt-4 border-t border-[#222732]">
                <h3 className="text-sm font-semibold text-slate-200">
                  Imagens, Diagramas e Esquemas Ilustrativos
                </h3>
                <div
                  className={`grid gap-5 ${
                    images.filter((img) => img.url.trim()).length === 1
                      ? 'grid-cols-1 max-w-2xl'
                      : 'grid-cols-1 md:grid-cols-2'
                  }`}
                >
                  {images
                    .filter((img) => img.url.trim())
                    .map((img, idx) => (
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

            {limitationsNote && (
              <section className="p-4 rounded-lg bg-[#0E1117] border border-[#262B36] flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-sm text-slate-300 leading-relaxed">{limitationsNote}</p>
              </section>
            )}

            {(references.some((r) => r.title.trim()) || externalLinks.some((l) => l.url.trim())) && (
              <footer className="pt-6 border-t border-[#222732] grid grid-cols-1 md:grid-cols-2 gap-6">
                {references.some((r) => r.title.trim()) && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                      <BookMarked className="w-4 h-4 text-orange-400" />
                      Referências Bibliográficas e Normas
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-400">
                      {references
                        .filter((r) => r.title.trim())
                        .map((ref, idx) => (
                          <li key={idx}>
                            <span className="text-slate-200 font-medium">{ref.title}</span>
                            {ref.source && ` — ${ref.source}`}
                            {ref.normCode && ` (${ref.normCode})`}
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
                {externalLinks.some((l) => l.url.trim()) && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-slate-300">Links Complementares</h4>
                    <ul className="space-y-1.5 text-xs">
                      {externalLinks
                        .filter((l) => l.url.trim())
                        .map((lnk, idx) => (
                          <li key={idx}>
                            <a
                              href={lnk.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-orange-400 hover:text-orange-300"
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
          </div>
        ) : (
          <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-6">
            {/* Hierarchy Selectors */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">Módulo</label>
                <select
                  value={moduleId}
                  onChange={(e) => {
                    const nextMod = e.target.value;
                    setModuleId(nextMod);
                    const firstSubj = subjects.find((s) => s.moduleId === nextMod);
                    if (firstSubj) setSubjectId(firstSubj.id);
                  }}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
                >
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
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
                >
                  {formSubjects.map((s) => (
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
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
                >
                  {levels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Title, Subtitle, Estimated Minutes */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-3 space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">Título do Bloco</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Reações em Cadeia e Extinção Química"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">
                  Tempo de Leitura (min)
                </label>
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Math.max(1, Number(e.target.value) || 5))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Subtítulo (Opcional)</label>
              <input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              />
            </div>

            {/* Rich Formatting Toolbar + Textarea */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-400">
                Conteúdo Didático (Suporte a Títulos, Negrito, Tabelas, Fórmulas e Blocos de Segurança)
              </label>
              <div className="flex flex-wrap gap-1.5 p-2 rounded-t-lg bg-[#0E1117] border border-b-0 border-[#2A3140]">
                <button
                  type="button"
                  onClick={() => insertSnippet('## Nova Seção')}
                  className="px-2.5 py-1.5 rounded bg-[#181C24] hover:bg-[#232936] text-xs text-slate-200 inline-flex items-center gap-1"
                >
                  <Heading2 className="w-3.5 h-3.5" /> Seção
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('**texto em destaque**')}
                  className="px-2.5 py-1.5 rounded bg-[#181C24] hover:bg-[#232936] text-xs text-slate-200 inline-flex items-center gap-1"
                >
                  <Bold className="w-3.5 h-3.5" /> Negrito
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('*termo técnico*')}
                  className="px-2.5 py-1.5 rounded bg-[#181C24] hover:bg-[#232936] text-xs text-slate-200 inline-flex items-center gap-1"
                >
                  <Italic className="w-3.5 h-3.5" /> Itálico
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('- Item 1\n- Item 2')}
                  className="px-2.5 py-1.5 rounded bg-[#181C24] hover:bg-[#232936] text-xs text-slate-200 inline-flex items-center gap-1"
                >
                  <List className="w-3.5 h-3.5" /> Lista
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertSnippet(
                      '| Coluna 1 | Coluna 2 |\n| :--- | :--- |\n| Dado A | Dado B |'
                    )
                  }
                  className="px-2.5 py-1.5 rounded bg-[#181C24] hover:bg-[#232936] text-xs text-slate-200 inline-flex items-center gap-1"
                >
                  <Table className="w-3.5 h-3.5" /> Tabela
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('$$ Q = m · c · ΔT $$')}
                  className="px-2.5 py-1.5 rounded bg-[#181C24] hover:bg-[#232936] text-xs text-slate-200 inline-flex items-center gap-1"
                >
                  <Sigma className="w-3.5 h-3.5" /> Fórmula
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertSnippet('> [TEORIA] Inserir explicação científica aqui.')
                  }
                  className="px-2.5 py-1.5 rounded bg-sky-950/50 border border-sky-500/30 text-xs text-sky-300"
                >
                  + Bloco Teoria
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertSnippet(
                      '> [PROCEDIMENTO] Inserir recomendação operacional/segurança aqui.'
                    )
                  }
                  className="px-2.5 py-1.5 rounded bg-orange-950/50 border border-orange-500/30 text-xs text-orange-300"
                >
                  + Bloco Segurança
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertSnippet('> [NORMA] Referência normativa específica aqui.')
                  }
                  className="px-2.5 py-1.5 rounded bg-red-950/50 border border-red-500/30 text-xs text-red-300"
                >
                  + Bloco Norma
                </button>
              </div>
              <textarea
                rows={12}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full px-4 py-3 rounded-b-lg bg-[#0E1117] border border-[#2A3140] font-mono text-xs sm:text-sm text-slate-100 leading-relaxed focus:border-orange-500 focus:outline-none"
              />
            </div>

            {/* Images & Diagrams Manager */}
            <div className="space-y-3 pt-2 border-t border-[#222732]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-orange-400" />
                    Imagens e Diagramas Anexados
                  </span>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Cole a URL direta da imagem (HTTPS), link do Google Drive ou caminho /src/assets/.... A prévia abaixo mostra na hora se a imagem carrega no navegador.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setImages([...images, { url: '', caption: '' }])}
                  className="text-xs text-orange-400 hover:text-orange-300 font-medium shrink-0"
                >
                  + Adicionar Imagem
                </button>
              </div>
              {images.map((img, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-[#0E1117]/70 border border-[#222732] space-y-2.5"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                    <input
                      value={img.url}
                      onChange={(e) => {
                        const next = [...images];
                        next[idx] = { ...next[idx], url: e.target.value };
                        setImages(next);
                      }}
                      placeholder="https://... ou /src/assets/..."
                      className="md:col-span-6 px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
                    />
                    <input
                      value={img.caption}
                      onChange={(e) => {
                        const next = [...images];
                        next[idx] = { ...next[idx], caption: e.target.value };
                        setImages(next);
                      }}
                      placeholder="Legenda explicativa (opcional)"
                      className="md:col-span-4 px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
                    />
                    <div className="md:col-span-2 flex items-center justify-end gap-1.5">
                      {img.url.trim() && (
                        <button
                          type="button"
                          onClick={() =>
                            insertSnippet(
                              `![${img.caption.trim() || 'Ilustração'}](${normalizeImageUrl(img.url)})`
                            )
                          }
                          title="Inserir imagem no meio do texto"
                          className="px-2.5 py-1.5 rounded-lg bg-[#1A202B] hover:bg-[#242C3A] text-[11px] text-slate-200 whitespace-nowrap"
                        >
                          Inserir no texto
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setImages(images.filter((_, i) => i !== idx))}
                        className="p-2 text-red-400 hover:bg-red-950/40 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {img.url.trim() && (
                    <div className="rounded-lg overflow-hidden border border-[#262B36] max-w-sm">
                      <StudyImage
                        url={img.url}
                        caption={img.caption}
                        altFallback={`Prévia da imagem ${idx + 1}`}
                        compact
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Credibility, Normative Metadata & References */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#222732]">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">
                  Autor / Responsável Técnico
                </label>
                <input
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">
                  Norma Técnica Relacionada
                </label>
                <input
                  value={normReference}
                  onChange={(e) => setNormReference(e.target.value)}
                  placeholder="Ex: ABNT NBR 14608 / NR-23"
                  className="w-full px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">Fonte Geral</label>
                <input
                  value={sourceInfo}
                  onChange={(e) => setSourceInfo(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">
                Observações sobre Limitações do Conteúdo
              </label>
              <textarea
                rows={2}
                value={limitationsNote}
                onChange={(e) => setLimitationsNote(e.target.value)}
                placeholder="Informe limites de aplicabilidade operacional ou particularidades estaduais..."
                className="w-full px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
              />
            </div>

            {/* References */}
            <div className="space-y-2.5 pt-2 border-t border-[#222732]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-orange-400" />
                  Referências Bibliográficas
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setReferences([
                      ...references,
                      { title: '', source: '', normCode: '', url: '' },
                    ])
                  }
                  className="text-xs text-orange-400 hover:text-orange-300 font-medium"
                >
                  + Adicionar Referência
                </button>
              </div>
              {references.map((ref, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <input
                    value={ref.title}
                    onChange={(e) => {
                      const next = [...references];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setReferences(next);
                    }}
                    placeholder="Título da obra/manual"
                    className="md:col-span-4 px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
                  />
                  <input
                    value={ref.source}
                    onChange={(e) => {
                      const next = [...references];
                      next[idx] = { ...next[idx], source: e.target.value };
                      setReferences(next);
                    }}
                    placeholder="Instituição / Autor"
                    className="md:col-span-4 px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
                  />
                  <input
                    value={ref.normCode}
                    onChange={(e) => {
                      const next = [...references];
                      next[idx] = { ...next[idx], normCode: e.target.value };
                      setReferences(next);
                    }}
                    placeholder="Código / Edição"
                    className="md:col-span-3 px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setReferences(references.filter((_, i) => i !== idx))}
                    className="p-2 text-red-400 hover:bg-red-950/40 rounded-lg justify-self-end"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* External Links */}
            <div className="space-y-2.5 pt-2 border-t border-[#222732]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Links Externos</span>
                <button
                  type="button"
                  onClick={() =>
                    setExternalLinks([...externalLinks, { label: '', url: '' }])
                  }
                  className="text-xs text-orange-400 hover:text-orange-300 font-medium"
                >
                  + Adicionar Link
                </button>
              </div>
              {externalLinks.map((lnk, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <input
                    value={lnk.label}
                    onChange={(e) => {
                      const next = [...externalLinks];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setExternalLinks(next);
                    }}
                    placeholder="Rótulo do link"
                    className="md:col-span-5 px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
                  />
                  <input
                    value={lnk.url}
                    onChange={(e) => {
                      const next = [...externalLinks];
                      next[idx] = { ...next[idx], url: e.target.value };
                      setExternalLinks(next);
                    }}
                    placeholder="https://..."
                    className="md:col-span-6 px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setExternalLinks(externalLinks.filter((_, i) => i !== idx))
                    }
                    className="p-2 text-red-400 hover:bg-red-950/40 rounded-lg justify-self-end"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Save Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#222732]">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('draft')}
                className="px-4 py-2.5 rounded-lg bg-[#1C2029] hover:bg-[#252B37] text-xs font-semibold text-slate-200 transition-colors"
              >
                Salvar como Rascunho
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('published')}
                className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors"
              >
                {saving ? 'Salvando...' : 'Publicar Bloco'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- List View ---
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Gerenciar Blocos de Estudo</h1>
          <p className="text-sm text-slate-400 mt-1">
            Crie aulas independentes por assunto e nível, salve rascunhos e publique quando estiver pronto.
          </p>
        </div>
        <button
          onClick={openNew}
          disabled={modules.length === 0 || subjects.length === 0 || levels.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 text-xs font-semibold text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          Novo Bloco de Estudo
        </button>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/40 flex items-center justify-between gap-3 text-xs text-emerald-200">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {saveSuccess}
          </span>
          <button
            type="button"
            onClick={() => setSaveSuccess(null)}
            className="text-emerald-300 hover:text-white"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select
          value={filterModule}
          onChange={(e) => {
            setFilterModule(e.target.value);
            setFilterSubject('all');
          }}
          className="px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
        >
          <option value="all">Todos os módulos</option>
          {modules.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>

        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
        >
          <option value="all">Todos os assuntos</option>
          {subjects
            .filter((s) => filterModule === 'all' || s.moduleId === filterModule)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
        </select>

        <select
          value={filterLevel}
          onChange={(e) => setFilterLevel(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
        >
          <option value="all">Todos os níveis</option>
          {levels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>

      {/* Blocks List */}
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
        {filteredBlocks.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Nenhum bloco encontrado com esses filtros.
          </div>
        ) : (
          <div className="divide-y divide-[#202530]">
            {filteredBlocks.map((blk, idx) => {
              const subj = subjects.find((s) => s.id === blk.subjectId);
              const lvl = levels.find((l) => l.id === blk.levelId);
              return (
                <div
                  key={blk.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#181C24]"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs text-slate-400 tabular-nums flex flex-wrap items-center gap-2">
                      <span
                        className={
                          blk.status === 'published' ? 'text-emerald-400' : 'text-amber-400'
                        }
                      >
                        {blk.status === 'published' ? 'Publicado' : 'Rascunho'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{subj?.title || 'Assunto'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{lvl?.code || 'Nível'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{blk.estimatedMinutes} min</span>
                      {blk.images && blk.images.filter((i) => i.url?.trim()).length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-300">
                            {blk.images.filter((i) => i.url?.trim()).length}{' '}
                            {blk.images.filter((i) => i.url?.trim()).length === 1
                              ? 'imagem'
                              : 'imagens'}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="text-sm font-semibold text-white">{blk.title}</div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => moveBlock(idx, -1)}
                      disabled={idx === 0}
                      className="p-2 rounded-lg hover:bg-[#252B37] text-slate-400 disabled:opacity-30"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => moveBlock(idx, 1)}
                      disabled={idx === filteredBlocks.length - 1}
                      className="p-2 rounded-lg hover:bg-[#252B37] text-slate-400 disabled:opacity-30"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => openEdit(blk)}
                      className="p-2 rounded-lg hover:bg-[#252B37] text-slate-300"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteStudyBlock(blk.id, blk.title)}
                      className="p-2 rounded-lg hover:bg-red-950/50 text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
