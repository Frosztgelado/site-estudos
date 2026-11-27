import React, { useMemo, useState } from 'react';
import { Copy, Edit3, Plus, Trash2 } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { deleteQuestion, saveQuestion } from '../../lib/firestoreService';
import {
  ContentStatus,
  MatchingPair,
  Question,
  QuestionDifficulty,
  QuestionOption,
  QuestionType,
} from '../../types';

export const QuestionsManager: React.FC = () => {
  const { modules, subjects, levels, studyBlocks, questions } = useAcademy();

  const [filterSubject, setFilterSubject] = useState('all');
  const [filterDifficulty, setFilterDifficulty] = useState<'all' | QuestionDifficulty>('all');
  const [filterType, setFilterType] = useState<'all' | QuestionType>('all');

  const [editing, setEditing] = useState<Partial<Question> | null>(null);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [prompt, setPrompt] = useState('');
  const [qType, setQType] = useState<QuestionType>('multiple_choice');
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>('medium');
  const [options, setOptions] = useState<QuestionOption[]>([]);
  const [matchingPairs, setMatchingPairs] = useState<MatchingPair[]>([]);
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [explanation, setExplanation] = useState('');
  const [reference, setReference] = useState('');
  const [moduleIds, setModuleIds] = useState<string[]>([]);
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [levelIds, setLevelIds] = useState<string[]>([]);
  const [studyBlockIds, setStudyBlockIds] = useState<string[]>([]);

  const validModuleIds = useMemo(() => new Set(modules.map((m) => m.id)), [modules]);
  const validSubjects = useMemo(
    () => subjects.filter((s) => validModuleIds.has(s.moduleId)),
    [subjects, validModuleIds]
  );
  const validSubjectIds = useMemo(
    () => new Set(validSubjects.map((s) => s.id)),
    [validSubjects]
  );
  const validLevelIds = useMemo(() => new Set(levels.map((l) => l.id)), [levels]);
  const validStudyBlocks = useMemo(
    () =>
      studyBlocks.filter(
        (b) => validModuleIds.has(b.moduleId) && validSubjectIds.has(b.subjectId)
      ),
    [studyBlocks, validModuleIds, validSubjectIds]
  );
  const validBlockIds = useMemo(
    () => new Set(validStudyBlocks.map((b) => b.id)),
    [validStudyBlocks]
  );

  const availableSubjects = useMemo(
    () =>
      moduleIds.length > 0
        ? validSubjects.filter((s) => moduleIds.includes(s.moduleId))
        : validSubjects,
    [validSubjects, moduleIds]
  );

  const availableStudyBlocks = useMemo(() => {
    if (subjectIds.length > 0) {
      return validStudyBlocks.filter((b) => subjectIds.includes(b.subjectId));
    }
    if (moduleIds.length > 0) {
      return validStudyBlocks.filter((b) => moduleIds.includes(b.moduleId));
    }
    return validStudyBlocks;
  }, [validStudyBlocks, moduleIds, subjectIds]);

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      if (filterSubject !== 'all' && !q.subjectIds.includes(filterSubject)) return false;
      if (filterDifficulty !== 'all' && q.difficulty !== filterDifficulty) return false;
      if (filterType !== 'all' && q.type !== filterType) return false;
      return true;
    });
  }, [questions, filterSubject, filterDifficulty, filterType]);

  const openNew = () => {
    setEditing({});
    setPrompt('');
    setQType('multiple_choice');
    setDifficulty('medium');
    setOptions([
      { id: 'a', text: '', wrongJustification: '' },
      { id: 'b', text: '', wrongJustification: '' },
      { id: 'c', text: '', wrongJustification: '' },
      { id: 'd', text: '', wrongJustification: '' },
    ]);
    setMatchingPairs([
      { id: 'p1', left: '', right: '' },
      { id: 'p2', left: '', right: '' },
    ]);
    setCorrectAnswer('a');
    setExplanation('');
    setReference('');
    setModuleIds(modules[0] ? [modules[0].id] : []);
    setSubjectIds([]);
    setLevelIds(levels[0] ? [levels[0].id] : []);
    setStudyBlockIds([]);
  };

  const openEdit = (q: Question, duplicate = false) => {
    setEditing(duplicate ? {} : q);
    setPrompt(duplicate ? `${q.prompt} (Cópia)` : q.prompt);
    setQType(q.type);
    setDifficulty(q.difficulty);
    setOptions(
      q.options?.length
        ? q.options
        : [
            { id: 'a', text: '', wrongJustification: '' },
            { id: 'b', text: '', wrongJustification: '' },
          ]
    );
    setMatchingPairs(
      q.matchingPairs?.length
        ? q.matchingPairs
        : [
            { id: 'p1', left: '', right: '' },
            { id: 'p2', left: '', right: '' },
          ]
    );
    setCorrectAnswer(q.correctAnswer);
    setExplanation(q.explanation);
    setReference(q.reference);
    setModuleIds((q.moduleIds || []).filter((id) => validModuleIds.has(id)));
    setSubjectIds((q.subjectIds || []).filter((id) => validSubjectIds.has(id)));
    setLevelIds((q.levelIds || []).filter((id) => validLevelIds.has(id)));
    setStudyBlockIds((q.studyBlockIds || []).filter((id) => validBlockIds.has(id)));
  };

  const toggleId = (
    id: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const toggleModuleId = (modId: string) => {
    const nextModules = moduleIds.includes(modId)
      ? moduleIds.filter((x) => x !== modId)
      : [...moduleIds, modId];
    setModuleIds(nextModules);
    if (nextModules.length > 0) {
      const nextSubjs = subjectIds.filter((sid) => {
        const subj = validSubjects.find((s) => s.id === sid);
        return subj ? nextModules.includes(subj.moduleId) : false;
      });
      setSubjectIds(nextSubjs);
      setStudyBlockIds((prev) =>
        prev.filter((bid) => {
          const blk = validStudyBlocks.find((b) => b.id === bid);
          return blk ? nextModules.includes(blk.moduleId) : false;
        })
      );
    }
  };

  const toggleSubjectId = (subjId: string) => {
    const nextSubjs = subjectIds.includes(subjId)
      ? subjectIds.filter((x) => x !== subjId)
      : [...subjectIds, subjId];
    setSubjectIds(nextSubjs);
    if (nextSubjs.length > 0) {
      setStudyBlockIds((prev) =>
        prev.filter((bid) => {
          const blk = validStudyBlocks.find((b) => b.id === bid);
          return blk ? nextSubjs.includes(blk.subjectId) : false;
        })
      );
    }
  };

  const handleSave = async (status: ContentStatus) => {
    if (!prompt.trim()) return;
    setSaving(true);
    try {
      let finalOptions = options;
      let finalCorrect = correctAnswer;
      let finalPairs = matchingPairs;

      if (qType === 'true_false') {
        finalOptions = [
          {
            id: 'true',
            text: 'Verdadeiro',
            wrongJustification:
              options.find((o) => o.id === 'true')?.wrongJustification || '',
          },
          {
            id: 'false',
            text: 'Falso',
            wrongJustification:
              options.find((o) => o.id === 'false')?.wrongJustification || '',
          },
        ];
        if (finalCorrect !== 'true' && finalCorrect !== 'false') {
          finalCorrect = 'true';
        }
      } else if (qType === 'matching') {
        finalOptions = [];
        const map: Record<string, string> = {};
        finalPairs.forEach((p) => {
          if (p.left.trim()) map[p.left.trim()] = p.right.trim();
        });
        finalCorrect = JSON.stringify(map);
      } else if (qType === 'short_answer' || qType === 'essay') {
        finalOptions = [];
        finalPairs = [];
      }

      await saveQuestion({
        id: editing?.id,
        prompt,
        type: qType,
        options: finalOptions,
        matchingPairs: finalPairs,
        correctAnswer: finalCorrect,
        explanation,
        difficulty,
        moduleIds: moduleIds.filter((id) => validModuleIds.has(id)),
        subjectIds: subjectIds.filter((id) => validSubjectIds.has(id)),
        levelIds: levelIds.filter((id) => validLevelIds.has(id)),
        studyBlockIds: studyBlockIds.filter((id) => validBlockIds.has(id)),
        reference,
        status,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">
            {editing.id ? 'Editar Questão' : 'Cadastrar Nova Questão'}
          </h1>
          <button
            onClick={() => setEditing(null)}
            className="px-3.5 py-2 rounded-lg bg-[#1C2029] text-xs font-medium text-slate-300"
          >
            Cancelar
          </button>
        </div>

        <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Tipo de Questão</label>
              <select
                value={qType}
                onChange={(e) => {
                  const next = e.target.value as QuestionType;
                  setQType(next);
                  if (next === 'true_false') setCorrectAnswer('true');
                }}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              >
                <option value="multiple_choice">1. Múltipla Escolha</option>
                <option value="true_false">2. Verdadeiro ou Falso</option>
                <option value="short_answer">3. Resposta Curta</option>
                <option value="essay">4. Discursiva</option>
                <option value="matching">5. Associação</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Dificuldade</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as QuestionDifficulty)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              >
                <option value="easy">Fácil</option>
                <option value="medium">Média</option>
                <option value="hard">Difícil</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">Enunciado</label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Escreva o enunciado completo da questão..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white leading-relaxed"
            />
          </div>

          {/* Multiple Choice Options */}
          {qType === 'multiple_choice' && (
            <div className="space-y-3 pt-2 border-t border-[#222732]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">
                  Alternativas e Justificativa de Erro
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setOptions([
                      ...options,
                      {
                        id: String.fromCharCode(97 + options.length),
                        text: '',
                        wrongJustification: '',
                      },
                    ])
                  }
                  className="text-xs text-orange-400 hover:text-orange-300 font-medium"
                >
                  + Adicionar Alternativa
                </button>
              </div>
              {options.map((opt, idx) => (
                <div
                  key={opt.id}
                  className="p-3.5 rounded-lg bg-[#0E1117] border border-[#242936] space-y-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                      <input
                        type="radio"
                        name="correctOpt"
                        checked={correctAnswer === opt.id}
                        onChange={() => setCorrectAnswer(opt.id)}
                        className="accent-emerald-500"
                      />
                      <span>
                        Alternativa {String.fromCharCode(65 + idx)} (Marcar como Correta)
                      </span>
                    </label>
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          setOptions(options.filter((o) => o.id !== opt.id))
                        }
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                  <input
                    value={opt.text}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx] = { ...next[idx], text: e.target.value };
                      setOptions(next);
                    }}
                    placeholder="Texto da alternativa..."
                    className="w-full px-3 py-2 rounded-lg bg-[#14171E] border border-[#2A3140] text-sm text-white"
                  />
                  {correctAnswer !== opt.id && (
                    <input
                      value={opt.wrongJustification}
                      onChange={(e) => {
                        const next = [...options];
                        next[idx] = {
                          ...next[idx],
                          wrongJustification: e.target.value,
                        };
                        setOptions(next);
                      }}
                      placeholder="Justificativa do porquê esta alternativa está incorreta (opcional)..."
                      className="w-full px-3 py-2 rounded-lg bg-[#14171E] border border-[#262B36] text-xs text-slate-300"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* True / False */}
          {qType === 'true_false' && (
            <div className="space-y-2 pt-2 border-t border-[#222732]">
              <label className="block text-xs font-semibold text-slate-200">
                Gabarito Verdadeiro ou Falso
              </label>
              <div className="flex gap-4">
                {[
                  { id: 'true', label: 'Verdadeiro' },
                  { id: 'false', label: 'Falso' },
                ].map((choice) => (
                  <label
                    key={choice.id}
                    className="inline-flex items-center gap-2 text-sm text-slate-200 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="tfCorrect"
                      checked={correctAnswer === choice.id}
                      onChange={() => setCorrectAnswer(choice.id)}
                      className="accent-emerald-500"
                    />
                    <span>{choice.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Short Answer */}
          {qType === 'short_answer' && (
            <div className="space-y-1.5 pt-2 border-t border-[#222732]">
              <label className="block text-xs font-medium text-slate-400">
                Respostas Aceitas / Referência (separe variações com barra vertical |, ex: N2|Nitrogênio). Se o aluno escrever com palavras diferentes, o sistema abrirá a auto-revisão para ele comparar.
              </label>
              <input
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              />
            </div>
          )}

          {/* Essay */}
          {qType === 'essay' && (
            <div className="space-y-1.5 pt-2 border-t border-[#222732]">
              <label className="block text-xs font-medium text-slate-400">
                Padrão de Resposta Esperado (Critério de Autoavaliação)
              </label>
              <textarea
                rows={3}
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              />
            </div>
          )}

          {/* Matching */}
          {qType === 'matching' && (
            <div className="space-y-3 pt-2 border-t border-[#222732]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">
                  Pares de Associação
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setMatchingPairs([
                      ...matchingPairs,
                      { id: `p${matchingPairs.length + 1}`, left: '', right: '' },
                    ])
                  }
                  className="text-xs text-orange-400 hover:text-orange-300 font-medium"
                >
                  + Adicionar Par
                </button>
              </div>
              {matchingPairs.map((pair, idx) => (
                <div key={pair.id} className="grid grid-cols-1 md:grid-cols-11 gap-2 items-center">
                  <input
                    value={pair.left}
                    onChange={(e) => {
                      const next = [...matchingPairs];
                      next[idx] = { ...next[idx], left: e.target.value };
                      setMatchingPairs(next);
                    }}
                    placeholder="Coluna Esquerda (Conceito)"
                    className="md:col-span-5 px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
                  />
                  <input
                    value={pair.right}
                    onChange={(e) => {
                      const next = [...matchingPairs];
                      next[idx] = { ...next[idx], right: e.target.value };
                      setMatchingPairs(next);
                    }}
                    placeholder="Coluna Direita (Correspondência)"
                    className="md:col-span-5 px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setMatchingPairs(matchingPairs.filter((_, i) => i !== idx))
                    }
                    className="p-2 text-red-400 hover:bg-red-950/40 rounded-lg justify-self-end"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Explanation & Reference */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#222732]">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">
                Explicação Detalhada da Resposta
              </label>
              <textarea
                rows={3}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">
                Referência Bibliográfica / Norma (Opcional)
              </label>
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Ex: ABNT NBR 12693 / PHTLS"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
              />
            </div>
          </div>

          {/* Multi-Association Selectors */}
          <div className="space-y-4 pt-2 border-t border-[#222732]">
            <div className="text-xs font-semibold text-slate-200">
              Associações Múltiplas (Módulos, Assuntos, Níveis e Blocos)
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="text-xs text-slate-400">Módulos Relacionados</span>
                <div className="flex flex-wrap gap-1.5">
                  {modules.map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => toggleModuleId(m.id)}
                      className={`px-2.5 py-1.5 rounded-md border text-xs transition-colors ${
                        moduleIds.includes(m.id)
                          ? 'bg-orange-600/20 border-orange-500 text-orange-200'
                          : 'bg-[#0E1117] border-[#262B36] text-slate-400'
                      }`}
                    >
                      {m.title}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs text-slate-400">Níveis Relacionados</span>
                <div className="flex flex-wrap gap-1.5">
                  {levels.map((l) => (
                    <button
                      type="button"
                      key={l.id}
                      onClick={() => toggleId(l.id, levelIds, setLevelIds)}
                      className={`px-2.5 py-1.5 rounded-md border text-xs transition-colors ${
                        levelIds.includes(l.id)
                          ? 'bg-orange-600/20 border-orange-500 text-orange-200'
                          : 'bg-[#0E1117] border-[#262B36] text-slate-400'
                      }`}
                    >
                      {l.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs text-slate-400">
                  Assuntos Relacionados (múltipla escolha)
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 rounded-lg bg-[#0E1117] border border-[#242936]">
                  {availableSubjects.length === 0 ? (
                    <span className="text-xs text-slate-500 px-1 py-1">
                      Nenhum assunto cadastrado para os módulos selecionados.
                    </span>
                  ) : (
                    availableSubjects.map((s) => (
                      <button
                        type="button"
                        key={s.id}
                        onClick={() => toggleSubjectId(s.id)}
                        className={`px-2.5 py-1 rounded-md border text-xs transition-colors ${
                          subjectIds.includes(s.id)
                            ? 'bg-orange-600/20 border-orange-500 text-orange-200'
                            : 'bg-[#14171E] border-[#262B36] text-slate-400'
                        }`}
                      >
                        {s.title}
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs text-slate-400">
                  Blocos de Estudo Relacionados (múltipla escolha)
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 rounded-lg bg-[#0E1117] border border-[#242936]">
                  {availableStudyBlocks.length === 0 ? (
                    <span className="text-xs text-slate-500 px-1 py-1">
                      Nenhum bloco de estudo disponível para esta seleção.
                    </span>
                  ) : (
                    availableStudyBlocks.map((b) => (
                      <button
                        type="button"
                        key={b.id}
                        onClick={() => toggleId(b.id, studyBlockIds, setStudyBlockIds)}
                        className={`px-2.5 py-1 rounded-md border text-xs transition-colors ${
                          studyBlockIds.includes(b.id)
                            ? 'bg-orange-600/20 border-orange-500 text-orange-200'
                            : 'bg-[#14171E] border-[#262B36] text-slate-400'
                        }`}
                      >
                        {b.title}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[#222732]">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('draft')}
              className="px-4 py-2 rounded-lg bg-[#1C2029] hover:bg-[#252B37] text-xs font-semibold text-slate-200"
            >
              Salvar Rascunho
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('published')}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white"
            >
              {saving ? 'Salvando...' : 'Publicar Questão'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Gerenciar Banco de Questões</h1>
          <p className="text-sm text-slate-400 mt-1">
            Cadastre, duplique, edite e associe questões a múltiplos assuntos e blocos de estudo.
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nova Questão
        </button>
      </div>

      {/* Filters */}
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
        >
          <option value="all">Todos os assuntos</option>
          {validSubjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
        <select
          value={filterDifficulty}
          onChange={(e) =>
            setFilterDifficulty(e.target.value as 'all' | QuestionDifficulty)
          }
          className="px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
        >
          <option value="all">Todas as dificuldades</option>
          <option value="easy">Fácil</option>
          <option value="medium">Média</option>
          <option value="hard">Difícil</option>
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as 'all' | QuestionType)}
          className="px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
        >
          <option value="all">Todos os tipos</option>
          <option value="multiple_choice">Múltipla Escolha</option>
          <option value="true_false">Verdadeiro ou Falso</option>
          <option value="short_answer">Resposta Curta</option>
          <option value="essay">Discursiva</option>
          <option value="matching">Associação</option>
        </select>
      </div>

      <div className="bg-[#14171E] border border-[#262B36] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Nenhuma questão encontrada.
          </div>
        ) : (
          <div className="divide-y divide-[#202530]">
            {filtered.map((q) => (
              <div
                key={q.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#181C24]"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                    <span
                      className={
                        q.status === 'published' ? 'text-emerald-400' : 'text-amber-400'
                      }
                    >
                      {q.status === 'published' ? 'Publicada' : 'Rascunho'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {
                        {
                          multiple_choice: 'Múltipla Escolha',
                          true_false: 'V/F',
                          short_answer: 'Resposta Curta',
                          essay: 'Discursiva',
                          matching: 'Associação',
                        }[q.type]
                      }
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {q.difficulty === 'easy'
                        ? 'Fácil'
                        : q.difficulty === 'medium'
                        ? 'Média'
                        : 'Difícil'}
                    </span>
                  </div>
                  <p className="text-sm text-white line-clamp-2">{q.prompt}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => openEdit(q, true)}
                    className="p-2 rounded-lg hover:bg-[#252B37] text-slate-300"
                    title="Duplicar questão"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openEdit(q, false)}
                    className="p-2 rounded-lg hover:bg-[#252B37] text-slate-300"
                    title="Editar"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteQuestion(q.id, q.prompt)}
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
