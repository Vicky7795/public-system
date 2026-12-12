import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import {
    Plus, Search, Clock, ClipboardList, CheckCircle2,
    Building2, ArrowRight, X, Activity
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SummaryCard from '../components/SummaryCard';
import { Button, StatusBadge, PriorityBadge, EmptyState, DashboardSkeleton } from '../components/ui';

const CitizenDashboard = () => {
    const { t } = useTranslation();
    const [complaints, setComplaints] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    let user = null;
    try { user = JSON.parse(localStorage.getItem('user')); } catch { user = null; }
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem('token');
        let currentRole = null;
        try { currentRole = JSON.parse(localStorage.getItem('user'))?.role; } catch { currentRole = null; }
        if (!token || currentRole !== 'Citizen') {
            navigate('/citizen/login', { replace: true });
        }
    }, [navigate]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [complaintsRes, departmentsRes] = await Promise.all([
                    api.get('/complaints/my'),
                    api.get('/departments')
                ]);
                setComplaints(complaintsRes.data);
                setDepartments(departmentsRes.data);
            } catch (err) {
                console.error('Dashboard data fetch error:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setCurrentPage(1);
        }, 300);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    const pendingCount = complaints.filter((c) => ['NEW', 'NEEDS_REVIEW'].includes(c.status)).length;
    const inProgressCount = complaints.filter((c) => ['ASSIGNED', 'IN_PROGRESS', 'REOPENED', 'OVERDUE', 'ESCALATED'].includes(c.status)).length;
    const resolvedCount = complaints.filter((c) => c.status === 'RESOLVED').length;

    const filteredComplaints = complaints.filter((c) => {
        if (!c) return false;
        const q = debouncedSearch.toLowerCase().trim();
        const matchesSearch =
            c.ticketId?.toLowerCase().includes(q) ||
            c.title?.toLowerCase().includes(q) ||
            c.category?.toLowerCase().includes(q) ||
            c.description?.toLowerCase().includes(q);
        const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
        const matchesCategory = categoryFilter === 'All' || c.category === categoryFilter;
        return (q ? matchesSearch : true) && matchesStatus && matchesCategory;
    });

    const totalPages = Math.ceil(filteredComplaints.length / itemsPerPage);
    const currentItems = filteredComplaints.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const hasActiveFilters = Boolean(searchTerm.trim() || statusFilter !== 'All' || categoryFilter !== 'All');
    const clearFilters = () => {
        setSearchTerm('');
        setDebouncedSearch('');
        setStatusFilter('All');
        setCategoryFilter('All');
        setCurrentPage(1);
    };

    if (loading) return <DashboardSkeleton cards={4} rows={5} />;

    return (
        <main className="flex-1 bg-slate-50 py-8 pb-16">
            <div className="container mx-auto px-4 sm:px-6 max-w-7xl space-y-8">
                {/* Header & Main Actions */}
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-snug">
                            {t('dashboard.welcome')}, {user?.name}
                        </h1>
                        <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                            {t('dashboard.manage_grievances')}
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                        <Link
                            to="/track"
                            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-800 font-semibold text-sm hover:bg-slate-50 transition-colors inline-flex items-center justify-center gap-2"
                        >
                            <Search size={18} aria-hidden="true" />
                            <span>{t('dashboard.track_complaint')}</span>
                        </Link>
                        <Link
                            to="/submit"
                            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-semibold text-sm hover:bg-[#1D4ED8] transition-colors inline-flex items-center justify-center gap-2"
                        >
                            <Plus size={18} aria-hidden="true" />
                            <span>{t('dashboard.submit_new_btn', 'Submit new complaint')}</span>
                        </Link>
                    </div>
                </div>

                {/* 4 Summary Cards: Total, Pending (amber), In progress (blue), Resolved (green) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    <SummaryCard label={t('dashboard.metrics.total')} value={complaints.length} color="blue" icon={<ClipboardList size={22} />} />
                    <SummaryCard label={t('dashboard.metrics.pending', 'Pending')} value={pendingCount} color="amber" icon={<Clock size={22} />} />
                    <SummaryCard label={t('dashboard.metrics.in_progress')} value={inProgressCount} color="blue" icon={<Activity size={22} />} />
                    <SummaryCard label={t('dashboard.metrics.resolved')} value={resolvedCount} color="green" icon={<CheckCircle2 size={22} />} />
                </div>

                {/* Filters Row */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row gap-3 lg:items-center">
                    <div className="flex-1 relative flex items-center">
                        <Search className="absolute left-3.5 text-slate-400 pointer-events-none" size={18} aria-hidden="true" />
                        <input
                            type="text"
                            aria-label={t('dashboard.search')}
                            placeholder={t('dashboard.search')}
                            className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 outline-none transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm('')}
                                aria-label={t('common.actions.clear_filters', 'Clear')}
                                className="absolute right-1.5 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <select
                            aria-label={t('dashboard.filters.all_statuses')}
                            className="min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 font-medium focus:bg-white focus:border-[#1D4ED8] outline-none"
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                        >
                            <option value="All">{t('dashboard.filters.all_statuses')}</option>
                            <option value="NEW">{t('status.pending')}</option>
                            <option value="ASSIGNED">{t('status.assigned', 'Assigned')}</option>
                            <option value="IN_PROGRESS">{t('status.in_progress')}</option>
                            <option value="REOPENED">{t('status.reopened', 'Reopened')}</option>
                            <option value="OVERDUE">{t('status.overdue', 'Overdue')}</option>
                            <option value="ESCALATED">{t('status.escalated', 'Escalated')}</option>
                            <option value="RESOLVED">{t('status.resolved')}</option>
                        </select>

                        <select
                            aria-label={t('dashboard.filters.all_departments')}
                            className="min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 font-medium focus:bg-white focus:border-[#1D4ED8] outline-none"
                            value={categoryFilter}
                            onChange={(e) => {
                                setCategoryFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                        >
                            <option value="All">{t('dashboard.filters.all_departments')}</option>
                            {departments.map((d) => (
                                <option key={d._id} value={d.departmentName}>{d.departmentName}</option>
                            ))}
                        </select>

                        <span className="text-xs font-semibold text-slate-600 whitespace-nowrap px-1">
                            {t(filteredComplaints.length === 1 ? 'dashboard.results_found' : 'dashboard.results_found_plural', {
                                count: filteredComplaints.length
                            })}
                        </span>
                    </div>
                </div>

                {/* Complaints List / Table */}
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="tricolor-bar" aria-hidden="true" />
                    <div className="px-5 sm:px-6 py-3.5 border-b border-slate-200 flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-900">
                            {t('dashboard.recent_title', 'Recent Complaints')}
                        </h2>
                    </div>
                    <div className="hidden lg:grid grid-cols-12 bg-slate-50 border-b border-slate-200 px-6 py-3 text-xs font-bold text-slate-600 uppercase tracking-wider">
                        <div className="col-span-2">{t('dashboard.table.ticket_id')}</div>
                        <div className="col-span-4">{t('dashboard.table.subject')}</div>
                        <div className="col-span-2">{t('dashboard.table.priority')}</div>
                        <div className="col-span-2">{t('dashboard.table.status')}</div>
                        <div className="col-span-2 text-right">{t('dashboard.table.actions')}</div>
                    </div>

                    <div className="divide-y divide-slate-100">
                        {currentItems.length > 0 ? (
                            currentItems.map((c) => (
                                <div
                                    key={c._id}
                                    className="lg:grid lg:grid-cols-12 items-center gap-4 px-5 sm:px-6 py-4 sm:py-5 hover:bg-slate-50/70 transition-colors"
                                >
                                    <div className="col-span-2 flex items-center justify-between lg:block mb-2 lg:mb-0">
                                        <span className="font-mono text-xs font-bold text-[#1E3A8A] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
                                            #{c.ticketId}
                                        </span>
                                        <span className="text-xs text-slate-500 font-medium lg:hidden">
                                            {new Date(c.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>

                                    <div className="col-span-4 mb-3 lg:mb-0 min-w-0">
                                        <h2 className="text-sm sm:text-base font-bold text-slate-900 line-clamp-1">{c.title}</h2>
                                        <p className="text-xs font-medium text-slate-600 flex items-center gap-1.5 mt-1">
                                            <Building2 size={13} className="text-slate-400 shrink-0" aria-hidden="true" />
                                            <span className="truncate">{c.category}</span>
                                        </p>
                                    </div>

                                    <div className="col-span-4 lg:col-span-4 flex flex-wrap items-center gap-2 mb-3 lg:mb-0 lg:grid lg:grid-cols-2">
                                        <div>
                                            <PriorityBadge priority={c.priorityLevel || c.priority} />
                                        </div>
                                        <div>
                                            <StatusBadge status={c.status} />
                                        </div>
                                    </div>

                                    <div className="col-span-2 flex justify-end">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => navigate('/track', { state: { prefill: c.ticketId } })}
                                            className="w-full sm:w-auto"
                                        >
                                            <span>{t('dashboard.view_details')}</span>
                                            <ArrowRight size={14} aria-hidden="true" />
                                        </Button>
                                    </div>
                                </div>
                            ))
                        ) : complaints.length === 0 ? (
                            <EmptyState
                                icon={<ClipboardList size={28} />}
                                title={t('dashboard.empty_title', 'No grievances filed yet')}
                                description={t('dashboard.empty_desc', 'File your first grievance to receive a tracking ID and real-time status updates.')}
                                action={
                                    <Link
                                        to="/submit"
                                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-semibold text-sm hover:bg-[#1D4ED8] transition-colors inline-flex items-center gap-2"
                                    >
                                        <Plus size={18} aria-hidden="true" />
                                        {t('dashboard.file_complaint')}
                                    </Link>
                                }
                            />
                        ) : (
                            <EmptyState
                                icon={<Search size={28} />}
                                title={t('dashboard.no_matching')}
                                description={t('dashboard.no_matching_desc')}
                                action={
                                    hasActiveFilters && (
                                        <Button variant="secondary" onClick={clearFilters}>
                                            {t('common.actions.clear_filters', 'Clear Filters')}
                                        </Button>
                                    )
                                }
                            />
                        )}
                    </div>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-sm">
                        <p className="text-xs font-semibold text-slate-600">
                            {t('dashboard.showing_of', {
                                shown: currentItems.length,
                                total: filteredComplaints.length,
                                defaultValue: `Showing ${currentItems.length} of ${filteredComplaints.length} records`
                            })}
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="secondary"
                                size="sm"
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage((p) => p - 1)}
                            >
                                {t('dashboard.previous', 'Previous')}
                            </Button>
                            <span className="text-xs font-bold text-slate-800 px-3 tabular-nums">
                                {currentPage} / {totalPages}
                            </span>
                            <Button
                                variant="secondary"
                                size="sm"
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage((p) => p + 1)}
                            >
                                {t('dashboard.next', 'Next')}
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
};

export default CitizenDashboard;
