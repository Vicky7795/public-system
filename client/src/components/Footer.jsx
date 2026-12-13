import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TricolorStripe from './TricolorStripe';

const Footer = () => {
    const { t } = useTranslation();

    return (
        <footer className="bg-white border-t border-[#E5E7EB] mt-auto">
            <TricolorStripe size="sm" />
            <div className="max-w-[1080px] mx-auto px-5 py-3">
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                    <p className="text-[13px] text-[#4B5563] leading-[1.4]">
                        {t('common.branding.government')}, {t('common.branding.system_name')}
                    </p>

                    <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-[#4B5563]">
                        <Link
                            to="/citizen/login"
                            className="min-h-[44px] sm:min-h-[32px] inline-flex items-center hover:text-[#1E3A8A] transition-colors rounded-[4px]"
                        >
                            {t('common.footer.citizen_portal', 'Citizen login')}
                        </Link>
                        <Link
                            to="/track"
                            className="min-h-[44px] sm:min-h-[32px] inline-flex items-center hover:text-[#1E3A8A] transition-colors rounded-[4px]"
                        >
                            {t('common.footer.track_status', 'Track grievance')}
                        </Link>
                        <Link
                            to="/officer/login"
                            className="min-h-[44px] sm:min-h-[32px] inline-flex items-center hover:text-[#1E3A8A] transition-colors rounded-[4px]"
                        >
                            {t('common.footer.officer_desk', 'Officer portal')}
                        </Link>
                    </nav>
                </div>

                <p className="text-[12px] text-[#6B7280] mt-1 leading-[1.4]">
                    {t('common.footer.demo_notice', 'Prototype / demo project, not an official government service')}
                </p>
            </div>
        </footer>
    );
};

export default Footer;
