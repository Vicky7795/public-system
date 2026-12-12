import React from 'react';

export const Skeleton = ({ className = '' }) => (
    <div className={`animate-pulse bg-slate-200/80 rounded-lg ${className}`} aria-hidden="true" />
);

const GRID_COLS = {
    2: 'lg:grid-cols-2',
    3: 'lg:grid-cols-3',
    4: 'lg:grid-cols-4',
};

export const DashboardSkeleton = ({ cards = 4, rows = 5 }) => (
    <div className="container mx-auto px-4 sm:px-6 max-w-7xl py-8 space-y-8" aria-busy="true">
        <div className="flex flex-col sm:flex-row justify-between gap-4">
            <div className="space-y-2">
                <Skeleton className="h-7 w-56" />
                <Skeleton className="h-4 w-72 max-w-full" />
            </div>
            <div className="flex gap-3">
                <Skeleton className="h-11 w-36 rounded-xl" />
                <Skeleton className="h-11 w-40 rounded-xl" />
            </div>
        </div>
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${GRID_COLS[cards] || 'lg:grid-cols-4'} gap-4 sm:gap-6`}>
            {Array.from({ length: cards }).map((_, i) => (
                <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-8 w-16" />
                </div>
            ))}
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <Skeleton className="h-10 w-full rounded-xl" />
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-4 py-3 border-t border-slate-100">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-5 flex-1 max-w-md" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-9 w-24 rounded-xl" />
                </div>
            ))}
        </div>
    </div>
);

export default Skeleton;
