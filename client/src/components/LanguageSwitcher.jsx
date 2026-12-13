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

export default function LanguageSwitcher({ variant = 'light', compactMobile = false, className = '' }) {
    const { i18n, t } = useTranslation();
    const currentLang = (i18n.language || 'en').split('-')[0];
    const resolvedLang = LANGUAGE_OPTIONS.some((l) => l.code === currentLang) ? currentLang : 'en';

    const handleLanguageChange = (e) => {
        i18n.changeLanguage(e.target.value);
    };

    const isDark = variant === 'dark';

    return (
        <div
            className={`relative inline-flex items-center gap-2 rounded-[8px] border transition-colors shrink-0 ${
                compactMobile
                    ? 'min-h-[44px] min-w-[44px] h-[44px] w-[44px] justify-center sm:w-auto sm:min-w-0 sm:min-h-[36px] sm:h-[36px] sm:px-3'
                    : 'min-h-[44px] sm:min-h-[36px] sm:h-[36px] px-3'
            } ${
                isDark
                    ? 'bg-white/10 border-white/20 text-white hover:bg-white/15'
                    : 'bg-white border-[#E5E7EB] text-[#111827] hover:border-[#CBD5E1] hover:bg-[#F9FAFB]'
            } has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#1E3A8A] has-[:focus-visible]:outline-offset-2 ${className}`}
        >
            <Globe size={16} className={isDark ? 'text-blue-200 shrink-0' : 'text-[#1E3A8A] shrink-0'} aria-hidden="true" />
            <select
                aria-label={t('common.nav.language', 'Select language')}
                className={`bg-transparent text-[14px] font-medium outline-none focus-visible:outline-none cursor-pointer ${
                    compactMobile
                        ? 'absolute inset-0 w-full h-full opacity-0 sm:static sm:w-auto sm:h-auto sm:opacity-100 sm:pr-1'
                        : 'py-1 pr-1'
                } ${isDark ? 'text-white' : 'text-[#111827]'}`}
                value={resolvedLang}
                onChange={handleLanguageChange}
            >
                {LANGUAGE_OPTIONS.map((lang) => (
                    <option key={lang.code} value={lang.code} className="text-[#111827] bg-white font-sans">
                        {lang.name}
                    </option>
                ))}
            </select>
        </div>
    );
}
