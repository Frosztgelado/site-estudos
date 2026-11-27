import React, { useState } from 'react';
import { AcademyProvider, useAcademy } from './context/AcademyContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { LayoutShell } from './components/LayoutShell';
import { StudentDashboard } from './components/student/StudentDashboard';
import { CourseExplorer } from './components/student/CourseExplorer';
import { StudyBlockReader } from './components/student/StudyBlockReader';
import { PracticeBankView } from './components/student/PracticeBankView';
import { SimuladosView } from './components/student/SimuladosView';
import { MyReviewsView } from './components/student/MyReviewsView';
import { GlobalSearchView } from './components/student/GlobalSearchView';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ModulesSubjectsManager } from './components/admin/ModulesSubjectsManager';
import { LevelsManager } from './components/admin/LevelsManager';
import { StudyBlocksManager } from './components/admin/StudyBlocksManager';
import { QuestionsManager } from './components/admin/QuestionsManager';
import { SimuladosManager } from './components/admin/SimuladosManager';
import { ImportExportManager } from './components/admin/ImportExportManager';
import { AcademySettingsManager } from './components/admin/AcademySettingsManager';
import { ActiveView } from './types';

const AppContent: React.FC = () => {
  const { user, authReady, isAdmin, dataLoading } = useAcademy();
  const [activeView, setActiveView] = useState<ActiveView>('student_dashboard');
  const [selectedModuleId, setSelectedModuleId] = useState<string>('');
  const [selectedBlockId, setSelectedBlockId] = useState<string>('');

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0C0E12] flex items-center justify-center p-6">
        <div className="space-y-3 text-center">
          <div className="w-8 h-8 rounded-full border-2 border-orange-500 border-t-transparent animate-spin mx-auto" />
          <p className="text-xs text-slate-400">Carregando plataforma...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const handleOpenModule = (moduleId: string) => {
    setSelectedModuleId(moduleId);
    setActiveView('student_courses');
  };

  const handleOpenBlock = (blockId: string) => {
    setSelectedBlockId(blockId);
    setActiveView('student_block_reader');
  };

  const renderView = () => {
    if (dataLoading && activeView === 'student_dashboard') {
      return (
        <div className="space-y-4">
          <div className="h-56 rounded-2xl bg-[#14171E] border border-[#262B36] animate-pulse" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 rounded-xl bg-[#14171E] border border-[#262B36] animate-pulse"
              />
            ))}
          </div>
        </div>
      );
    }

    // Admin views strictly guarded by isAdmin
    if (activeView.startsWith('admin_') && !isAdmin) {
      return (
        <StudentDashboard
          onNavigate={setActiveView}
          onOpenModule={handleOpenModule}
          onOpenBlock={handleOpenBlock}
        />
      );
    }

    switch (activeView) {
      case 'student_dashboard':
        return (
          <StudentDashboard
            onNavigate={setActiveView}
            onOpenModule={handleOpenModule}
            onOpenBlock={handleOpenBlock}
          />
        );
      case 'student_courses':
        return (
          <CourseExplorer
            initialModuleId={selectedModuleId}
            onOpenBlock={handleOpenBlock}
          />
        );
      case 'student_block_reader':
        return (
          <StudyBlockReader
            blockId={selectedBlockId}
            onSelectBlock={handleOpenBlock}
            onBack={() => setActiveView('student_courses')}
          />
        );
      case 'student_practice':
        return <PracticeBankView />;
      case 'student_simulados':
        return <SimuladosView />;
      case 'student_reviews':
        return <MyReviewsView onOpenBlock={handleOpenBlock} />;
      case 'student_search':
        return (
          <GlobalSearchView
            onOpenModule={handleOpenModule}
            onOpenBlock={handleOpenBlock}
          />
        );
      case 'admin_dashboard':
        return <AdminDashboard onNavigate={setActiveView} />;
      case 'admin_modules':
        return <ModulesSubjectsManager />;
      case 'admin_levels':
        return <LevelsManager />;
      case 'admin_blocks':
        return <StudyBlocksManager />;
      case 'admin_questions':
        return <QuestionsManager />;
      case 'admin_simulados':
        return <SimuladosManager />;
      case 'admin_import_export':
        return <ImportExportManager />;
      case 'admin_settings':
        return <AcademySettingsManager />;
      default:
        return (
          <StudentDashboard
            onNavigate={setActiveView}
            onOpenModule={handleOpenModule}
            onOpenBlock={handleOpenBlock}
          />
        );
    }
  };

  return (
    <LayoutShell activeView={activeView} onNavigate={setActiveView}>
      {renderView()}
    </LayoutShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AcademyProvider>
        <AppContent />
      </AcademyProvider>
    </ErrorBoundary>
  );
}
