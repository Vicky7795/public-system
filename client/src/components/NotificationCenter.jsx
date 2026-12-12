import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';
import { Bell, Info, AlertTriangle, CheckCircle, Clock, X } from 'lucide-react';

const NotificationCenter = ({ variant = 'light' }) => {
    const { t } = useTranslation();
    const [notifications, setNotifications] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    const fetchNotifications = useCallback(async () => {
        const token = localStorage.getItem('token');
        if (!token) return;
        try {
            const res = await api.get('/auth/notifications');
            setNotifications(res.data || []);
            setUnreadCount((res.data || []).filter((n) => !n.isRead).length);
        } catch (err) {
            console.error('Failed to fetch notifications:', err);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;
        const load = async () => {
            if (isMounted) await fetchNotifications();
        };
        load();
        const interval = setInterval(load, 30000);
        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, [fetchNotifications]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setIsOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen]);

    const markAllRead = async () => {
        try {
            await api.post('/auth/notifications/read-all');
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
            setUnreadCount(0);
        } catch (err) {
            console.error('Failed to mark all as read:', err);
        }
    };

    const getIcon = (type) => {
        switch (type) {
            case 'ESCALATION_ALERT':
                return <AlertTriangle className="text-red-600 shrink-0" size={16} aria-hidden="true" />;
            case 'SLA_WARNING':
                return <Clock className="text-amber-600 shrink-0" size={16} aria-hidden="true" />;
            case 'STATUS_UPDATE':
                return <CheckCircle className="text-emerald-600 shrink-0" size={16} aria-hidden="true" />;
            case 'NEW_ASSIGNMENT':
                return <Info className="text-blue-600 shrink-0" size={16} aria-hidden="true" />;
            default:
                return <Bell className="text-slate-500 shrink-0" size={16} aria-hidden="true" />;
        }
    };

    const isDark = variant === 'dark';

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-label={t('common.nav.notifications', 'Notifications')}
                aria-expanded={isOpen}
                className={`relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
                    isDark
                        ? 'text-blue-100 hover:text-white hover:bg-white/10'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 bg-white'
                }`}
            >
                <Bell size={20} />
                {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white leading-none">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
                    <div
                        role="dialog"
                        aria-label={t('common.nav.notifications_title', 'Notifications')}
                        className="fixed sm:absolute right-4 sm:right-0 left-4 sm:left-auto top-[72px] sm:top-full sm:mt-2 sm:w-80 max-h-[75vh] overflow-hidden bg-white rounded-2xl shadow-xl border border-slate-200 z-50 flex flex-col"
                    >
                        <div className="px-4 py-3.5 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                                {t('common.nav.notifications_title', 'Notifications')}
                            </h3>
                            <div className="flex items-center gap-2">
                                {unreadCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={markAllRead}
                                        className="text-xs font-semibold text-[#1D4ED8] hover:underline px-2 py-1"
                                    >
                                        {t('common.nav.mark_all_read', 'Mark all read')}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setIsOpen(false)}
                                    aria-label={t('common.actions.close', 'Close')}
                                    className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200/60"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>

                        <div className="overflow-y-auto flex-1 divide-y divide-slate-100">
                            {notifications.length === 0 ? (
                                <div className="p-8 text-center">
                                    <Bell className="mx-auto text-slate-300 mb-3" size={28} aria-hidden="true" />
                                    <p className="text-xs font-semibold text-slate-500">
                                        {t('common.nav.no_notifications', 'No recent notifications')}
                                    </p>
                                </div>
                            ) : (
                                notifications.map((n) => (
                                    <div
                                        key={n._id}
                                        className={`p-4 hover:bg-slate-50 transition-colors ${!n.isRead ? 'bg-blue-50/50' : ''}`}
                                    >
                                        <div className="flex gap-3">
                                            <div className="mt-0.5">{getIcon(n.type)}</div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm text-slate-900 leading-relaxed font-medium break-words">
                                                    {n.message}
                                                </p>
                                                <span className="text-xs text-slate-500 mt-1 block">
                                                    {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default NotificationCenter;
