import React from 'react';

/**
 * SummaryCard - Standardized official-grade KPI card used across Citizen, Officer, and Admin dashboards.
 */
const SummaryCard = ({ label, value, color = 'blue', icon, helper }) => {
    const configs = {
        blue: {
            border: 'border-l-[#1E3A8A]',
            iconBg: 'bg-blue-50 text-[#1E3A8A]',
        },
        orange: {
            border: 'border-l-[#EA580C]',
            iconBg: 'bg-orange-50 text-[#C2410C]',
        },
        amber: {
            border: 'border-l-[#D97706]',
            iconBg: 'bg-amber-50 text-[#B45309]',
        },
        green: {
            border: 'border-l-[#15803D]',
            iconBg: 'bg-emerald-50 text-[#15803D]',
        },
        purple: {
            border: 'border-l-[#6D28D9]',
            iconBg: 'bg-violet-50 text-[#6D28D9]',
        },
        red: {
            border: 'border-l-[#B91C1C]',
            iconBg: 'bg-red-50 text-[#B91C1C]',
        },
    };

    const config = configs[color] || configs.blue;

    return (
        <div className={`bg-white border border-slate-200 ${config.border} border-l-4 p-5 rounded-2xl shadow-sm hover:shadow-md transition-shadow`}>
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5 leading-snug">
                        {label}
                    </p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-none tabular-nums">
                        {value}
                    </p>
                    {helper && (
                        <p className="text-xs text-slate-500 mt-1.5">{helper}</p>
                    )}
                </div>
                {icon && (
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${config.iconBg}`} aria-hidden="true">
                        {icon}
                    </div>
                )}
            </div>
        </div>
    );
};

export default SummaryCard;
