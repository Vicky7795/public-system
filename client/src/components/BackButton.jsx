import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';

/**
 * Universal Back Button component for the AI Public Grievance System.
 * Handles browser history navigation with a smart fallback mechanism.
 */
const BackButton = ({ fallbackPath, className = '' }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();

    const handleBack = () => {
        const hasHistory = window.history.length > 1 && location.key !== 'default';

        if (hasHistory) {
            navigate(-1);
        } else if (fallbackPath) {
            navigate(fallbackPath);
        } else {
            try {
                const user = JSON.parse(localStorage.getItem('user'));
                if (user?.role === 'Citizen') navigate('/dashboard');
                else if (user?.role === 'Officer') navigate('/officer');
                else if (user?.role === 'Admin') navigate('/admin');
                else navigate('/');
            } catch {
                navigate('/');
            }
        }
    };

    return (
        <button
            type="button"
            onClick={handleBack}
            className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 hover:text-[#1E3A8A] bg-white border border-slate-200 rounded-xl hover:border-slate-300 shadow-sm active:scale-[0.99] transition-all group ${className}`}
            aria-label={t('common.nav.back', 'Back')}
        >
            <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform duration-200" aria-hidden="true" />
            <span>{t('common.nav.back', 'Back')}</span>
        </button>
    );
};

export default BackButton;
