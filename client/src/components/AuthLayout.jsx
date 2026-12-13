import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BackButton from './BackButton';
import LanguageSwitcher from './LanguageSwitcher';
import TricolorStripe from './TricolorStripe';

const AuthLayout = ({
    children,
    title,
    subtitle,
    maxWidth = 'max-w-[460px]',
    backTo,
    fallbackPath = '/',
    icon,
    sidePanel,
    headlineBlock,
    featureCards,
}) => {
    const { t } = useTranslation();
    const hasSplitContent = Boolean(headlineBlock || featureCards || sidePanel);

    return (
        <div className="flex-1 bg-[#F8FAFC] flex flex-col">
            {/* Top Utility Header */}
            <header className="w-full border-b border-[#E5E7EB] bg-white">
                <TricolorStripe />
                <div className="max-w-[1072px] mx-auto px-4 py-[10px] flex items-center justify-between gap-3 min-h-[56px]">
                    <div className="flex items-center gap-3 min-w-0">
                        <BackButton to={backTo} fallbackPath={fallbackPath} className="!mb-0" />
                        <Link
                            to="/"
                            aria-label={`${t('common.branding.government')} — ${t('common.branding.system_name')}`}
                            className="flex items-center justify-center sm:justify-start gap-2.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[36px] rounded-[8px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1E3A8A] focus-visible:outline-offset-2"
                        >
                            <span className="w-[30px] h-[30px] rounded-full bg-[#E0E7FF] border border-[#CBD5E1]/70 flex items-center justify-center shrink-0 overflow-hidden">
                                <img
                                    src="/logo.png"
                                    alt={t('common.branding.government')}
                                    className="h-[22px] w-[22px] object-contain"
                                />
                            </span>
                            <div className="hidden sm:block min-w-0">
                                <p className="text-[14px] font-medium text-[#111827] leading-[1.35] truncate">
                                    {t('common.branding.government')}
                                </p>
                                <p className="text-[12px] text-[#4B5563] leading-[1.35] truncate">
                                    {t('common.branding.system_name')}
                                </p>
                            </div>
                        </Link>
                    </div>
                    <LanguageSwitcher compactMobile />
                </div>
            </header>

            {/* Main Area: centered vertically in viewport minus header & footer */}
            <main className="flex-1 flex items-center justify-center bg-[#F8FAFC] px-4 py-6 sm:py-8 lg:py-10">
                {hasSplitContent ? (
                    <div className="w-full max-w-[1040px] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_460px] lg:grid-rows-[auto_1fr] gap-y-6 lg:gap-x-10 lg:gap-y-0 items-start">
                        {headlineBlock && (
                            <div className="order-1 lg:col-start-1 lg:row-start-1 lg:mb-4">
                                {headlineBlock}
                            </div>
                        )}

                        {sidePanel && !headlineBlock && (
                            <div className="hidden lg:block lg:col-start-1 lg:row-start-1 lg:row-span-2">
                                {sidePanel}
                            </div>
                        )}

                        <div className="order-2 lg:col-start-2 lg:row-start-1 lg:row-span-2 w-full max-w-[460px] mx-auto lg:mx-0">
                            <div className="bg-white rounded-[12px] border border-[#E5E7EB] overflow-hidden">
                                <TricolorStripe />
                                <div className="p-6">
                                    {(icon || title || subtitle) && (
                                        <div className={icon ? 'text-center mb-5' : 'text-left mb-4'}>
                                            {icon && (
                                                <div className="inline-flex items-center justify-center w-12 h-12 rounded-[10px] bg-[#F8FAFC] border border-[#E5E7EB] mb-3">
                                                    {icon}
                                                </div>
                                            )}
                                            {title && (
                                                <h1 className="text-[22px] font-medium text-[#111827] leading-[1.35]">
                                                    {title}
                                                </h1>
                                            )}
                                            {subtitle && (
                                                <p className="text-[14px] text-[#4B5563] mt-[2px] leading-[1.45]">
                                                    {subtitle}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                    {children}
                                </div>
                            </div>
                        </div>

                        {featureCards && (
                            <div className="order-3 lg:col-start-1 lg:row-start-2 w-full max-w-[460px] mx-auto lg:max-w-none lg:mx-0">
                                {featureCards}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className={`w-full ${maxWidth} mx-auto`}>
                        <div className="bg-white rounded-[12px] border border-[#E5E7EB] overflow-hidden">
                            <TricolorStripe />
                            <div className="p-6">
                                {(icon || title || subtitle) && (
                                    <div className={icon ? 'text-center mb-5' : 'text-left mb-4'}>
                                        {icon && (
                                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-[10px] bg-[#F8FAFC] border border-[#E5E7EB] mb-3">
                                                {icon}
                                            </div>
                                        )}
                                        {title && (
                                            <h1 className="text-[22px] font-medium text-[#111827] leading-[1.35]">
                                                {title}
                                            </h1>
                                        )}
                                        {subtitle && (
                                            <p className="text-[14px] text-[#4B5563] mt-[2px] leading-[1.45]">
                                                {subtitle}
                                            </p>
                                        )}
                                    </div>
                                )}
                                {children}
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default AuthLayout;
