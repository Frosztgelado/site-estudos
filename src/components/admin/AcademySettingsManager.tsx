import React, { useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import {
  addAdminRecord,
  fetchAllAdmins,
  removeAdminRecord,
  saveAcademySettings,
} from '../../lib/firestoreService';
import { AdminRecord, DEFAULT_EMBLEM_URL } from '../../types';

export const AcademySettingsManager: React.FC = () => {
  const { settings, isBootstrappedAdmin, user } = useAcademy();
  const [institutionName, setInstitutionName] = useState(settings.institutionName);
  const [subtitle, setSubtitle] = useState(settings.subtitle);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [primaryColor, setPrimaryColor] = useState(settings.primaryColor);
  const [secondaryColor, setSecondaryColor] = useState(settings.secondaryColor);
  const [institutionalInfo, setInstitutionalInfo] = useState(settings.institutionalInfo);
  const [normDisclaimer, setNormDisclaimer] = useState(settings.normDisclaimer);
  const [savedMsg, setSavedMsg] = useState('');
  const [saving, setSaving] = useState(false);

  // Admin list
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');

  useEffect(() => {
    setInstitutionName(settings.institutionName);
    setSubtitle(settings.subtitle);
    setLogoUrl(settings.logoUrl);
    setPrimaryColor(settings.primaryColor);
    setSecondaryColor(settings.secondaryColor);
    setInstitutionalInfo(settings.institutionalInfo);
    setNormDisclaimer(settings.normDisclaimer);
  }, [settings]);

  useEffect(() => {
    if (isBootstrappedAdmin) {
      fetchAllAdmins().then(setAdmins).catch(() => {});
    }
  }, [isBootstrappedAdmin]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await saveAcademySettings({
        institutionName,
        subtitle,
        logoUrl: logoUrl || DEFAULT_EMBLEM_URL,
        primaryColor,
        secondaryColor,
        institutionalInfo,
        normDisclaimer,
      });
      setSavedMsg('Identidade visual e informações institucionais atualizadas com sucesso.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUid.trim() || !newEmail.trim()) return;
    await addAdminRecord({
      uid: newUid.trim(),
      email: newEmail.trim(),
      displayName: newName.trim() || newEmail.trim(),
    });
    setNewUid('');
    setNewEmail('');
    setNewName('');
    const list = await fetchAllAdmins();
    setAdmins(list);
  };

  const handleRemoveAdmin = async (adm: AdminRecord) => {
    await removeAdminRecord(adm.uid, adm.email);
    setAdmins(admins.filter((a) => a.uid !== adm.uid));
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold text-white">
          Personalização da Plataforma e Administradores
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Altere o nome da instituição, logotipo, cores institucionais, avisos normativos e permissões de acesso.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              Nome da Instituição / Plataforma
            </label>
            <input
              required
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              Subtítulo Institucional
            </label>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              URL do Logotipo (ou Brasão Padrão)
            </label>
            <input
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">Cor Primária (Hex)</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-10 h-10 rounded bg-transparent border-0 cursor-pointer"
              />
              <input
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] font-mono text-sm text-white"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              Cor Secundária (Hex)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="w-10 h-10 rounded bg-transparent border-0 cursor-pointer"
              />
              <input
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] font-mono text-sm text-white"
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-400">
            Informações Institucionais
          </label>
          <textarea
            rows={3}
            value={institutionalInfo}
            onChange={(e) => setInstitutionalInfo(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-400">
            Aviso de Confiabilidade e Normas Técnicas
          </label>
          <textarea
            rows={2}
            value={normDisclaimer}
            onChange={(e) => setNormDisclaimer(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#0E1117] border border-[#2A3140] text-sm text-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#222732]">
          {savedMsg ? (
            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>{savedMsg}</span>
            </div>
          ) : (
            <div />
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors"
          >
            {saving ? 'Salvando...' : 'Salvar Personalização'}
          </button>
        </div>
      </form>

      {/* Admin Access Control */}
      <div className="bg-[#14171E] border border-[#262B36] rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-orange-400" />
          <div>
            <h2 className="text-base font-bold text-white">Controle de Administradores</h2>
            <p className="text-xs text-slate-400">
              Seu UID atual: <span className="font-mono text-slate-200">{user?.uid}</span>
            </p>
          </div>
        </div>

        {isBootstrappedAdmin && (
          <form onSubmit={handleAddAdmin} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              required
              value={newUid}
              onChange={(e) => setNewUid(e.target.value)}
              placeholder="UID do usuário Firebase"
              className="px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white font-mono"
            />
            <input
              required
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="E-mail verificado"
              className="px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
            />
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome de exibição"
              className="px-3 py-2 rounded-lg bg-[#0E1117] border border-[#2A3140] text-xs text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Autorizar Admin
            </button>
          </form>
        )}

        {admins.length > 0 && (
          <div className="divide-y divide-[#202530] border border-[#222732] rounded-lg">
            {admins.map((adm) => (
              <div key={adm.uid} className="px-4 py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="text-white font-medium">{adm.displayName}</div>
                  <div className="text-slate-400 font-mono">
                    {adm.email} · {adm.uid}
                  </div>
                </div>
                {adm.uid !== user?.uid && (
                  <button
                    onClick={() => handleRemoveAdmin(adm)}
                    className="p-1.5 text-red-400 hover:bg-red-950/40 rounded"
                    title="Revogar acesso admin"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
