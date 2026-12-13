const TricolorStripe = ({ size = 'md', className = '' }) => {
    const heightClass = size === 'sm' ? 'h-[3px]' : 'h-1';

    return (
        <div className={`flex w-full ${heightClass} ${className}`} aria-hidden="true">
            <div className="flex-1 bg-[var(--color-saffron-strip)]" />
            <div className="flex-1 bg-[var(--color-stripe-middle)]" />
            <div className="flex-1 bg-[var(--color-india-green-strip)]" />
        </div>
    );
};

export default TricolorStripe;
