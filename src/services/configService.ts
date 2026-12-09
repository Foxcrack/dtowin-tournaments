import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { DEFAULT_SITE_CONFIG, type SiteConfig } from '@/types/config';

const CONFIG_DOC_REF = () => doc(db, 'config', 'site');

export async function getSiteConfig(): Promise<SiteConfig> {
  try {
    const snap = await getDoc(CONFIG_DOC_REF());
    if (!snap.exists()) return DEFAULT_SITE_CONFIG;
    const data = snap.data();
    return {
      ...DEFAULT_SITE_CONFIG,
      ...data,
      notifications: {
        ...DEFAULT_SITE_CONFIG.notifications,
        ...(data.notifications || {}),
      },
    } as SiteConfig;
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

export async function saveSiteConfig(config: SiteConfig, userId: string): Promise<void> {
  await setDoc(
    CONFIG_DOC_REF(),
    {
      siteName: config.siteName.trim() || DEFAULT_SITE_CONFIG.siteName,
      logoUrl: config.logoUrl.trim() || DEFAULT_SITE_CONFIG.logoUrl,
      primaryColor: config.primaryColor || DEFAULT_SITE_CONFIG.primaryColor,
      siteDescription: config.siteDescription.trim(),
      adminEmail: config.adminEmail.trim(),
      notifications: config.notifications,
      automaticBackup: config.automaticBackup,
      updatedBy: userId,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function exportPlatformBackupJson(): Promise<string> {
  const [torneosSnap, badgesSnap, bannersSnap, usuariosSnap] = await Promise.all([
    getDocs(collection(db, 'torneos')),
    getDocs(collection(db, 'badges')),
    getDocs(collection(db, 'banners')),
    getDocs(collection(db, 'usuarios')),
  ]);

  const sanitizeUser = (data: Record<string, unknown>) => {
    const copy = { ...data };
    delete copy.token;
    delete copy.recoveryEmail;
    return copy;
  };

  const payload = {
    exportedAt: new Date().toISOString(),
    version: '2.0.0',
    torneos: torneosSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    badges: badgesSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    banners: bannersSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    usuarios: usuariosSnap.docs.map((d) => ({ id: d.id, ...sanitizeUser(d.data()) })),
  };

  return JSON.stringify(payload, null, 2);
}
