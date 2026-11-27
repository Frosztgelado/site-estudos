import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import {
  cleanupOrphanedContent,
  deleteModule,
  deleteSubject,
  saveModule,
  saveSubject,
} from '../../lib/firestoreService';
import { Module, Subject } from '../../types';

export const ModulesSubjectsManager: React.FC = () => {
  const { modules, subjects, levels, studyBlocks } = useAcademy();
  const [selectedModuleId, setSelectedModuleId] = useState<string>(modules[0]?.id || '');
  const [cleaningOrphans, setCleaningOrphans] = useState(false);

  // Module form state
  const [editingModule, setEditingModule] = useState<Partial<Module> | null>(null);
  const [modTitle, setModTitle] = useState('');
  const [modDesc, setModDesc] = useState('');
  const [modIcon, setModIcon] = useState('Flame');
  const [modPublished, setModPublished] = useState(true);

  // Subject form state
  const [editingSubject, setEditingSubject] = useState<Partial<Subject> | null>(null);
  const [subjTitle, setSubjTitle] = useState('');
  const [subjDesc, setSubjDesc] = useState('');
  const [subjLevels, setSubjLevels] = useState<string[]>([]);
  const [subjPublished, setSubjPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const openNewModule = () => {
    setEditingModule({});
    setModTitle('');
    setModDesc('');
    setModIcon('Flame');
    setModPublished(true);
  };

  const openEditModule = (mod: Module) => {
    setEditingModule(mod);
    setModTitle(mod.title);
    setModDesc(mod.description);
    setModIcon(mod.iconName || 'Flame');
    setModPublished(mod.published);
  };

  const handleSaveModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modTitle.trim()) return;
    setSaving(true);
    try {
      const id = await saveModule({
        id: editingModule?.id,
        title: modTitle,
        description: modDesc,
        iconName: modIcon,
        order: editingModule?.order ?? modules.length + 1,
        published: modPublished,
      });
      setEditingModule(null);
      setSelectedModuleId(id);
    } finally {
      setSaving(false);
    }
  };

  const moveModule = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= modules.length) return;
    const a = modules[idx];
    const b = modules[target];
    await saveModule({ ...a, order: b.order });
    await saveModule({ ...b, order: a.order });
  };

  const activeModule =
    modules.find((m) => m.id === selectedModuleId) || modules[0] || null;
  const moduleSubjects = activeModule
    ? subjects.filter((s) => s.moduleId === activeModule.id).sort((a, b) => a.order - b.order)
    : [];

  const openNewSubject = () => {
    setEditingSubject({});
    setSubjTitle('');
    setSubjDesc('');
    setSubjLevels(levels.map((l) => l.id));
    setSubjPublished(true);
  };

  const openEditSubject = (s: Subject) => {
    setEditingSubject(s);
    setSubjTitle(s.title);
    setSubjDesc(s.description);
    setSubjLevels(s.levelIds || []);
    setSubjPublished(s.published);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModule || !subjTitle.trim()) return;
    setSaving(true);
    try {
      await saveSubject({
        id: editingSubject?.id,
        moduleId: activeModule.id,
        title: subjTitle,
        description: subjDesc,
        levelIds: subjLevels,
        order: editingSubject?.order ?? moduleSubjects.length + 1,
        published: subjPublished,
      });
      setEditingSubject(null);
    } finally {
      setSaving(false);
    }
  };

  const moveSubject = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= moduleSubjects.length) return;
    const a = moduleSubjects[idx];
    const b = moduleSubjects[target];
    await saveSubject({ ...a, order: b.order });
    await saveSubject({ ...b, order: a.order });
  };

  const toggleSubjLevel = (lid: string) => {
    setSubjLevels((prev) =>
      prev.includes(lid) ? prev.filter((id) => id !== lid) : [...prev, lid]
    );
  };

  const validModuleIds = new Set(modules.map((m) => m.id));
  const orphanSubjects = subjects.filter((s) => !validModuleIds.has(s.moduleId));
  const validSubjectIds = new Set(
    subjects.filter((s) => validModuleIds.has(s.moduleId)).map((s) => s.id)
  );
  const orphanBlocks = studyBlocks.filter(
    (b) => !validModuleIds.has(b.moduleId) || !validSubjectIds.has(b.subjectId)
  );

  const handleCleanupOrphans = async () => {
    setCleaningOrphans(true);
    try {
      await cleanupOrphanedContent(
        orphanSubjects.map((s) => s.id),
        orphanBlocks.map((b) => b.id)
      );
    } finally {
      setCleaningOrphans(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Gerenciar Módulos e Assuntos</h1>
          <p className="text-sm text-slate-400 mt-1">
            Crie módulos, organize assuntos, associe níveis de aprofundamento e controle publicação.
          </p>
        </div>
        <button
          onClick={openNewModule}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          Novo Módulo
        </button>
      </div>

      {(orphanSubjects.length > 0 || orphanBlocks.length > 0) && (
        <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/40 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-amber-200 leading-relaxed">
            Existem <strong>{orphanSubjects.length}</strong> assunto(s) e{' '}
            <strong>{orphanBlocks.length}</strong> bloco(s) antigos vinculados a módulos já excluídos.
          </div>
          <button
            type="button"
            disabled={cleaningOrphans}
            onClick={handleCleanupOrphans}
            className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-xs font-semibold text-white transition-colors shrink-0"
          >
            {cleaningOrphans ? 'Limpando...' : 'Limpar Registros Órfãos'}
          </button>
        </div>
      )}

      {/* Module Editor Modal / Inline Form */}
      {editingModule && (
        <form
          onSubmit={handleSaveModule}
          className="bg-[#14171E] border border-orange-500/40 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-white">
            {editingModule.id ? 'Editar Módulo' : 'Criar Novo Módulo'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Título do Módulo</label>
              <input
                required
                value={modTitle}
                onChange={(e) => setModTitle(e.target.value)}
                placeholder="Ex: Prevenção e Combate a Incêndios"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Ícone</label>
              <select
                value={modIcon}
                onChange={(e) => setModIcon(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              >
                <option value="Flame">Combate a Incêndio (Chama)</option>
                <option value="HeartPulse">APH / Resgate (Pulso)</option>
                <option value="Shield">Segurança / Normas (Escudo)</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">Descrição</label>
            <textarea
              rows={2}
              value={modDesc}
              onChange={(e) => setModDesc(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={modPublished}
                onChange={(e) => setModPublished(e.target.checked)}
                className="accent-orange-500 w-4 h-4"
              />
              <span>Publicado para estudantes</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingModule(null)}
                className="px-4 py-2 rounded-lg bg-[#1C2029] text-xs font-medium text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white"
              >
                {saving ? 'Salvando...' : 'Salvar Módulo'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Modules Column */}
        <div className="lg:col-span-5 bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#222732] text-sm font-semibold text-white">
            Módulos ({modules.length})
          </div>
          {modules.length === 0 ? (
            <div className="p-6 text-sm text-slate-400">Nenhum módulo cadastrado.</div>
          ) : (
            <div className="divide-y divide-[#202530]">
              {modules.map((mod, idx) => {
                const isSelected = activeModule?.id === mod.id;
                return (
                  <div
                    key={mod.id}
                    className={`p-4 flex items-center justify-between gap-3 ${
                      isSelected ? 'bg-[#1C212C]' : 'hover:bg-[#181C24]'
                    }`}
                  >
                    <button
                      onClick={() => setSelectedModuleId(mod.id)}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-xs text-slate-400 tabular-nums">
                        Ordem #{idx + 1} · {mod.published ? 'Publicado' : 'Oculto (Rascunho)'}
                      </div>
                      <div className="text-sm font-semibold text-white truncate">
                        {mod.title}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => moveModule(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded hover:bg-[#252B37] text-slate-400 disabled:opacity-30"
                        title="Mover para cima"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => moveModule(idx, 1)}
                        disabled={idx === modules.length - 1}
                        className="p-1.5 rounded hover:bg-[#252B37] text-slate-400 disabled:opacity-30"
                        title="Mover para baixo"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          saveModule({ ...mod, published: !mod.published })
                        }
                        className="p-1.5 rounded hover:bg-[#252B37] text-slate-300"
                        title={mod.published ? 'Despublicar' : 'Publicar'}
                      >
                        {mod.published ? (
                          <Eye className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                        )}
                      </button>
                      <button
                        onClick={() => openEditModule(mod)}
                        className="p-1.5 rounded hover:bg-[#252B37] text-slate-300"
                        title="Editar"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          deleteModule(mod.id, mod.title, {
                            subjectIds: subjects
                              .filter((s) => s.moduleId === mod.id)
                              .map((s) => s.id),
                            studyBlockIds: studyBlocks
                              .filter((b) => b.moduleId === mod.id)
                              .map((b) => b.id),
                          })
                        }
                        className="p-1.5 rounded hover:bg-red-950/50 text-red-400"
                        title="Excluir módulo e seus assuntos/blocos"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Subjects Column */}
        <div className="lg:col-span-7 space-y-4">
          {activeModule ? (
            <>
              <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs text-orange-400">Assuntos de</div>
                  <h2 className="text-base font-bold text-white truncate">
                    {activeModule.title}
                  </h2>
                </div>
                <button
                  onClick={openNewSubject}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Novo Assunto
                </button>
              </div>

              {editingSubject && (
                <form
                  onSubmit={handleSaveSubject}
                  className="bg-[#14171E] border border-orange-500/40 rounded-xl p-6 space-y-4"
                >
                  <h3 className="text-sm font-bold text-white">
                    {editingSubject.id ? 'Editar Assunto' : 'Criar Novo Assunto'}
                  </h3>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-400">
                      Título do Assunto
                    </label>
                    <input
                      required
                      value={subjTitle}
                      onChange={(e) => setSubjTitle(e.target.value)}
                      placeholder="Ex: Tetraedro do Fogo"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-400">Descrição</label>
                    <textarea
                      rows={2}
                      value={subjDesc}
                      onChange={(e) => setSubjDesc(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-slate-400">
                      Níveis de Aprofundamento Associados
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {levels.map((lvl) => {
                        const checked = subjLevels.includes(lvl.id);
                        return (
                          <button
                            type="button"
                            key={lvl.id}
                            onClick={() => toggleSubjLevel(lvl.id)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                              checked
                                ? 'bg-orange-600/20 border-orange-500 text-orange-200'
                                : 'bg-[#0E1117] border-[#262B36] text-slate-400'
                            }`}
                          >
                            {lvl.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={subjPublished}
                        onChange={(e) => setSubjPublished(e.target.checked)}
                        className="accent-orange-500 w-4 h-4"
                      />
                      <span>Publicado</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingSubject(null)}
                        className="px-3.5 py-2 rounded-lg bg-[#1C2029] text-xs font-medium text-slate-300"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white"
                      >
                        {saving ? 'Salvando...' : 'Salvar Assunto'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
                {moduleSubjects.length === 0 ? (
                  <div className="p-6 text-sm text-slate-400">
                    Nenhum assunto neste módulo ainda.
                  </div>
                ) : (
                  <div className="divide-y divide-[#202530]">
                    {moduleSubjects.map((subj, idx) => (
                      <div
                        key={subj.id}
                        className="p-4 flex items-center justify-between gap-4 hover:bg-[#181C24]"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="text-xs text-slate-400 tabular-nums">
                            #{idx + 1} · {subj.levelIds.length} nível(is) ·{' '}
                            {subj.published ? 'Publicado' : 'Rascunho'}
                          </div>
                          <div className="text-sm font-semibold text-white">{subj.title}</div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => moveSubject(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded hover:bg-[#252B37] text-slate-400 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => moveSubject(idx, 1)}
                            disabled={idx === moduleSubjects.length - 1}
                            className="p-1.5 rounded hover:bg-[#252B37] text-slate-400 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openEditSubject(subj)}
                            className="p-1.5 rounded hover:bg-[#252B37] text-slate-300"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() =>
                              deleteSubject(subj.id, subj.title, {
                                studyBlockIds: studyBlocks
                                  .filter((b) => b.subjectId === subj.id)
                                  .map((b) => b.id),
                              })
                            }
                            className="p-1.5 rounded hover:bg-red-950/50 text-red-400"
                            title="Excluir assunto e seus blocos"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-8 text-center text-sm text-slate-400">
              Crie ou selecione um módulo ao lado para gerenciar seus assuntos.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
