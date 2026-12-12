import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import BackButton from './BackButton';
import LanguageSwitcher from './LanguageSwitcher';

const AuthLayout = ({
    children,
    title,
    subtitle,
    maxWidth = 'max-w-md',
    fallbackPath = '/',
    sidePanel,
}) => {
    const { t } = useTranslation();

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            {/* Top Utility Bar */}
            <header className="w-full border-b border-slate-200 bg-white">
                <div className="tricolor-bar" aria-hidden="true" />
                <div className="container mx-auto px-4 sm:px-6 max-w-7xl py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <BackButton fallbackPath={fallbackPath} className="!mb-0" />
                        <Link to="/" className="hidden sm:flex items-center gap-2.5 min-w-0">
                            <img src="/logo.png" alt={t('common.branding.government')} className="h-8 w-8 object-contain shrink-0" />
                            <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">{t('common.branding.government')}</p>
                                <p className="text-[11px] text-slate-500 truncate">{t('common.branding.system_name')}</p>
                            </div>
                        </Link>
                    </div>
                    <LanguageSwitcher />
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
                <div className={`w-full ${sidePanel ? 'max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center' : maxWidth}`}>
                    {sidePanel && (
                        <div className="hidden lg:block lg:col-span-5">
                            {sidePanel}
                        </div>
                    )}

                    <div className={sidePanel ? 'lg:col-span-7 w-full' : 'w-full'}>
                        {/* Mobile Emblem Header (when no sidePanel or below lg) */}
                        <div className={`text-center mb-6 ${sidePanel ? 'lg:hidden' : ''}`}>
                            <div className="inline-flex p-2 bg-white rounded-2xl border border-slate-200 shadow-sm mb-3">
                                <img
                                    src="/logo.png"
                                    alt={t('common.branding.government')}
                                    className="h-12 w-12 object-contain"
                                />
                            </div>
                            <p className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">
                                {t('common.branding.government')}
                            </p>
                        </div>

                        <div className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden">
                            <div className="tricolor-bar" aria-hidden="true" />
                            <div className="p-6 sm:p-8">
                                {(title || subtitle) && (
                                    <div className="mb-6">
                                        {title && (
                                            <h1 className="text-2xl font-bold text-slate-900 leading-snug">
                                                {title}
                                            </h1>
                                        )}
                                        {subtitle && (
                                            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                                                {subtitle}
                                            </p>
                                        )}
                                    </div>
                                )}
                                {children}
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col items-center gap-1.5 text-center text-slate-500">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A]">
                                <ShieldCheck size={15} aria-hidden="true" />
                                <span>{t('common.auth.secure_gov_portal')}</span>
                            </div>
                            <p className="text-xs text-slate-500">{t('common.auth.data_encrypted')}</p>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AuthLayout;
