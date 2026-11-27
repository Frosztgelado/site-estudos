import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import {
  exportQuestionsToCSV,
  FullBackupPayload,
  importQuestionsBatch,
  restoreFullBackup,
  validateQuestionsImport,
} from '../../lib/firestoreService';

export const ImportExportManager: React.FC = () => {
  const { settings, levels, modules, subjects, studyBlocks, questions, simulados } =
    useAcademy();

  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('json');
  const [importText, setImportText] = useState('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [importStatus, setImportStatus] = useState('');
  const [backupStatus, setBackupStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportQuestionsJSON = () => {
    downloadFile(
      JSON.stringify(questions, null, 2),
      `questoes_bombeiro_${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
  };

  const handleExportQuestionsCSV = () => {
    downloadFile(
      exportQuestionsToCSV(questions),
      `questoes_bombeiro_${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const handleExportFullBackup = () => {
    const backup: FullBackupPayload = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      settings: {
        institutionName: settings.institutionName,
        subtitle: settings.subtitle,
        logoUrl: settings.logoUrl,
        primaryColor: settings.primaryColor,
        secondaryColor: settings.secondaryColor,
        institutionalInfo: settings.institutionalInfo,
        normDisclaimer: settings.normDisclaimer,
      },
      levels: levels.map(({ createdAt: _c, updatedAt: _u, ...rest }) => rest),
      modules: modules.map(({ createdAt: _c, updatedAt: _u, updatedBy: _b, ...rest }) => rest),
      subjects: subjects.map(({ createdAt: _c, updatedAt: _u, updatedBy: _b, ...rest }) => rest),
      studyBlocks: studyBlocks.map(
        ({ createdAt: _c, updatedAt: _u, updatedBy: _b, ...rest }) => rest
      ),
      questions: questions.map(
        ({ createdAt: _c, updatedAt: _u, updatedBy: _b, ...rest }) => rest
      ),
      simulados: simulados.map(
        ({ createdAt: _c, updatedAt: _u, updatedBy: _b, ...rest }) => rest
      ),
    };

    downloadFile(
      JSON.stringify(backup, null, 2),
      `backup_academia_bombeiro_${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'questions' | 'backup') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const content = String(ev.target?.result || '');
      if (target === 'questions') {
        setImportText(content);
      } else {
        await handleRestoreBackupText(content);
      }
    };
    reader.readAsText(file);
  };

  const handleValidateAndImportQuestions = async () => {
    setValidationErrors([]);
    setImportStatus('');
    const { valid, errors } = validateQuestionsImport(importText, importFormat);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }
    if (valid.length === 0) {
      setValidationErrors(['Nenhuma questão válida encontrada no arquivo informado.']);
      return;
    }
    setBusy(true);
    try {
      const count = await importQuestionsBatch(valid);
      setImportStatus(`${count} questões importadas com sucesso sem apagar registros existentes.`);
      setImportText('');
    } catch (err) {
      setValidationErrors([err instanceof Error ? err.message : 'Falha na importação.']);
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreBackupText = async (raw: string) => {
    setBackupStatus('');
    setValidationErrors([]);
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      setValidationErrors(['Arquivo de backup inválido: não é um JSON válido.']);
      return;
    }

    const b = parsed as Partial<FullBackupPayload>;
    if (!b || !Array.isArray(b.modules) || !Array.isArray(b.levels)) {
      setValidationErrors([
        'Estrutura de backup inválida: o JSON deve conter arrays "levels" e "modules".',
      ]);
      return;
    }

    setBusy(true);
    try {
      await restoreFullBackup(b as FullBackupPayload);
      setBackupStatus(
        `Backup restaurado com sucesso (${b.modules.length} módulos, ${b.studyBlocks?.length || 0} blocos, ${b.questions?.length || 0} questões).`
      );
    } catch (err) {
      setValidationErrors([err instanceof Error ? err.message : 'Erro ao restaurar backup.']);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Importação, Exportação e Backup</h1>
        <p className="text-sm text-slate-400 mt-1">
          Exporte questões em JSON ou CSV, importe em lote com validação prévia e faça cópias de segurança da plataforma.
        </p>
      </div>

      {validationErrors.length > 0 && (
        <div className="bg-red-950/30 border border-red-500/40 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-red-300">
            <AlertCircle className="w-4 h-4" />
            <span>Erros de Validação (nenhum dado existente foi alterado)</span>
          </div>
          <ul className="list-disc pl-5 text-xs text-red-200 space-y-1">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Export & Full Backup Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white">Exportar Dados e Backup</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Gere cópias portáteis do banco de questões ou da estrutura completa (módulos, assuntos, níveis, blocos, simulados e configurações).
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              onClick={handleExportQuestionsJSON}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1C2029] hover:bg-[#252B37] text-xs font-medium text-white"
            >
              <FileJson className="w-4 h-4 text-orange-400" />
              Exportar Questões (JSON)
            </button>
            <button
              onClick={handleExportQuestionsCSV}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1C2029] hover:bg-[#252B37] text-xs font-medium text-white"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              Exportar Questões (CSV)
            </button>
            <button
              onClick={handleExportFullBackup}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white"
            >
              <Download className="w-4 h-4" />
              Backup Completo (.json)
            </button>
          </div>
        </div>

        {/* Restore Full Backup */}
        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white">Restaurar Backup Completo</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Selecione um arquivo `.json` exportado pela plataforma. O esquema é validado antes de gravar no Firestore.
          </p>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1C2029] hover:bg-[#252B37] border border-[#2D3442] text-xs font-medium text-white cursor-pointer">
            <Upload className="w-4 h-4 text-orange-400" />
            <span>{busy ? 'Processando...' : 'Selecionar Arquivo de Backup (.json)'}</span>
            <input
              type="file"
              accept=".json"
              disabled={busy}
              onChange={(e) => handleFileUpload(e, 'backup')}
              className="hidden"
            />
          </label>
          {backupStatus && (
            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>{backupStatus}</span>
            </div>
          )}
        </div>
      </div>

      {/* Import Questions Batch */}
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white">Importar Questões em Lote</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Carregue um arquivo JSON/CSV ou cole o conteúdo abaixo. Campos obrigatórios serão validados antes da gravação.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={importFormat}
              onChange={(e) => setImportFormat(e.target.value as 'json' | 'csv')}
              className="px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
            >
              <option value="json">Formato JSON</option>
              <option value="csv">Formato CSV</option>
            </select>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1C2029] hover:bg-[#252B37] text-xs font-medium text-white cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Carregar Arquivo
              <input
                type="file"
                accept=".json,.csv"
                onChange={(e) => handleFileUpload(e, 'questions')}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <textarea
          rows={8}
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder={
            importFormat === 'json'
              ? '[{"prompt": "Qual a classe de incêndio...", "type": "multiple_choice", "difficulty": "easy", "correctAnswer": "a", "options": [{"id": "a", "text": "Classe A", "wrongJustification": ""}]}]'
              : 'prompt,type,difficulty,correctAnswer,explanation\n"Qual o agente...",multiple_choice,easy,a,"Explicação..."'
          }
          className="w-full px-4 py-3 rounded-lg bg-[#0E1117] border border-[#2A3140] font-mono text-xs text-slate-100"
        />

        <div className="flex items-center justify-between gap-4">
          {importStatus ? (
            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>{importStatus}</span>
            </div>
          ) : (
            <div />
          )}

          <button
            disabled={busy || !importText.trim()}
            onClick={handleValidateAndImportQuestions}
            className="px-5 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-xs font-semibold text-white"
          >
            {busy ? 'Validando e Importando...' : 'Validar e Importar Questões'}
          </button>
        </div>
      </div>
    </div>
  );
};
