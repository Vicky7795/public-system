import React, { useId } from 'react';

const baseFieldClasses =
    'w-full min-h-[44px] rounded-[8px] border bg-white px-3.5 text-[16px] font-normal text-[#111827] placeholder:text-[#6B7280] transition-colors focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1E3A8A] focus-visible:outline-offset-2 disabled:bg-[#F1F5F9] disabled:text-[#6B7280]';

const stateClasses = (hasError) =>
    hasError
        ? 'border-[#B91C1C] focus:border-[#B91C1C]'
        : 'border-[#CBD5E1] focus:border-[#1E3A8A]';

export const FormField = ({
    label,
    required,
    hint,
    error,
    errorId,
    hintId,
    id,
    children,
    className = '',
    labelAction,
}) => {
    const resolvedErrorId = errorId || (id ? `${id}-error` : undefined);
    const resolvedHintId = hintId || (id ? `${id}-hint` : undefined);

    return (
        <div className={className}>
            {(label || labelAction) && (
                <div className="flex items-center justify-between gap-2 mb-1">
                    {label && (
                        <label htmlFor={id} className="block text-[14px] font-medium text-[#111827] leading-[1.4]">
                            {label}
                            {required && <span className="text-[#B91C1C] ml-0.5" aria-hidden="true">*</span>}
                        </label>
                    )}
                    {labelAction}
                </div>
            )}
            {children}
            <div aria-live="polite">
                {error ? (
                    <p id={resolvedErrorId} className="text-[12px] font-normal text-[#B91C1C] mt-1 leading-[1.4]">
                        {error}
                    </p>
                ) : hint ? (
                    <p id={resolvedHintId} className="text-[12px] text-[#4B5563] mt-1 leading-[1.4]">
                        {hint}
                    </p>
                ) : null}
            </div>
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
    'aria-describedby': extraDescribedBy,
    ...props
}) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [extraDescribedBy, error ? errorId : hint ? hintId : null]
        .filter(Boolean)
        .join(' ') || undefined;

    return (
        <FormField
            id={id}
            label={label}
            required={required}
            hint={hint}
            error={error}
            errorId={errorId}
            hintId={hintId}
            className={containerClassName}
            labelAction={labelAction}
        >
            <div className="relative flex items-center">
                {icon && (
                    <span className="absolute left-3.5 text-[#6B7280] pointer-events-none flex items-center" aria-hidden="true">
                        {icon}
                    </span>
                )}
                <input
                    id={id}
                    required={required}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy}
                    className={`${baseFieldClasses} h-[44px] py-2 ${stateClasses(Boolean(error))} ${icon ? 'pl-10' : ''} ${rightElement ? 'pr-12' : ''} ${className}`}
                    {...props}
                />
                {rightElement && (
                    <div className="absolute right-0 inset-y-0 flex items-center">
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
    'aria-describedby': extraDescribedBy,
    ...props
}) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [extraDescribedBy, error ? errorId : hint ? hintId : null]
        .filter(Boolean)
        .join(' ') || undefined;

    return (
        <FormField
            id={id}
            label={label}
            required={required}
            hint={hint}
            error={error}
            errorId={errorId}
            hintId={hintId}
            className={containerClassName}
        >
            <div className="relative flex items-center">
                {icon && (
                    <span className="absolute left-3.5 text-[#6B7280] pointer-events-none flex items-center" aria-hidden="true">
                        {icon}
                    </span>
                )}
                <select
                    id={id}
                    required={required}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy}
                    className={`${baseFieldClasses} h-[44px] py-2 ${stateClasses(Boolean(error))} ${icon ? 'pl-10' : ''} pr-8 cursor-pointer ${className}`}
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
    'aria-describedby': extraDescribedBy,
    ...props
}) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [extraDescribedBy, error ? errorId : hint ? hintId : null]
        .filter(Boolean)
        .join(' ') || undefined;

    return (
        <FormField
            id={id}
            label={label}
            required={required}
            hint={hint}
            error={error}
            errorId={errorId}
            hintId={hintId}
            className={containerClassName}
            labelAction={labelAction}
        >
            <textarea
                id={id}
                required={required}
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy}
                className={`${baseFieldClasses} min-h-[100px] py-2.5 leading-relaxed ${stateClasses(Boolean(error))} ${className}`}
                {...props}
            />
        </FormField>
    );
};
