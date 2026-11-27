import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Plus, Trash2 } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { deleteLevel, saveLevel } from '../../lib/firestoreService';
import { AccentTone, Level } from '../../types';

export const LevelsManager: React.FC = () => {
  const { levels } = useAcademy();
  const [editing, setEditing] = useState<Partial<Level> | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [accentTone, setAccentTone] = useState<AccentTone>('amber');
  const [published, setPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing({});
    setName('');
    setCode(`N${levels.length + 1}`);
    setDescription('');
    setAccentTone('amber');
    setPublished(true);
  };

  const openEdit = (lvl: Level) => {
    setEditing(lvl);
    setName(lvl.name);
    setCode(lvl.code);
    setDescription(lvl.description);
    setAccentTone(lvl.accentTone);
    setPublished(lvl.published);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    setSaving(true);
    try {
      await saveLevel({
        id: editing?.id,
        name,
        code,
        description,
        accentTone,
        published,
        order: editing?.order ?? levels.length + 1,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const moveLevel = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= levels.length) return;
    const a = levels[idx];
    const b = levels[target];
    await saveLevel({ ...a, order: b.order });
    await saveLevel({ ...b, order: a.order });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Níveis de Aprofundamento Dinâmicos</h1>
          <p className="text-sm text-slate-400 mt-1">
            Adicione, renomeie, reorganize ou remova níveis de profundidade livremente — sem limites fixos no código.
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          Novo Nível
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#14171E] border border-orange-500/40 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-white">
            {editing.id ? 'Editar Nível' : 'Criar Novo Nível de Aprofundamento'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Nome do Nível</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Nível 4 — Perícia e Engenharia"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Sigla / Código</label>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ex: N4"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Descrição Pedagógica</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva o objetivo científico/prático deste nível..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Tom Visual</label>
              <select
                value={accentTone}
                onChange={(e) => setAccentTone(e.target.value as AccentTone)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              >
                <option value="emerald">Verde (Fundamental)</option>
                <option value="amber">Laranja (Aprofundamento)</option>
                <option value="crimson">Vermelho (Avançado)</option>
                <option value="blue">Azul Técnico</option>
                <option value="slate">Neutro Grafite</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="accent-orange-500 w-4 h-4"
              />
              <span>Publicado</span>
            </label>
            <div className="flex items-center gap-2">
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
                className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white"
              >
                {saving ? 'Salvando...' : 'Salvar Nível'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
        {levels.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Nenhum nível cadastrado ainda. Clique em "Novo Nível" para criar o primeiro.
          </div>
        ) : (
          <div className="divide-y divide-[#202530]">
            {levels.map((lvl, idx) => (
              <div
                key={lvl.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#181C24]"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
                    <span className="font-mono font-semibold text-orange-400">{lvl.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>Ordem #{idx + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span>{lvl.published ? 'Publicado' : 'Oculto'}</span>
                  </div>
                  <div className="text-base font-semibold text-white">{lvl.name}</div>
                  {lvl.description && (
                    <p className="text-xs sm:text-sm text-slate-400">{lvl.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => moveLevel(idx, -1)}
                    disabled={idx === 0}
                    className="p-2 rounded-lg hover:bg-[#252B37] text-slate-400 disabled:opacity-30"
                    title="Mover para cima"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => moveLevel(idx, 1)}
                    disabled={idx === levels.length - 1}
                    className="p-2 rounded-lg hover:bg-[#252B37] text-slate-400 disabled:opacity-30"
                    title="Mover para baixo"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openEdit(lvl)}
                    className="p-2 rounded-lg hover:bg-[#252B37] text-slate-300"
                    title="Editar"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteLevel(lvl.id, lvl.name)}
                    className="p-2 rounded-lg hover:bg-red-950/50 text-red-400"
                    title="Excluir"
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
