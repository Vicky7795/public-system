import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Clock, AlertTriangle, AlertCircle, RefreshCcw, Activity } from 'lucide-react';

const BADGE_VARIANTS = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    info: 'bg-blue-50 text-blue-800 border-blue-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    danger: 'bg-red-50 text-red-800 border-red-200',
    dangerSolid: 'bg-red-700 text-white border-red-800',
};

export const Badge = ({ children, variant = 'neutral', icon, className = '' }) => (
    <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold leading-none whitespace-nowrap ${BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral} ${className}`}
    >
        {icon}
        <span>{children}</span>
    </span>
);

/* Status mapping: pending = amber, in progress = blue, resolved = green, overdue/escalated = red */
export const StatusBadge = ({ status, className = '' }) => {
    const { t } = useTranslation();

    const map = {
        NEW: {
            variant: 'warning',
            icon: <Clock size={12} aria-hidden="true" />,
            label: t('status.pending', 'Pending'),
        },
        NEEDS_REVIEW: {
            variant: 'warning',
            icon: <AlertCircle size={12} aria-hidden="true" />,
            label: t('status.under_review', 'Under Review'),
        },
        ASSIGNED: {
            variant: 'info',
            icon: <Activity size={12} aria-hidden="true" />,
            label: t('status.assigned', 'Assigned'),
        },
        IN_PROGRESS: {
            variant: 'info',
            icon: <Activity size={12} aria-hidden="true" />,
            label: t('status.in_progress', 'In Progress'),
        },
        RESOLVED: {
            variant: 'success',
            icon: <CheckCircle2 size={12} aria-hidden="true" />,
            label: t('status.resolved', 'Resolved'),
        },
        REOPENED: {
            variant: 'danger',
            icon: <RefreshCcw size={12} aria-hidden="true" />,
            label: t('status.reopened', 'Reopened'),
        },
        OVERDUE: {
            variant: 'danger',
            icon: <AlertTriangle size={12} aria-hidden="true" />,
            label: t('status.overdue', 'Overdue'),
        },
        ESCALATED: {
            variant: 'dangerSolid',
            icon: <AlertTriangle size={12} aria-hidden="true" />,
            label: t('status.escalated', 'Escalated'),
        },
    };

    const cfg = map[status] || { variant: 'neutral', icon: null, label: status || 'Unknown' };
    return (
        <Badge variant={cfg.variant} icon={cfg.icon} className={className}>
            {cfg.label}
        </Badge>
    );
};

export const PriorityBadge = ({ priority, className = '' }) => {
    const { t } = useTranslation();
    const level = (priority || 'Medium').toLowerCase();

    if (level === 'high' || level === 'critical') {
        return (
            <Badge variant="danger" className={className}>
                {t('priority.high', 'High')}
            </Badge>
        );
    }
    if (level === 'low') {
        return (
            <Badge variant="neutral" className={className}>
                {t('priority.low', 'Low')}
            </Badge>
        );
    }
    return (
        <Badge variant="warning" className={className}>
            {t('priority.medium', 'Medium')}
        </Badge>
    );
};
