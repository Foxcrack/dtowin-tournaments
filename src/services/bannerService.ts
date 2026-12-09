import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import type { Banner } from '@/types/banner';

const BANNERS_COLLECTION = 'banners';

function mapBannerDoc(snap: DocumentSnapshot): Banner {
  const data = snap.data() || {};
  return {
    id: snap.id,
    nombre: (data.nombre as string) || (data.titulo as string) || 'Banner sin título',
    descripcion: (data.descripcion as string) || (data.subtitulo as string) || '',
    url: (data.url as string) || '',
    orden: typeof data.orden === 'number' ? data.orden : 1,
    visible: data.visible !== false,
    imageUrl: (data.imageUrl as string | null) ?? null,
    imageData: (data.imageData as string | null) ?? null,
    clicks: typeof data.clicks === 'number' ? data.clicks : 0,
    createdBy: data.createdBy as string | undefined,
    createdAt: data.createdAt ?? null,
    updatedBy: data.updatedBy as string | undefined,
    updatedAt: data.updatedAt ?? null,
  };
}

export function getBannerImageSrc(banner?: Partial<Banner> | null): string | null {
  if (!banner) return null;
  return banner.imageData || banner.imageUrl || null;
}

export async function getAllBanners(): Promise<Banner[]> {
  const snap = await getDocs(collection(db, BANNERS_COLLECTION));
  return snap.docs.map(mapBannerDoc).sort((a, b) => a.orden - b.orden);
}

export async function getVisibleBanners(): Promise<Banner[]> {
  const all = await getAllBanners();
  return all.filter((b) => b.visible && Boolean(getBannerImageSrc(b)));
}

export async function getBannerById(bannerId: string): Promise<Banner | null> {
  if (!bannerId || bannerId === 'null') return null;
  const snap = await getDoc(doc(db, BANNERS_COLLECTION, bannerId));
  return snap.exists() ? mapBannerDoc(snap) : null;
}

export async function getBannerImageMap(): Promise<Record<string, string>> {
  const banners = await getAllBanners();
  const map: Record<string, string> = {};
  for (const b of banners) {
    const src = getBannerImageSrc(b);
    if (src) map[b.id] = src;
  }
  return map;
}

export async function createBanner(
  input: {
    nombre: string;
    descripcion: string;
    url: string;
    orden: number;
    visible: boolean;
    imageData: string;
  },
  userId: string,
): Promise<string> {
  const ref = await addDoc(collection(db, BANNERS_COLLECTION), {
    nombre: input.nombre.trim(),
    descripcion: input.descripcion.trim(),
    url: input.url.trim(),
    orden: Number(input.orden) || 1,
    visible: input.visible,
    imageData: input.imageData,
    clicks: 0,
    createdBy: userId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateBanner(
  bannerId: string,
  input: {
    nombre: string;
    descripcion: string;
    url: string;
    orden: number;
    visible: boolean;
    imageData?: string | null;
  },
  userId: string,
): Promise<void> {
  const updates: Record<string, unknown> = {
    nombre: input.nombre.trim(),
    descripcion: input.descripcion.trim(),
    url: input.url.trim(),
    orden: Number(input.orden) || 1,
    visible: input.visible,
    updatedBy: userId,
    updatedAt: serverTimestamp(),
  };

  if (input.imageData) {
    updates.imageData = input.imageData;
    updates.imageUrl = null;
  }

  await updateDoc(doc(db, BANNERS_COLLECTION, bannerId), updates);
}

export async function toggleBannerVisibility(bannerId: string, visible: boolean): Promise<void> {
  await updateDoc(doc(db, BANNERS_COLLECTION, bannerId), {
    visible,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteBanner(bannerId: string): Promise<void> {
  await deleteDoc(doc(db, BANNERS_COLLECTION, bannerId));
}
