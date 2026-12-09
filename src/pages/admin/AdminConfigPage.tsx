import { useEffect, useState, type FormEvent } from 'react';
import { Bell, Database, Download, Save, Settings } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import {
  exportPlatformBackupJson,
  getSiteConfig,
  saveSiteConfig,
} from '@/services/configService';
import { DEFAULT_SITE_CONFIG, type SiteConfig } from '@/types/config';
import { Spinner } from '@/components/common/Spinner';

export function AdminConfigPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    getSiteConfig()
      .then(setConfig)
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await saveSiteConfig(config, user.uid);
      showToast('Configuración guardada correctamente.', 'success');
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'No se pudo guardar la configuración (verifica las reglas de Firestore para la colección config).',
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleExportBackup = async () => {
    setExporting(true);
    try {
      const json = await exportPlatformBackupJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dtowin_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Respaldo JSON generado y descargado.', 'success');
    } catch {
      showToast('Error al exportar el respaldo de datos.', 'error');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <Spinner label="Cargando configuración..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-white">{t('admin.config.title')}</h1>
        <p className="mt-1 text-sm text-slate-400">{t('admin.config.subtitle')}</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* General Settings */}
        <div className="glass-card rounded-2xl p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
            <Settings className="h-5 w-5 text-blue-400" />
            Identidad de la Plataforma
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Nombre del Sitio
              </label>
              <input
                type="text"
                value={config.siteName}
                onChange={(e) => setConfig((c) => ({ ...c, siteName: e.target.value }))}
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Correo de Administración
              </label>
              <input
                type="email"
                value={config.adminEmail}
                onChange={(e) => setConfig((c) => ({ ...c, adminEmail: e.target.value }))}
                placeholder="admin@dtowin.com"
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Color Principal
              </label>
              <input
                type="color"
                value={config.primaryColor}
                onChange={(e) => setConfig((c) => ({ ...c, primaryColor: e.target.value }))}
                className="h-10 w-24 cursor-pointer rounded-xl border border-white/10 bg-slate-900 p-1"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Descripción
              </label>
              <textarea
                rows={2}
                value={config.siteDescription}
                onChange={(e) => setConfig((c) => ({ ...c, siteDescription: e.target.value }))}
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="glass-card rounded-2xl p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
            <Bell className="h-5 w-5 text-amber-400" />
            Notificaciones y Respaldos
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                { key: 'newUsers', label: 'Nuevos usuarios registrados' },
                { key: 'tournamentRegistrations', label: 'Nuevas inscripciones a torneos' },
                { key: 'tournamentResults', label: 'Actualización de resultados' },
                { key: 'weeklyReports', label: 'Reportes semanales' },
              ] as const
            ).map(({ key, label }) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-slate-900/60 p-3.5 text-sm text-slate-200"
              >
                <input
                  type="checkbox"
                  checked={config.notifications[key]}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      notifications: { ...c.notifications, [key]: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-blue-500"
                />
                {label}
              </label>
            ))}

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-slate-900/60 p-3.5 text-sm text-slate-200 sm:col-span-2">
              <input
                type="checkbox"
                checked={config.automaticBackup}
                onChange={(e) => setConfig((c) => ({ ...c, automaticBackup: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-emerald-500"
              />
              Habilitar preferencia de respaldo automático
            </label>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Guardando...' : 'Guardar Configuración'}
          </button>
        </div>
      </form>

      {/* Export Backup */}
      <div className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Database className="h-5 w-5 text-emerald-400" />
            Exportar Respaldo Completo
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Descarga un archivo JSON con torneos, badges, banners y perfiles de usuarios (sin datos
            sensibles).
          </p>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={handleExportBackup}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-5 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Exportando...' : 'Descargar JSON'}
        </button>
      </div>
    </div>
  );
}
