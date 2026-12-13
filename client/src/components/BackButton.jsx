import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';

/**
 * Universal Back Button component for the AI Public Grievance System.
 * Uses React Router's history index (`window.history.state?.idx > 0`) when available,
 * supports an explicit `to` destination, and falls back by role and route.
 */
const BackButton = ({ to, fallbackPath, className = '' }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();

    const getFallbackRoute = () => {
        if (fallbackPath) return fallbackPath;

        const token = localStorage.getItem('token');
        let role = null;
        try {
            role = JSON.parse(localStorage.getItem('user'))?.role;
        } catch {
            role = null;
        }

        if (token && role === 'Citizen') return '/dashboard';
        if (token && role === 'Officer') return '/officer';
        if (token && role === 'Admin') return '/admin';

        const path = location.pathname;
        if (path.startsWith('/officer/forgot-password') || path.startsWith('/officer/reset-password')) {
            return '/officer/login';
        }
        if (path.startsWith('/citizen/forgot-password') || path.startsWith('/citizen/reset-password')) {
            return '/citizen/login';
        }
        return '/';
    };

    const handleBack = () => {
        if (to) {
            navigate(to);
            return;
        }

        const idx = window.history.state?.idx;
        const hasHistory = typeof idx === 'number' ? idx > 0 : (window.history.length > 1 && location.key !== 'default');

        if (hasHistory) {
            navigate(-1);
        } else {
            navigate(getFallbackRoute(), { replace: true });
        }
    };

    return (
        <button
            type="button"
            onClick={handleBack}
            className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] sm:h-[36px] px-3 py-0 text-[14px] font-medium text-[#111827] hover:text-[#1E3A8A] bg-white border border-[#E5E7EB] rounded-[8px] hover:border-[#CBD5E1] hover:bg-[#F9FAFB] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1E3A8A] focus-visible:outline-offset-2 transition-colors group shrink-0 ${className}`}
            aria-label={t('common.nav.back', 'Back')}
        >
            <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform duration-200 shrink-0" aria-hidden="true" />
            <span>{t('common.nav.back', 'Back')}</span>
        </button>
    );
};

export default BackButton;
