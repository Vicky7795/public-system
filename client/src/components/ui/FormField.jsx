import React, { useId } from 'react';

const baseInputClasses =
    'w-full min-h-[44px] rounded-xl border bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-colors outline-none disabled:bg-slate-100 disabled:text-slate-500';

const stateClasses = (hasError) =>
    hasError
        ? 'border-red-500 focus:border-red-600 focus:ring-2 focus:ring-red-500/15'
        : 'border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15';

export const FormField = ({ label, required, hint, error, id, children, className = '', labelAction }) => {
    return (
        <div className={`space-y-1.5 ${className}`}>
            {(label || labelAction) && (
                <div className="flex items-center justify-between gap-2">
                    {label && (
                        <label htmlFor={id} className="block text-xs font-semibold text-slate-700 tracking-wide">
                            {label}
                            {required && <span className="text-red-600 ml-0.5" aria-hidden="true">*</span>}
                        </label>
                    )}
                    {labelAction}
                </div>
            )}
            {children}
            {error ? (
                <p role="alert" className="text-xs font-medium text-red-700 mt-1">
                    {error}
                </p>
            ) : hint ? (
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {hint}
                </p>
            ) : null}
        </div>
    );
};

export const Input = ({
    label,
    required,
    hint,
    error,
    icon,
    rightElement,
    id: providedId,
    className = '',
    containerClassName = '',
    labelAction,
    ...props
}) => {
    const generatedId = useId();
    const id = providedId || generatedId;

    return (
        <FormField
            id={id}
            label={label}
            required={required}
            hint={hint}
            error={error}
            className={containerClassName}
            labelAction={labelAction}
        >
            <div className="relative flex items-center">
                {icon && (
                    <span className="absolute left-3.5 text-slate-400 pointer-events-none flex items-center" aria-hidden="true">
                        {icon}
                    </span>
                )}
                <input
                    id={id}
                    required={required}
                    aria-invalid={Boolean(error)}
                    className={`${baseInputClasses} ${stateClasses(Boolean(error))} ${icon ? 'pl-10' : ''} ${rightElement ? 'pr-11' : ''} ${className}`}
                    {...props}
                />
                {rightElement && (
                    <div className="absolute right-1.5 flex items-center">
                        {rightElement}
                    </div>
                )}
            </div>
        </FormField>
    );
};

export const Select = ({
    label,
    required,
    hint,
    error,
    icon,
    id: providedId,
    className = '',
    containerClassName = '',
    children,
    ...props
}) => {
    const generatedId = useId();
    const id = providedId || generatedId;

    return (
        <FormField id={id} label={label} required={required} hint={hint} error={error} className={containerClassName}>
            <div className="relative flex items-center">
                {icon && (
                    <span className="absolute left-3.5 text-slate-400 pointer-events-none flex items-center" aria-hidden="true">
                        {icon}
                    </span>
                )}
                <select
                    id={id}
                    required={required}
                    aria-invalid={Boolean(error)}
                    className={`${baseInputClasses} ${stateClasses(Boolean(error))} ${icon ? 'pl-10' : ''} pr-8 cursor-pointer ${className}`}
                    {...props}
                >
                    {children}
                </select>
            </div>
        </FormField>
    );
};

export const Textarea = ({
    label,
    required,
    hint,
    error,
    id: providedId,
    className = '',
    containerClassName = '',
    labelAction,
    ...props
}) => {
    const generatedId = useId();
    const id = providedId || generatedId;

    return (
        <FormField
            id={id}
            label={label}
            required={required}
            hint={hint}
            error={error}
            className={containerClassName}
            labelAction={labelAction}
        >
            <textarea
                id={id}
                required={required}
                aria-invalid={Boolean(error)}
                className={`${baseInputClasses} min-h-[100px] leading-relaxed ${stateClasses(Boolean(error))} ${className}`}
                {...props}
            />
        </FormField>
    );
};
