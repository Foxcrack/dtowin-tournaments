import { Globe } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export function LanguageToggle() {
  const { language, toggleLanguage } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      title={language === 'es' ? 'Switch to English' : 'Cambiar a Español'}
      aria-label={language === 'es' ? 'Switch to English' : 'Cambiar a Español'}
      className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold tracking-wide text-slate-200 transition hover:border-blue-500/40 hover:bg-white/10 hover:text-white"
    >
      <Globe className="h-3.5 w-3.5 text-blue-400" />
      <span className={language === 'es' ? 'text-white' : 'text-slate-500'}>ES</span>
      <span className="text-slate-600">/</span>
      <span className={language === 'en' ? 'text-white' : 'text-slate-500'}>EN</span>
    </button>
  );
}
