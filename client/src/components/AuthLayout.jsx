import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BackButton from './BackButton';
import LanguageSwitcher from './LanguageSwitcher';

const AuthLayout = ({
    children,
    title,
    subtitle,
    maxWidth = 'max-w-md',
    backTo,
    fallbackPath = '/',
    icon,
    sidePanel,
}) => {
    const { t } = useTranslation();

    return (
        <div className="flex-1 bg-slate-50 flex flex-col">
            {/* Top Utility Bar */}
            <header className="w-full border-b border-slate-200 bg-white">
                <div className="tricolor-bar" aria-hidden="true" />
                <div className="container mx-auto px-4 sm:px-6 max-w-7xl py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <BackButton to={backTo} fallbackPath={fallbackPath} className="!mb-0" />
                        <Link to="/" className="hidden sm:flex items-center gap-2.5 min-w-0">
                            <img src="/logo.png" alt={t('common.branding.government')} className="h-8 w-8 object-contain shrink-0" />
                            <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">{t('common.branding.government')}</p>
                                <p className="text-[11px] text-slate-600 truncate">{t('common.branding.system_name')}</p>
                            </div>
                        </Link>
                    </div>
                    <LanguageSwitcher />
                </div>
            </header>

            {/* Main Area: Split when sidePanel is provided, centered card otherwise */}
            <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
                <div className={`w-full ${sidePanel ? 'max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center' : maxWidth}`}>
                    {sidePanel && (
                        <div className="hidden lg:block lg:col-span-6">
                            {sidePanel}
                        </div>
                    )}

                    <div className={sidePanel ? 'lg:col-span-6 w-full max-w-md mx-auto lg:max-w-none' : 'w-full'}>
                        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                            <div className="tricolor-bar" aria-hidden="true" />
                            <div className="p-6 sm:p-8">
                                <div className="text-center mb-6">
                                    <div className={`inline-flex items-center justify-center w-14 h-14 rounded-xl bg-slate-50 border border-slate-200 mb-3 ${sidePanel && !icon ? 'lg:hidden' : ''}`}>
                                        {icon || (
                                            <img
                                                src="/logo.png"
                                                alt={t('common.branding.government')}
                                                className="h-10 w-10 object-contain"
                                            />
                                        )}
                                    </div>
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

                                {children}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AuthLayout;
