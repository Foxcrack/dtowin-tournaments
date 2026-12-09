export interface SiteConfig {
  siteName: string;
  logoUrl: string;
  primaryColor: string;
  siteDescription: string;
  adminEmail: string;
  notifications: {
    newUsers: boolean;
    tournamentRegistrations: boolean;
    tournamentResults: boolean;
    weeklyReports: boolean;
  };
  automaticBackup: boolean;
  updatedAt?: Date | null;
  updatedBy?: string;
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  siteName: 'Dtowin Torneos',
  logoUrl: '/images/dtowin.png',
  primaryColor: '#ff6b1a',
  siteDescription: 'La plataforma competitiva para organizar y participar en torneos.',
  adminEmail: '',
  notifications: {
    newUsers: true,
    tournamentRegistrations: true,
    tournamentResults: true,
    weeklyReports: false,
  },
  automaticBackup: true,
};
