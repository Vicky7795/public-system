import React from 'react';

export const EmptyState = ({ icon, title, description, action, className = '' }) => (
    <div className={`py-12 px-6 text-center flex flex-col items-center justify-center ${className}`}>
        {icon && (
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
                {icon}
            </div>
        )}
        <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-1.5">{title}</h3>
        {description && (
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed mb-5">
                {description}
            </p>
        )}
        {action && <div>{action}</div>}
    </div>
);

export default EmptyState;
