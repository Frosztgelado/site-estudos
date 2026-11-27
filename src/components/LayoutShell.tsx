import React, { useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  Database,
  FileText,
  Flag,
  HelpCircle,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  Sliders,
  X,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { ActiveView, DEFAULT_EMBLEM_URL } from '../types';

interface LayoutShellProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  children: React.ReactNode;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeView,
  onNavigate,
  children,
}) => {
  const { user, isAdmin, viewMode, setViewMode, settings, logout } = useAcademy();
  const [mobileOpen, setMobileOpen] = useState(false);

  const studentNav: { view: ActiveView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { view: 'student_dashboard', label: 'Visão Geral', icon: LayoutDashboard },
    { view: 'student_courses', label: 'Biblioteca de Estudos', icon: BookOpen },
    { view: 'student_practice', label: 'Banco de Questões', icon: HelpCircle },
    { view: 'student_simulados', label: 'Simulados', icon: ClipboardCheck },
    { view: 'student_reviews', label: 'Minhas Revisões', icon: Flag },
    { view: 'student_search', label: 'Busca Global', icon: Search },
  ];

  const adminNav: { view: ActiveView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { view: 'admin_dashboard', label: 'Resumo Admin', icon: Shield },
    { view: 'admin_modules', label: 'Módulos e Assuntos', icon: BookOpen },
    { view: 'admin_levels', label: 'Níveis Dinâmicos', icon: Layers },
    { view: 'admin_blocks', label: 'Blocos de Estudo', icon: FileText },
    { view: 'admin_questions', label: 'Gerenciar Questões', icon: HelpCircle },
    { view: 'admin_simulados', label: 'Gerenciar Simulados', icon: Sliders },
    { view: 'admin_import_export', label: 'Importar e Backup', icon: Database },
    { view: 'admin_settings', label: 'Personalização', icon: Settings },
  ];

  const handleSelectNav = (v: ActiveView) => {
    onNavigate(v);
    setMobileOpen(false);
  };

  const handleSwitchMode = (target: 'student' | 'admin') => {
    setViewMode(target);
    onNavigate(target === 'admin' ? 'admin_dashboard' : 'student_dashboard');
    setMobileOpen(false);
  };

  const activeNavLabel =
    [...studentNav, ...adminNav].find((n) => n.view === activeView)?.label ||
    (activeView === 'student_block_reader' ? 'Leitura de Tópico' : 'Plataforma');

  const navItems = viewMode === 'admin' && isAdmin ? adminNav : studentNav;

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#11141B] border-r border-[#1E232D]">
      {/* Institution Brand */}
      <div className="px-5 py-5 border-b border-[#1E232D] flex items-center gap-3">
        <img
          src={settings.logoUrl || DEFAULT_EMBLEM_URL}
          alt={settings.institutionName}
          referrerPolicy="no-referrer"
          className="w-10 h-10 rounded-lg object-cover border border-[#262B36] shrink-0"
        />
        <div className="min-w-0">
          <div className="text-sm font-bold text-white truncate font-display">
            {settings.institutionName}
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            {viewMode === 'admin' && isAdmin ? 'Painel Administrativo' : 'Meu Espaço de Estudos'}
          </div>
        </div>
      </div>

      {/* Mode Switcher for Admins */}
      {isAdmin && (
        <div className="px-4 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0C0E12] border border-[#222732]">
            <button
              onClick={() => handleSwitchMode('student')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'student'
                  ? 'bg-[#1D222D] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Estudante
            </button>
            <button
              onClick={() => handleSwitchMode('admin')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'admin'
                  ? 'bg-red-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Admin
            </button>
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            activeView === item.view ||
            (activeView === 'student_block_reader' && item.view === 'student_courses');
          return (
            <button
              key={item.view}
              onClick={() => handleSelectNav(item.view)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#1C212C] text-white border border-[#2D3545]'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-[#161A23] border border-transparent'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? 'text-orange-400' : 'text-slate-500'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Account Footer */}
      <div className="p-4 border-t border-[#1E232D] space-y-3">
        <div className="flex items-center gap-3 min-w-0">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Usuário'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-[#2D3442] shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[#1C2029] flex items-center justify-center text-xs font-semibold text-white shrink-0">
              {(user?.displayName || 'E')[0]}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">
              {user?.displayName || 'Estudante'}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {isAdmin ? 'Administrador' : 'Estudante'}
            </div>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#161A23] hover:bg-[#1E2430] border border-[#242A37] text-xs font-medium text-slate-300 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sair da Conta</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0C0E12] text-[#F1F3F6] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 p-1.5 rounded-lg bg-[#1C2029] text-slate-300"
              aria-label="Fechar menu"
            >
              <X className="w-4 h-4" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-30 bg-[#0C0E12]/90 backdrop-blur-md border-b border-[#1E232D] px-4 sm:px-8 py-3.5 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-[#14171E] border border-[#262B36] text-slate-200"
              aria-label="Abrir navegação"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-white truncate">
              {activeNavLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => handleSelectNav('student_search')}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#14171E] hover:bg-[#1C212C] border border-[#262B36] text-xs text-slate-300 transition-colors whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Buscar</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {children}
        </main>

        <footer className="border-t border-[#1A1E28] px-4 sm:px-8 py-5 text-xs text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>{settings.institutionName}</span>
          <span className="max-w-2xl">{settings.normDisclaimer}</span>
        </footer>
      </div>
    </div>
  );
};
