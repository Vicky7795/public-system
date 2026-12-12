import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FileQuestion, Home, LayoutDashboard } from 'lucide-react';

const NotFound = () => {
    const { t } = useTranslation();

    let dashboardPath = null;
    try {
        const user = JSON.parse(localStorage.getItem('user'));
        if (localStorage.getItem('token') && user?.role) {
            dashboardPath = user.role === 'Citizen' ? '/dashboard' : user.role === 'Officer' ? '/officer' : '/admin';
        }
    } catch {
        dashboardPath = null;
    }

    return (
        <main className="min-h-[70vh] flex items-center justify-center px-4 py-12">
            <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl shadow-sm p-8 text-center">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center mx-auto mb-5">
                    <FileQuestion size={32} aria-hidden="true" />
                </div>
                <p className="text-sm font-bold text-[#1D4ED8] tracking-widest uppercase mb-2">
                    {t('common.not_found.code', '404')}
                </p>
                <h1 className="text-2xl font-bold text-slate-900 mb-2">
                    {t('common.not_found.title', 'Page Not Found')}
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    {t('common.not_found.description', 'The page you are looking for may have been moved, removed, or the link is incorrect.')}
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Link
                        to="/"
                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-semibold text-sm hover:bg-[#1D4ED8] transition-colors inline-flex items-center justify-center gap-2"
                    >
                        <Home size={16} aria-hidden="true" />
                        {t('common.not_found.go_home', 'Go to Home')}
                    </Link>
                    {dashboardPath && (
                        <Link
                            to={dashboardPath}
                            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-800 font-semibold text-sm hover:bg-slate-50 transition-colors inline-flex items-center justify-center gap-2"
                        >
                            <LayoutDashboard size={16} aria-hidden="true" />
                            {t('common.not_found.go_dashboard', 'Go to Dashboard')}
                        </Link>
                    )}
                </div>
            </div>
        </main>
    );
};

export default NotFound;
