import React, { useState } from 'react';
import {
  BookOpen,
  Database,
  FileText,
  Flame,
  HelpCircle,
  Layers,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { seedInitialCurriculum } from '../../lib/firestoreService';
import { ActiveView } from '../../types';

interface AdminDashboardProps {
  onNavigate: (view: ActiveView) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const { modules, subjects, levels, studyBlocks, questions, simulados, auditLogs } =
    useAcademy();
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');
  const [seedIsError, setSeedIsError] = useState(false);

  const publishedBlocks = studyBlocks.filter((b) => b.status === 'published').length;
  const draftBlocks = studyBlocks.filter((b) => b.status === 'draft').length;
  const publishedQuestions = questions.filter((q) => q.status === 'published').length;
  const draftQuestions = questions.filter((q) => q.status === 'draft').length;

  const handleSeed = async () => {
    setSeeding(true);
    setSeedMessage('');
    setSeedIsError(false);
    try {
      await seedInitialCurriculum();
      setSeedMessage(
        'Estrutura inicial de Bombeiro Civil gravada no Firestore com sucesso. Todos os itens podem ser editados ou removidos livremente.'
      );
    } catch (err) {
      setSeedIsError(true);
      let msg = err instanceof Error ? err.message : 'Erro ao inicializar estrutura base.';
      try {
        const parsed = JSON.parse(msg) as { error?: string; path?: string };
        if (parsed?.error) {
          msg = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
        }
      } catch {
        // Keep raw message if not JSON
      }
      setSeedMessage(msg);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Painel Administrativo</h1>
          <p className="text-sm text-slate-400 mt-1">
            Gerencie módulos, assuntos, níveis dinâmicos, blocos didáticos, questões e simulados em tempo real.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigate('admin_blocks')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo Bloco de Estudo
          </button>
          <button
            onClick={() => onNavigate('admin_questions')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C2029] hover:bg-[#252B37] border border-[#2D3442] text-xs font-semibold text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-orange-400" />
            Nova Questão
          </button>
        </div>
      </div>

      {/* Seed Prompt if database has 0 modules */}
      {modules.length === 0 && (
        <div className="bg-[#14171E] border border-orange-500/40 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-orange-300">
              <Database className="w-4 h-4" />
              <span>Banco de Conteúdo Vazio</span>
            </div>
            <p className="text-sm text-slate-300">
              Deseja inicializar o curso com módulos, níveis, blocos didáticos e questões base de Bombeiro Civil no Firestore? Tudo permanecerá 100% editável no painel.
            </p>
          </div>
          <button
            disabled={seeding}
            onClick={handleSeed}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{seeding ? 'Gravando no Firestore...' : 'Inicializar Estrutura Base'}</span>
          </button>
        </div>
      )}

      {seedMessage && (
        <div
          className={`p-4 rounded-xl border text-sm ${
            seedIsError
              ? 'bg-red-950/30 border-red-500/40 text-red-200'
              : 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
          }`}
        >
          {seedMessage}
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Módulos e Assuntos</span>
            <Flame className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {modules.length} / {subjects.length}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {levels.length} níveis configurados
          </div>
        </div>

        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Blocos de Estudo</span>
            <FileText className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {studyBlocks.length}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {publishedBlocks} publicados · {draftBlocks} rascunhos
          </div>
        </div>

        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Banco de Questões</span>
            <HelpCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {questions.length}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {publishedQuestions} publicadas · {draftQuestions} rascunhos
          </div>
        </div>

        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Simulados</span>
            <Layers className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {simulados.length}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {simulados.filter((s) => s.published).length} publicados
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { view: 'admin_modules' as ActiveView, title: 'Módulos e Assuntos', desc: 'Organizar árvore do curso', icon: BookOpen },
          { view: 'admin_levels' as ActiveView, title: 'Níveis Dinâmicos', desc: 'Criar, renomear e ordenar', icon: Layers },
          { view: 'admin_blocks' as ActiveView, title: 'Editor de Blocos', desc: 'Aulas, fórmulas e normas', icon: FileText },
          { view: 'admin_import_export' as ActiveView, title: 'Importar & Backup', desc: 'JSON, CSV e restauração', icon: Database },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.view}
              onClick={() => onNavigate(card.view)}
              className="bg-[#14171E] border border-[#262B36] hover:border-orange-500/60 rounded-xl p-5 text-left transition-colors space-y-2"
            >
              <Icon className="w-5 h-5 text-orange-400" />
              <div className="text-sm font-semibold text-white">{card.title}</div>
              <div className="text-xs text-slate-400">{card.desc}</div>
            </button>
          );
        })}
      </div>

      {/* Recent Audit Logs */}
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#222732] flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Últimas Alterações Realizadas</h2>
          {modules.length > 0 && (
            <button
              disabled={seeding}
              onClick={handleSeed}
              className="text-xs text-slate-400 hover:text-orange-400 transition-colors"
            >
              {seeding ? 'Importando...' : 'Reinjetar Conteúdo Base'}
            </button>
          )}
        </div>
        {auditLogs.length === 0 ? (
          <div className="p-6 text-sm text-slate-400">
            Nenhuma alteração registrada ainda nesta sessão administrativa.
          </div>
        ) : (
          <div className="divide-y divide-[#202530]">
            {auditLogs.slice(0, 12).map((log) => (
              <div
                key={log.id}
                className="px-6 py-3.5 flex items-center justify-between gap-4 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-mono text-orange-400 mr-2">[{log.action}]</span>
                  <span className="text-white font-medium">{log.entityTitle}</span>
                  <span className="text-slate-400 ml-2">({log.entityType})</span>
                </div>
                <div className="text-slate-400 shrink-0">{log.actorName}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
