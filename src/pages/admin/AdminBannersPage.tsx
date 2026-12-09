import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  MousePointerClick,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import {
  createBanner,
  deleteBanner,
  getAllBanners,
  getBannerImageSrc,
  toggleBannerVisibility,
  updateBanner,
} from '@/services/bannerService';
import type { Banner } from '@/types/banner';
import { Modal } from '@/components/common/Modal';
import { Spinner } from '@/components/common/Spinner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { compressImageToDataUrl } from '@/utils/image';

export function AdminBannersPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [url, setUrl] = useState('');
  const [orden, setOrden] = useState(1);
  const [visible, setVisible] = useState(true);
  const [imageData, setImageData] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Banner | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadBanners = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getAllBanners();
      setBanners(list);
    } catch {
      showToast('Error al cargar los banners.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadBanners();
  }, [loadBanners]);

  const stats = useMemo(
    () => ({
      total: banners.length,
      active: banners.filter((b) => b.visible).length,
      clicks: banners.reduce((acc, b) => acc + (b.clicks || 0), 0),
    }),
    [banners],
  );

  const openCreate = () => {
    setEditingBanner(null);
    setNombre('');
    setDescripcion('');
    setUrl('');
    setOrden(banners.length + 1);
    setVisible(true);
    setImageData(null);
    setModalOpen(true);
  };

  const openEdit = (banner: Banner) => {
    setEditingBanner(banner);
    setNombre(banner.nombre);
    setDescripcion(banner.descripcion || '');
    setUrl(banner.url || '');
    setOrden(banner.orden || 1);
    setVisible(banner.visible);
    setImageData(null);
    setModalOpen(true);
  };

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, {
        maxWidth: 1280,
        maxHeight: 480,
        quality: 0.78,
        mimeType: 'image/jpeg',
      });
      setImageData(compressed);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo procesar la imagen.', 'error');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!nombre.trim()) {
      showToast('El título del banner es obligatorio.', 'error');
      return;
    }
    if (!editingBanner && !imageData) {
      showToast('Debes subir una imagen para crear el banner.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingBanner) {
        await updateBanner(
          editingBanner.id,
          { nombre, descripcion, url, orden, visible, imageData },
          user.uid,
        );
        showToast('Banner actualizado correctamente.', 'success');
      } else if (imageData) {
        await createBanner(
          { nombre, descripcion, url, orden, visible, imageData },
          user.uid,
        );
        showToast('Banner creado correctamente.', 'success');
      }
      setModalOpen(false);
      await loadBanners();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Error guardando banner.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (banner: Banner) => {
    const next = !banner.visible;
    try {
      await toggleBannerVisibility(banner.id, next);
      setBanners((prev) => prev.map((b) => (b.id === banner.id ? { ...b, visible: next } : b)));
      showToast(next ? 'Banner activado.' : 'Banner desactivado.', 'info');
    } catch {
      showToast('Error al cambiar estado del banner.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBanner(deleteTarget.id);
      showToast(`Banner "${deleteTarget.nombre}" eliminado.`, 'success');
      setDeleteTarget(null);
      await loadBanners();
    } catch {
      showToast('Error al eliminar el banner.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const previewSrc = imageData || getBannerImageSrc(editingBanner);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-black text-white">{t('admin.banners.title')}</h1>
          <p className="mt-1 text-sm text-slate-400">{t('admin.banners.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-gradient-to-r from-orange-500 to-red-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg transition hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          {t('admin.banners.createBtn')}
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-card rounded-2xl border-t-4 border-t-blue-500 p-5 text-center">
          <ImageIcon className="mx-auto mb-2 h-7 w-7 text-blue-400" />
          <p className="text-xs font-semibold text-slate-400 uppercase">Total Banners</p>
          <p className="mt-1 text-2xl font-black text-white">{stats.total}</p>
        </div>
        <div className="glass-card rounded-2xl border-t-4 border-t-emerald-500 p-5 text-center">
          <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-emerald-400" />
          <p className="text-xs font-semibold text-slate-400 uppercase">Banners Activos</p>
          <p className="mt-1 text-2xl font-black text-white">{stats.active}</p>
        </div>
        <div className="glass-card rounded-2xl border-t-4 border-t-purple-500 p-5 text-center">
          <MousePointerClick className="mx-auto mb-2 h-7 w-7 text-purple-400" />
          <p className="text-xs font-semibold text-slate-400 uppercase">Clics Totales</p>
          <p className="mt-1 text-2xl font-black text-white">{stats.clicks}</p>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden rounded-2xl">
        {loading ? (
          <Spinner label="Cargando banners..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-slate-900/50 text-xs tracking-wider text-slate-400 uppercase">
                  <th className="px-5 py-3.5 font-semibold">Imagen</th>
                  <th className="px-5 py-3.5 font-semibold">Título</th>
                  <th className="px-5 py-3.5 font-semibold">Estado</th>
                  <th className="px-5 py-3.5 font-semibold">Orden</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {banners.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                      No hay banners creados todavía.
                    </td>
                  </tr>
                ) : (
                  banners.map((banner) => {
                    const src = getBannerImageSrc(banner);
                    return (
                      <tr key={banner.id} className="transition hover:bg-white/[0.02]">
                        <td className="px-5 py-3.5">
                          {src ? (
                            <img
                              src={src}
                              alt={banner.nombre}
                              className="h-14 w-32 rounded-lg border border-white/10 object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-32 items-center justify-center rounded-lg border border-white/10 bg-slate-900 text-xs text-slate-500">
                              Sin imagen
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-white">{banner.nombre}</p>
                          {banner.descripcion && (
                            <p className="text-xs text-slate-400">{banner.descripcion}</p>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              banner.visible
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : 'bg-slate-700/40 text-slate-400 border border-slate-600/30'
                            }`}
                          >
                            {banner.visible ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-slate-300">{banner.orden}</td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleVisibility(banner)}
                              title={banner.visible ? 'Desactivar' : 'Activar'}
                              className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
                            >
                              {banner.visible ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(banner)}
                              title="Editar"
                              className="rounded-lg border border-blue-500/30 bg-blue-500/15 p-2 text-blue-300 transition hover:bg-blue-500/25"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(banner)}
                              title="Eliminar"
                              className="rounded-lg border border-red-500/30 bg-red-500/15 p-2 text-red-300 transition hover:bg-red-500/25"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Banner Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBanner ? 'Editar Banner' : 'Nuevo Banner'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Título *</label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Gran Torneo de Verano"
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Subtítulo (opcional)
              </label>
              <input
                type="text"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Descripción breve"
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Enlace destino (opcional)
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Orden</label>
                <input
                  type="number"
                  min={1}
                  value={orden}
                  onChange={(e) => setOrden(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Estado</label>
                <select
                  value={visible ? 'activo' : 'inactivo'}
                  onChange={(e) => setVisible(e.target.value === 'activo')}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white"
                >
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>
            </div>
          </div>

          {/* Image Dropzone */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-300">
              Imagen del Banner (se comprime automáticamente)
            </label>
            <label className="group relative flex h-44 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-white/15 bg-slate-900/70 transition hover:border-orange-500/60">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
              {previewSrc ? (
                <>
                  <img src={previewSrc} alt="Vista previa" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition group-hover:opacity-100">
                    <span className="inline-flex items-center gap-2 rounded-xl bg-black/70 px-4 py-2 text-xs font-semibold text-white">
                      <Upload className="h-4 w-4" />
                      Cambiar Imagen
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-center text-slate-400">
                  <Upload className="mx-auto mb-2 h-8 w-8" />
                  <p className="text-sm font-semibold">Haz clic para subir imagen</p>
                  <p className="mt-1 text-xs text-slate-500">JPG, PNG o WebP (1280×480px ideal)</p>
                </div>
              )}
            </label>
          </div>

          <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-white/10 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-orange-500 to-red-500 px-5 py-2 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-60"
            >
              {saving ? 'Guardando...' : 'Guardar Banner'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Eliminar Banner"
        description={`¿Seguro que deseas eliminar el banner "${deleteTarget?.nombre}"?`}
        confirmLabel="Eliminar"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
