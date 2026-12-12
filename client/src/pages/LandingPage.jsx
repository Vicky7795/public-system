import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { UserCircle, Briefcase, Search, ArrowRight, ShieldCheck, CheckCircle2, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';
import emblemWatermark from '../assets/emblem-watermark.png';

const LandingPage = () => {
    const { t } = useTranslation();
    const [stats, setStats] = useState({
        total: '...',
        accuracy: '92%',
        resolved: '...',
        responseTime: '...'
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await api.get('/complaints/public-stats');
                setStats(res.data);
            } catch (err) {
                console.error('Error fetching stats:', err);
                setStats({
                    total: '—',
                    accuracy: '92%',
                    resolved: '—',
                    responseTime: '—'
                });
            }
        };
        fetchStats();
    }, []);

    return (
        <main className="flex flex-col flex-1">
            {/* Hero Section */}
            <section className="bg-gradient-to-b from-[#1E3A8A] to-[#172554] text-white py-12 sm:py-20 px-4 sm:px-6 relative overflow-hidden">
                {/* Subtle Emblem Watermark */}
                <div
                    aria-hidden="true"
                    className="absolute inset-0 opacity-[0.06] pointer-events-none"
                    style={{
                        backgroundImage: `url(${emblemWatermark})`,
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                        backgroundSize: 'min(480px, 80vw)',
                    }}
                />

                <div className="container mx-auto max-w-5xl text-center relative z-10">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-blue-100 mb-6">
                        <ShieldCheck size={15} aria-hidden="true" />
                        <span>{t('common.branding.government')}</span>
                    </div>

                    <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold mb-6 leading-tight tracking-tight">
                        {t('landing.hero_title_1')}{' '}
                        <span className="block sm:inline text-blue-200">{t('landing.hero_title_2')}</span>
                    </h1>

                    <div className="mb-10 flex justify-center">
                        <Link
                            to="/track"
                            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-semibold transition-colors"
                        >
                            <Search size={16} aria-hidden="true" />
                            <span>{t('common.nav.track_ticket', 'Track Ticket')}</span>
                            <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                    </div>

                    {/* Portal Entry Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                        {/* Citizen Portal Card */}
                        <div className="bg-white text-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-lg flex flex-col justify-between gap-6">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0" aria-hidden="true">
                                    <UserCircle size={28} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-slate-900 leading-snug mb-1.5">
                                        {t('landing.citizen_card_title')}
                                    </h2>
                                    <p className="text-sm text-slate-600 leading-relaxed">
                                        {t('landing.citizen_card_desc')}
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-3">
                                <Link
                                    to="/citizen/login"
                                    className="flex-1 min-h-[44px] inline-flex items-center justify-center bg-[#1E3A8A] text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-[#1D4ED8] transition-colors"
                                >
                                    {t('common.auth.login')}
                                </Link>
                                <Link
                                    to="/citizen/register"
                                    className="flex-1 min-h-[44px] inline-flex items-center justify-center bg-slate-100 text-[#1E3A8A] px-5 py-2.5 rounded-xl font-semibold text-sm border border-slate-200 hover:bg-slate-200/70 transition-colors"
                                >
                                    {t('common.auth.register')}
                                </Link>
                            </div>
                        </div>

                        {/* Officer / Admin Portal Card */}
                        <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-2xl border border-slate-700 shadow-lg flex flex-col justify-between gap-6">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-xl bg-slate-800 text-blue-300 flex items-center justify-center shrink-0" aria-hidden="true">
                                    <Briefcase size={26} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-white leading-snug mb-1.5">
                                        {t('landing.officer_card_title')}
                                    </h2>
                                    <p className="text-sm text-slate-300 leading-relaxed">
                                        {t('landing.officer_card_desc')}
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-3">
                                <Link
                                    to="/officer/login"
                                    className="flex-1 min-h-[44px] inline-flex items-center justify-center bg-white text-slate-900 px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-slate-100 transition-colors"
                                >
                                    {t('landing.enter_btn')}
                                </Link>
                                <Link
                                    to="/officer/register"
                                    className="flex-1 min-h-[44px] inline-flex items-center justify-center bg-slate-800 text-slate-100 px-5 py-2.5 rounded-xl font-semibold text-sm border border-slate-700 hover:bg-slate-700 transition-colors"
                                >
                                    {t('landing.join_desk_btn')}
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Public Stats Section */}
            <section className="py-12 sm:py-16 bg-slate-50 border-b border-slate-200">
                <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                        <StatItem value={stats.total} label={t('landing.stats.total')} icon={<ShieldCheck size={20} className="text-[#1E3A8A]" />} />
                        <StatItem value={stats.accuracy} label={t('landing.stats.accuracy')} icon={<CheckCircle2 size={20} className="text-[#15803D]" />} />
                        <StatItem value={stats.resolved} label={t('landing.stats.resolved')} icon={<CheckCircle2 size={20} className="text-[#15803D]" />} />
                        <StatItem value={stats.responseTime} label={t('landing.stats.response_time')} icon={<Clock size={20} className="text-[#D97706]" />} />
                    </div>
                </div>
            </section>
        </main>
    );
};

const StatItem = ({ value, label, icon }) => (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center text-center gap-2">
        <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center" aria-hidden="true">
            {icon}
        </div>
        <div className="text-3xl font-extrabold text-slate-900 tabular-nums">{value}</div>
        <div className="text-slate-600 text-xs font-semibold uppercase tracking-wider leading-snug">{label}</div>
    </div>
);

export default LandingPage;
