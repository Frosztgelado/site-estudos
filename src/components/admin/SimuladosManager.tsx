import React, { useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import {
  deleteSimuladoTemplate,
  saveSimuladoTemplate,
} from '../../lib/firestoreService';
import {
  QuestionDifficulty,
  SimuladoScopeType,
  SimuladoTemplate,
} from '../../types';

export const SimuladosManager: React.FC = () => {
  const { simulados, modules, subjects, levels, questions } = useAcademy();
  const [editing, setEditing] = useState<Partial<SimuladoTemplate> | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scopeType, setScopeType] = useState<SimuladoScopeType>('general');
  const [moduleId, setModuleId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [levelId, setLevelId] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | QuestionDifficulty>('all');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(20);
  const [selectionMode, setSelectionMode] = useState<'random' | 'manual'>('random');
  const [manualQuestionIds, setManualQuestionIds] = useState<string[]>([]);
  const [showAnswersDuringQuiz, setShowAnswersDuringQuiz] = useState(false);
  const [maxAttempts, setMaxAttempts] = useState(0);
  const [published, setPublished] = useState(true);

  const openNew = () => {
    setEditing({});
    setTitle('');
    setDescription('');
    setScopeType('general');
    setModuleId(modules[0]?.id || '');
    setSubjectId(subjects[0]?.id || '');
    setLevelId(levels[0]?.id || '');
    setQuestionCount(10);
    setDifficultyFilter('all');
    setTimeLimitMinutes(20);
    setSelectionMode('random');
    setManualQuestionIds([]);
    setShowAnswersDuringQuiz(false);
    setMaxAttempts(0);
    setPublished(true);
  };

  const openEdit = (s: SimuladoTemplate) => {
    setEditing(s);
    setTitle(s.title);
    setDescription(s.description);
    setScopeType(s.scopeType);
    setModuleId(s.moduleId);
    setSubjectId(s.subjectId);
    setLevelId(s.levelId);
    setQuestionCount(s.questionCount);
    setDifficultyFilter(s.difficultyFilter);
    setTimeLimitMinutes(s.timeLimitMinutes);
    setSelectionMode(s.selectionMode);
    setManualQuestionIds(s.manualQuestionIds || []);
    setShowAnswersDuringQuiz(s.showAnswersDuringQuiz);
    setMaxAttempts(s.maxAttempts);
    setPublished(s.published);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await saveSimuladoTemplate({
        id: editing?.id,
        title,
        description,
        scopeType,
        moduleId: scopeType === 'module' ? moduleId : '',
        subjectId: scopeType === 'subject' ? subjectId : '',
        levelId: scopeType === 'level' ? levelId : '',
        questionCount,
        difficultyFilter,
        timeLimitMinutes,
        selectionMode,
        manualQuestionIds: selectionMode === 'manual' ? manualQuestionIds : [],
        showAnswersDuringQuiz,
        maxAttempts,
        published,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const toggleManualQ = (qid: string) => {
    setManualQuestionIds((prev) =>
      prev.includes(qid) ? prev.filter((id) => id !== qid) : [...prev, qid]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Gerenciar Simulados</h1>
          <p className="text-sm text-slate-400 mt-1">
            Configure provas e simulados por módulo, assunto, nível ou seleção manual de questões.
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          Novo Simulado
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#14171E] border border-orange-500/40 rounded-xl p-6 space-y-5"
        >
          <h2 className="text-base font-bold text-white">
            {editing.id ? 'Editar Simulado' : 'Configurar Novo Simulado'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Título</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Escopo</label>
              <select
                value={scopeType}
                onChange={(e) => setScopeType(e.target.value as SimuladoScopeType)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              >
                <option value="general">Geral</option>
                <option value="module">Por Módulo</option>
                <option value="subject">Por Assunto</option>
                <option value="level">Por Nível</option>
                <option value="custom">Personalizado</option>
              </select>
            </div>
          </div>

          {scopeType === 'module' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Módulo Alvo</label>
              <select
                value={moduleId}
                onChange={(e) => setModuleId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              >
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {scopeType === 'subject' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Assunto Alvo</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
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

          {scopeType === 'level' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Nível Alvo</label>
              <select
                value={levelId}
                onChange={(e) => setLevelId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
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
            <label className="block text-xs font-medium text-slate-400">Descrição</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Qtd. Questões</label>
              <input
                type="number"
                min={1}
                max={200}
                value={questionCount}
                onChange={(e) => setQuestionCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Dificuldade</label>
              <select
                value={difficultyFilter}
                onChange={(e) =>
                  setDifficultyFilter(e.target.value as 'all' | QuestionDifficulty)
                }
                className="w-full px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              >
                <option value="all">Todas</option>
                <option value="easy">Fácil</option>
                <option value="medium">Média</option>
                <option value="hard">Difícil</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">
                Tempo Limite (min)
              </label>
              <input
                type="number"
                min={0}
                max={360}
                value={timeLimitMinutes}
                onChange={(e) => setTimeLimitMinutes(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">
                Máx. Tentativas (0 = livre)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={maxAttempts}
                onChange={(e) => setMaxAttempts(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white font-mono"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-400">
              Modo de Seleção de Questões
            </label>
            <div className="flex gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
                <input
                  type="radio"
                  checked={selectionMode === 'random'}
                  onChange={() => setSelectionMode('random')}
                  className="accent-orange-500"
                />
                <span>Aleatória pelo filtro</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
                <input
                  type="radio"
                  checked={selectionMode === 'manual'}
                  onChange={() => setSelectionMode('manual')}
                  className="accent-orange-500"
                />
                <span>Seleção manual ({manualQuestionIds.length} marcadas)</span>
              </label>
            </div>
          </div>

          {selectionMode === 'manual' && (
            <div className="max-h-52 overflow-y-auto p-3 rounded-lg bg-[#0E1117] border border-[#242936] space-y-2">
              {questions.map((q) => (
                <label
                  key={q.id}
                  className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={manualQuestionIds.includes(q.id)}
                    onChange={() => toggleManualQ(q.id)}
                    className="accent-orange-500 mt-0.5"
                  />
                  <span className="line-clamp-1">{q.prompt}</span>
                </label>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#222732]">
            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAnswersDuringQuiz}
                  onChange={(e) => setShowAnswersDuringQuiz(e.target.checked)}
                  className="accent-orange-500 w-4 h-4"
                />
                <span>Exibir respostas durante o simulado</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="accent-orange-500 w-4 h-4"
                />
                <span>Publicado</span>
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg bg-[#1C2029] text-xs font-medium text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white"
              >
                {saving ? 'Salvando...' : 'Salvar Simulado'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
        {simulados.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Nenhum simulado configurado.
          </div>
        ) : (
          <div className="divide-y divide-[#202530]">
            {simulados.map((s) => (
              <div
                key={s.id}
                className="p-5 flex items-center justify-between gap-4 hover:bg-[#181C24]"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-xs text-slate-400 tabular-nums">
                    {s.published ? 'Publicado' : 'Oculto'} · {s.questionCount} questões ·{' '}
                    {s.timeLimitMinutes > 0 ? `${s.timeLimitMinutes} min` : 'Tempo livre'}
                  </div>
                  <div className="text-sm font-semibold text-white">{s.title}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => openEdit(s)}
                    className="p-2 rounded-lg hover:bg-[#252B37] text-slate-300"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteSimuladoTemplate(s.id, s.title)}
                    className="p-2 rounded-lg hover:bg-red-950/50 text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
