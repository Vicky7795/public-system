import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
    primary: 'bg-[#1E3A8A] text-white hover:bg-[#172E6E] border border-transparent',
    secondary: 'bg-white text-[#111827] border border-[#CBD5E1] hover:bg-[#F9FAFB]',
    danger: 'bg-[#B91C1C] text-white hover:bg-red-800 border border-transparent',
    success: 'bg-[#15803D] text-white hover:bg-green-800 border border-transparent',
    ghost: 'bg-transparent text-[#4B5563] hover:bg-slate-100 border border-transparent',
};

const SIZES = {
    sm: 'min-h-[40px] px-3.5 py-2 text-xs font-medium',
    md: 'min-h-[44px] px-5 py-2.5 text-sm font-medium',
    lg: 'min-h-[48px] h-[48px] px-5 text-[16px] font-medium',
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
            className={`inline-flex items-center justify-center gap-2 rounded-[8px] transition-colors duration-150 disabled:opacity-60 disabled:pointer-events-none select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1E3A8A] focus-visible:outline-offset-2 ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
            {...props}
        >
            {loading ? <Loader2 size={18} className="animate-spin shrink-0" aria-hidden="true" /> : icon}
            <span>{children}</span>
        </button>
    );
};

export default Button;
