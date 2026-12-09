import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Edit3, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import {
  createBadge,
  deleteBadge,
  getAllBadges,
  getBadgeImageSrc,
  updateBadge,
} from '@/services/badgeService';
import { BADGE_ICON_OPTIONS } from '@/config/constants';
import type { Badge } from '@/types/badge';
import { BadgeIcon } from '@/components/common/BadgeIcon';
import { Spinner } from '@/components/common/Spinner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { compressImageToDataUrl } from '@/utils/image';

export function AdminBadgesPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingBadge, setEditingBadge] = useState<Badge | null>(null);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [color, setColor] = useState('#ff6b1a');
  const [icono, setIcono] = useState('trophy');
  const [imageData, setImageData] = useState<string | null>(null);
  const [clearImage, setClearImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Badge | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadBadges = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getAllBadges();
      setBadges(list);
    } catch {
      showToast('Error al cargar los badges.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadBadges();
  }, [loadBadges]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return badges;
    return badges.filter(
      (b) =>
        b.nombre.toLowerCase().includes(q) || b.descripcion.toLowerCase().includes(q),
    );
  }, [badges, search]);

  const openCreate = () => {
    setEditingBadge(null);
    setNombre('');
    setDescripcion('');
    setColor('#ff6b1a');
    setIcono('trophy');
    setImageData(null);
    setClearImage(false);
    setFormOpen(true);
  };

  const openEdit = (badge: Badge) => {
    setEditingBadge(badge);
    setNombre(badge.nombre);
    setDescripcion(badge.descripcion || '');
    setColor(badge.color || '#ff6b1a');
    setIcono(badge.icono || 'trophy');
    setImageData(null);
    setClearImage(false);
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, {
        maxWidth: 256,
        maxHeight: 256,
        quality: 0.9,
        mimeType: 'image/png',
        fillBackground: null,
      });
      setImageData(compressed);
      setClearImage(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error procesando la imagen.', 'error');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !nombre.trim()) return;

    setSaving(true);
    try {
      if (editingBadge) {
        await updateBadge(
          editingBadge.id,
          { nombre, descripcion, color, icono, imageData, clearImage },
          user.uid,
        );
        showToast('Badge actualizado correctamente.', 'success');
      } else {
        await createBadge({ nombre, descripcion, color, icono, imageData }, user.uid);
        showToast('Badge creado correctamente.', 'success');
      }
      setFormOpen(false);
      await loadBadges();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Error guardando badge.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBadge(deleteTarget.id);
      showToast(`Badge "${deleteTarget.nombre}" eliminado.`, 'success');
      setDeleteTarget(null);
      await loadBadges();
    } catch {
      showToast('Error al eliminar el badge.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const previewImg = clearImage ? null : imageData || getBadgeImageSrc(editingBadge);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-black text-white">{t('admin.badges.title')}</h1>
          <p className="mt-1 text-sm text-slate-400">{t('admin.badges.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('admin.badges.searchPlaceholder')}
              className="rounded-xl border border-white/10 bg-[#111827] py-2 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" />
            {t('admin.badges.createBtn')}
          </button>
        </div>
      </div>

      {/* Form */}
      {formOpen && (
        <div className="glass-card rounded-2xl p-6">
          <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-lg font-bold text-white">
              {editingBadge ? `Editar Badge: ${editingBadge.nombre}` : 'Nuevo Badge'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Nombre *</label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Campeón de Primavera"
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Color</label>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-10 w-full cursor-pointer rounded-xl border border-white/10 bg-slate-900 p-1"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Ícono</label>
                <select
                  value={icono}
                  onChange={(e) => setIcono(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white"
                >
                  {BADGE_ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Descripción
              </label>
              <textarea
                rows={2}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Descripción del logro..."
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            {/* Image Upload & Live Preview */}
            <div className="md:col-span-2 flex flex-wrap items-center gap-5 rounded-xl border border-white/10 bg-slate-900/60 p-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-slate-950">
                {previewImg ? (
                  <img src={previewImg} alt="Vista previa" className="h-full w-full object-contain p-1" />
                ) : (
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: color }}
                  >
                    <BadgeIcon name={icono} className="h-7 w-7" />
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2">
                <p className="text-sm font-semibold text-white">Imagen personalizada (opcional)</p>
                <p className="text-xs text-slate-400">
                  PNG transparente recomendado (se redimensiona automáticamente a 256×256px).
                </p>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500">
                    <Upload className="h-3.5 w-3.5" />
                    Subir imagen
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  {previewImg && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageData(null);
                        setClearImage(true);
                      }}
                      className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                    >
                      Usar ícono
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="md:col-span-2 flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl border border-white/10 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60"
              >
                {saving ? 'Guardando...' : editingBadge ? 'Guardar Cambios' : 'Crear Badge'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Badges Grid */}
      {loading ? (
        <Spinner label="Cargando badges..." />
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-sm text-slate-400">
          No hay badges disponibles.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((badge) => {
            const imgSrc = getBadgeImageSrc(badge);
            return (
              <div
                key={badge.id}
                className="glass-card flex items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={badge.nombre}
                      className="h-12 w-12 shrink-0 rounded-xl bg-slate-950/60 object-contain p-1"
                    />
                  ) : (
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow"
                      style={{ backgroundColor: badge.color }}
                    >
                      <BadgeIcon name={badge.icono} className="h-6 w-6" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-white">{badge.nombre}</h3>
                    <p className="line-clamp-2 text-xs text-slate-400">
                      {badge.descripcion || 'Sin descripción'}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(badge)}
                    className="rounded-lg bg-blue-500/15 p-1.5 text-blue-300 transition hover:bg-blue-500/25"
                    title="Editar"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(badge)}
                    className="rounded-lg bg-red-500/15 p-1.5 text-red-300 transition hover:bg-red-500/25"
                    title="Eliminar"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Eliminar Badge"
        description={`¿Seguro que deseas eliminar el badge "${deleteTarget?.nombre}"? También se eliminarán sus referencias en torneos.`}
        confirmLabel="Eliminar"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
