import React from 'react';

export const Card = ({ children, className = '', accentTop = false }) => (
    <div className={`bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden ${className}`}>
        {accentTop && <div className="tricolor-bar" />}
        {children}
    </div>
);

export const CardHeader = ({ title, subtitle, action, className = '' }) => (
    <div className={`px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 ${className}`}>
        <div>
            {title && <h2 className="text-sm sm:text-base font-bold text-slate-900">{title}</h2>}
            {subtitle && <p className="text-xs text-slate-600 mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
);

export const CardBody = ({ children, className = '' }) => (
    <div className={`p-5 sm:p-6 ${className}`}>{children}</div>
);

export default Card;
