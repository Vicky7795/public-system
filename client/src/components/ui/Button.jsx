import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
    primary: 'bg-[#1E3A8A] text-white hover:bg-[#1D4ED8] shadow-sm border border-transparent',
    secondary: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 shadow-sm',
    danger: 'bg-[#B91C1C] text-white hover:bg-red-800 shadow-sm border border-transparent',
    success: 'bg-[#15803D] text-white hover:bg-green-800 shadow-sm border border-transparent',
    ghost: 'bg-transparent text-slate-700 hover:bg-slate-100 border border-transparent',
};

const SIZES = {
    sm: 'min-h-[40px] px-3.5 py-2 text-xs',
    md: 'min-h-[44px] px-5 py-2.5 text-sm',
    lg: 'min-h-[48px] px-6 py-3 text-base',
};

export const Button = ({
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    icon,
    className = '',
    type = 'button',
    ...props
}) => {
    const isDisabled = disabled || loading;

    return (
        <button
            type={type}
            disabled={isDisabled}
            className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 active:scale-[0.99] disabled:opacity-55 disabled:pointer-events-none select-none ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
            {...props}
        >
            {loading ? <Loader2 size={18} className="animate-spin shrink-0" aria-hidden="true" /> : icon}
            <span>{children}</span>
        </button>
    );
};

export default Button;
