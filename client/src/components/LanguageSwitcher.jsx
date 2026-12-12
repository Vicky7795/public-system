import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

const LANGUAGE_OPTIONS = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'हिंदी' },
    { code: 'kn', name: 'ಕನ್ನಡ' },
    { code: 'mr', name: 'मराठी' },
    { code: 'ta', name: 'தமிழ்' },
    { code: 'te', name: 'తెలుగు' },
    { code: 'bn', name: 'বাংলা' },
    { code: 'ml', name: 'മലയാളം' },
    { code: 'gu', name: 'ગુજરાતી' },
    { code: 'pa', name: 'ਪੰਜਾਬੀ' }
];

export default function LanguageSwitcher({ variant = 'light', className = '' }) {
    const { i18n, t } = useTranslation();
    const currentLang = (i18n.language || 'en').split('-')[0];
    const resolvedLang = LANGUAGE_OPTIONS.some((l) => l.code === currentLang) ? currentLang : 'en';

    const handleLanguageChange = (e) => {
        i18n.changeLanguage(e.target.value);
    };

    const isDark = variant === 'dark';

    return (
        <div
            className={`inline-flex items-center gap-2 min-h-[44px] rounded-xl px-3 border transition-colors ${
                isDark
                    ? 'bg-white/10 border-white/20 text-white hover:bg-white/15'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 shadow-sm'
            } ${className}`}
        >
            <Globe size={16} className={isDark ? 'text-blue-200 shrink-0' : 'text-[#1E3A8A] shrink-0'} aria-hidden="true" />
            <select
                aria-label={t('common.nav.language', 'Select language')}
                className={`bg-transparent text-xs sm:text-sm font-semibold outline-none cursor-pointer py-1 pr-1 ${
                    isDark ? 'text-white' : 'text-slate-800'
                }`}
                value={resolvedLang}
                onChange={handleLanguageChange}
            >
                {LANGUAGE_OPTIONS.map((lang) => (
                    <option key={lang.code} value={lang.code} className="text-slate-900 bg-white font-sans">
                        {lang.name}
                    </option>
                ))}
            </select>
        </div>
    );
}
