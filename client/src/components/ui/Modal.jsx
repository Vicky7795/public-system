import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export const Modal = ({
    open,
    onClose,
    title,
    subtitle,
    children,
    footer,
    maxWidth = 'max-w-lg',
    headerClassName = '',
}) => {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-slate-900/50"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose?.();
            }}
        >
            <div className={`bg-white w-full ${maxWidth} rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]`}>
                <header className={`px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 ${headerClassName}`}>
                    <div className="min-w-0">
                        <h3 id="modal-title" className="text-lg font-bold text-slate-900 leading-snug">
                            {title}
                        </h3>
                        {subtitle && (
                            <p className="text-xs font-medium text-slate-500 mt-0.5">{subtitle}</p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </header>
                <div className="p-5 sm:p-6 overflow-y-auto flex-1">
                    {children}
                </div>
                {footer && (
                    <div className="px-5 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap gap-3 justify-end">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Modal;
