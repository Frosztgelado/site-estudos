import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Flag,
  HeartPulse,
  Shield,
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { ActiveView, DEFAULT_HERO_URL } from '../../types';

interface StudentDashboardProps {
  onNavigate: (view: ActiveView) => void;
  onOpenModule: (moduleId: string) => void;
  onOpenBlock: (blockId: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  onNavigate,
  onOpenModule,
  onOpenBlock,
}) => {
  const {
    user,
    settings,
    modules,
    studyBlocks,
    blockProgress,
    questionAttempts,
    flaggedQuestions,
    simuladoSessions,
  } = useAcademy();

  const totalBlocks = studyBlocks.length;
  const completedBlocksCount = studyBlocks.filter(
    (b) => blockProgress[b.id]?.completed
  ).length;
  const overallProgress =
    totalBlocks > 0 ? Math.round((completedBlocksCount / totalBlocks) * 100) : 0;

  const totalAttempts = questionAttempts.length;
  const correctAttempts = questionAttempts.filter((a) => a.isCorrect).length;
  const accuracy =
    totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;

  const wrongQuestionIds = new Set<string>();
  const latestByQ: Record<string, boolean> = {};
  // questionAttempts is sorted newest first
  questionAttempts.forEach((att) => {
    if (latestByQ[att.questionId] === undefined) {
      latestByQ[att.questionId] = att.isCorrect;
    }
  });
  Object.entries(latestByQ).forEach(([qId, ok]) => {
    if (!ok) wrongQuestionIds.add(qId);
  });

  const pendingReviewsCount = new Set([
    ...Object.keys(flaggedQuestions),
    ...Array.from(wrongQuestionIds),
  ]).size;

  // Recent accessed blocks
  const recentBlocks = Object.values(blockProgress)
    .sort((a, b) => (b.lastAccessedAt?.toMillis() || 0) - (a.lastAccessedAt?.toMillis() || 0))
    .map((bp) => studyBlocks.find((sb) => sb.id === bp.blockId))
    .filter((b): b is NonNullable<typeof b> => Boolean(b))
    .slice(0, 4);

  const firstName = (user?.displayName || 'Estudante').split(' ')[0];

  const getModuleIcon = (iconName: string) => {
    if (iconName === 'HeartPulse') return HeartPulse;
    if (iconName === 'Shield') return Shield;
    return Flame;
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-[#262B36] bg-[#14171E] min-h-[240px] flex items-end">
        <img
          src={DEFAULT_HERO_URL}
          alt="Treinamento operacional de Bombeiro Civil"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C0E12] via-[#0C0E12]/75 to-transparent" />
        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-orange-400">
              Olá, {firstName} · {settings.institutionName}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              Seu espaço de estudos, prática e revisão em Bombeiro Civil
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {settings.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => onNavigate('student_courses')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-sm font-semibold text-white transition-colors whitespace-nowrap"
            >
              <span>Continuar Estudando</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('student_simulados')}
              className="px-4 py-2.5 rounded-lg bg-[#1A1F29]/90 hover:bg-[#232A37] border border-[#2D3442] text-sm font-medium text-slate-100 transition-colors whitespace-nowrap"
            >
              Simulados
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Progresso Geral</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
            {overallProgress}%
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {completedBlocksCount} de {totalBlocks} tópicos concluídos
          </div>
        </div>

        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Aproveitamento</span>
            <ClipboardCheck className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
            {accuracy}%
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {correctAttempts} acertos em {totalAttempts} tentativas
          </div>
        </div>

        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Para Revisar</span>
            <Flag className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
            {pendingReviewsCount}
          </div>
          <button
            onClick={() => onNavigate('student_reviews')}
            className="text-xs text-orange-400 hover:text-orange-300 font-medium"
          >
            Abrir Minhas Revisões
          </button>
        </div>

        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Simulados Concluídos</span>
            <BookOpen className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
            {simuladoSessions.length}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {simuladoSessions[0]
              ? `Último: ${simuladoSessions[0].accuracy}%`
              : 'Nenhum realizado ainda'}
          </div>
        </div>
      </section>

      {/* Modules Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Áreas de Estudo</h2>
          <button
            onClick={() => onNavigate('student_courses')}
            className="text-xs font-medium text-orange-400 hover:text-orange-300"
          >
            Explorar tudo
          </button>
        </div>

        {modules.length === 0 ? (
          <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-8 text-center text-sm text-slate-400">
            Nenhum conteúdo de estudo disponível no momento.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {modules.map((mod) => {
              const Icon = getModuleIcon(mod.iconName);
              const modBlocks = studyBlocks.filter((b) => b.moduleId === mod.id);
              const done = modBlocks.filter((b) => blockProgress[b.id]?.completed).length;
              const pct =
                modBlocks.length > 0 ? Math.round((done / modBlocks.length) * 100) : 0;

              return (
                <button
                  key={mod.id}
                  onClick={() => onOpenModule(mod.id)}
                  className="bg-[#14171E] border border-[#262B36] hover:border-orange-500/60 rounded-xl p-6 text-left transition-colors flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Icon className="w-5 h-5 text-orange-400" />
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {done}/{modBlocks.length} tópicos
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white leading-snug">{mod.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-400 line-clamp-2 leading-relaxed">
                      {mod.description}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-400 tabular-nums">
                      <span>Conclusão</span>
                      <span className="font-mono text-slate-200">{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#0C0E12] overflow-hidden">
                      <div
                        className="h-full bg-orange-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Study Blocks & Recent Simulados */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-white">Últimos Conteúdos Acessados</h3>
          {recentBlocks.length === 0 ? (
            <p className="text-sm text-slate-400">
              Inicie a leitura de qualquer tópico para acompanhar aqui seus estudos em andamento.
            </p>
          ) : (
            <div className="divide-y divide-[#202530]">
              {recentBlocks.map((blk) => {
                const done = Boolean(blockProgress[blk.id]?.completed);
                return (
                  <button
                    key={blk.id}
                    onClick={() => onOpenBlock(blk.id)}
                    className="w-full py-3.5 first:pt-0 last:pb-0 text-left flex items-center justify-between gap-3 hover:text-orange-300 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">{blk.title}</div>
                      <div className="text-xs text-slate-400 tabular-nums">
                        {blk.estimatedMinutes} min · {done ? 'Concluído' : 'Em andamento'}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-white">Histórico Recente de Simulados</h3>
          {simuladoSessions.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-400">
                Você ainda não realizou nenhum simulado.
              </p>
              <button
                onClick={() => onNavigate('student_simulados')}
                className="px-4 py-2 rounded-lg bg-[#1C2029] hover:bg-[#252B37] text-xs font-medium text-white transition-colors"
              >
                Iniciar Primeiro Simulado
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#202530]">
              {simuladoSessions.slice(0, 4).map((sess) => (
                <div
                  key={sess.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">{sess.title}</div>
                    <div className="text-xs text-slate-400 tabular-nums">
                      {sess.correctCount}/{sess.totalQuestions} acertos ·{' '}
                      {Math.floor(sess.durationSeconds / 60)}m {sess.durationSeconds % 60}s
                    </div>
                  </div>
                  <div className="font-mono text-sm font-semibold text-orange-400 tabular-nums shrink-0">
                    {sess.accuracy}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
