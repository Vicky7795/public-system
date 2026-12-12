import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';

const Footer = () => {
    const { t } = useTranslation();

    return (
        <footer className="bg-white border-t border-slate-200 mt-auto">
            <div className="tricolor-bar" aria-hidden="true" />
            <div className="container mx-auto px-4 sm:px-6 max-w-7xl py-6 sm:py-8">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0">
                            <ShieldCheck size={20} aria-hidden="true" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-900">
                                {t('common.branding.government')} — {t('common.branding.system_name')}
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5">
                                {t('common.footer.support_note', '24x7 Digital Grievance Tracking & Automated SLA Monitoring')}
                            </p>
                        </div>
                    </div>

                    <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm font-semibold text-slate-700">
                        <Link to="/citizen/login" className="min-h-[44px] inline-flex items-center hover:text-[#1E3A8A] transition-colors">
                            {t('common.footer.citizen_portal', 'Citizen Login')}
                        </Link>
                        <Link to="/track" className="min-h-[44px] inline-flex items-center hover:text-[#1E3A8A] transition-colors">
                            {t('common.footer.track_status', 'Track Grievance')}
                        </Link>
                        <Link to="/officer/login" className="min-h-[44px] inline-flex items-center hover:text-[#1E3A8A] transition-colors">
                            {t('common.footer.officer_desk', 'Officer Portal')}
                        </Link>
                    </nav>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 text-center sm:text-left">
                    <p>{t('common.branding.copyright')}</p>
                    <p className="text-slate-600 font-medium">
                        {t('common.footer.demo_notice', 'Prototype / demo project, not an official government service')}
                    </p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
