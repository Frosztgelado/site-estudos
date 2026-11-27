import React, { useState } from 'react';
import { BookOpen, ClipboardCheck, Flame, Layers, LogIn, ShieldCheck } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { DEFAULT_EMBLEM_URL, DEFAULT_HERO_URL } from '../types';

export const AuthGate: React.FC = () => {
  const { signInWithGoogle, settings } = useAcademy();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir a autenticação com o Google.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0C0E12] text-[#F1F3F6] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="border-b border-[#1E232D] px-6 sm:px-10 py-4 flex items-center justify-between gap-8">
        <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 font-display">
          {settings.institutionName}
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm text-slate-400">
          <a href="#estrutura" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Estrutura Modular
          </a>
          <a href="#recursos" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Recursos de Estudo
          </a>
          <a href="#seguranca" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Confiabilidade
          </a>
        </nav>
        <button
          onClick={handleLogin}
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
        >
          {loading ? 'Conectando...' : 'Entrar com Google'}
        </button>
      </header>

      {/* Main Split Hero */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 sm:px-10 py-12 lg:py-16 space-y-16">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div className="flex items-center gap-3.5">
              <img
                src={settings.logoUrl || DEFAULT_EMBLEM_URL}
                alt="Brasão da Academia"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-lg object-cover border border-[#262B36]"
              />
              <span className="text-xs font-medium text-orange-400">
                Ambiente de Estudos · Bombeiro Civil
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[1.12] text-balance">
              Plataforma pessoal de estudos e revisão em Bombeiro Civil
            </h1>

            <p className="text-base text-slate-300 leading-relaxed max-w-[60ch]">
              Estude por áreas de estudo, assuntos e níveis de aprofundamento personalizáveis. Resolva questões comentadas, monte seus simulados com cronômetro e acompanhe toda a sua evolução.
            </p>

            {errorMsg && (
              <div className="p-3.5 rounded-lg bg-red-950/40 border border-red-500/40 text-xs text-red-200">
                {errorMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={handleLogin}
                disabled={loading}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-lg bg-red-600 hover:bg-red-500 text-sm font-semibold text-white transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>{loading ? 'Autenticando...' : 'Acessar Plataforma com Google'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#262B36] bg-[#14171E] min-h-[300px] relative">
            <img
              src={DEFAULT_HERO_URL}
              alt="Treinamento de Bombeiro Civil"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0C0E12]/90 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-xs text-slate-200 leading-relaxed">
              Ambiente integrado com gestão dinâmica de conteúdos, banco de questões multi-formato e persistência em nuvem.
            </div>
          </div>
        </section>

        {/* Feature Pillars */}
        <section id="estrutura" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Layers,
              title: 'Níveis Dinâmicos',
              desc: 'Do fundamental à termodinâmica avançada, com níveis totalmente personalizáveis de aprofundamento.',
            },
            {
              icon: BookOpen,
              title: 'Tópicos Ricos',
              desc: 'Tabelas técnicas, fórmulas, diagramas, referências normativas e separação clara entre consulta e prática.',
            },
            {
              icon: ClipboardCheck,
              title: 'Simulados e Revisões',
              desc: '5 formatos de questão, histórico preservado por tentativa e área dedicada para revisão de erros.',
            },
            {
              icon: ShieldCheck,
              title: 'Painel Administrativo',
              desc: 'Edição completa de áreas de estudo, assuntos, materiais, questões e backups JSON/CSV sem tocar em código.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                id={item.title === 'Tópicos Ricos' ? 'recursos' : item.title === 'Painel Administrativo' ? 'seguranca' : undefined}
                className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-3"
              >
                <Icon className="w-5 h-5 text-orange-400" />
                <h2 className="text-base font-bold text-white">{item.title}</h2>
                <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-[#1E232D] px-6 sm:px-10 py-5 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-4">
        <span>{settings.institutionName}</span>
        <span>{settings.normDisclaimer}</span>
      </footer>
    </div>
  );
};
