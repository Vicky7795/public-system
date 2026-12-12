import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import {
    Clock, CheckCircle2, MapPin, Camera, Users, Activity,
    ChevronRight, Search, FileText, Navigation, X,
    ExternalLink, Maximize2, Zap
} from 'lucide-react';
import SummaryCard from '../components/SummaryCard';
import socket from '../utils/socket';
import { Button, Modal, StatusBadge, PriorityBadge, EmptyState, DashboardSkeleton } from '../components/ui';

const OfficerDashboard = () => {
    const [view, setView] = useState('mine'); // 'mine' or 'pool'
    const [complaints, setComplaints] = useState([]);
    const [pool, setPool] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState('');
    const [stats, setStats] = useState({ total: 0, overdue: 0, inProgress: 0, resolved: 0, poolCount: 0 });
    const [selectedId, setSelectedId] = useState(null);
    const [modal, setModal] = useState(null);
    const [progressInput, setProgressInput] = useState({ progress: 0, note: '' });
    const [resolveInput, setResolveInput] = useState({ resolutionNote: '', proofImage: '' });
    const [directResolveInput, setDirectResolveInput] = useState({ resolutionNote: '', proofImage: '' });
    const [selectedComplaint, setSelectedComplaint] = useState(null);
    const [isZoomed, setIsZoomed] = useState(false);
    const [showOriginal, setShowOriginal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [priorityFilter, setPriorityFilter] = useState('All');
    const [submitting, setSubmitting] = useState(false);

    let user = null;
    try { user = JSON.parse(localStorage.getItem('user')); } catch { user = null; }
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem('token');
        let currentRole = null;
        try { currentRole = JSON.parse(localStorage.getItem('user'))?.role; } catch { currentRole = null; }
        if (!token || currentRole !== 'Officer') {
            navigate('/officer/login', { replace: true });
        }
    }, [navigate]);

    const fetchData = useCallback(async () => {
        try {
            setFetchError('');
            const res = await api.get('/complaints/officer/complaints');

            const myId = user?._id || user?.id;
            const assigned = res.data.filter((c) => c.assignedOfficerId?._id === myId || c.assignedOfficerId === myId);
            const unassigned = res.data.filter((c) => !c.assignedOfficerId);

            setComplaints(assigned);
            setPool(unassigned);

            const now = new Date();
            setStats({
                total: assigned.length,
                overdue: assigned.filter((c) => !['RESOLVED'].includes(c.status) && new Date(c.slaDeadline) < now).length,
                inProgress: assigned.filter((c) => ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED'].includes(c.status)).length,
                resolved: assigned.filter((c) => ['RESOLVED'].includes(c.status)).length,
                poolCount: unassigned.length
            });
        } catch (err) {
            setFetchError(err.response?.data?.message || 'Could not sync with central server.');
        } finally {
            setLoading(false);
        }
    }, [user?._id, user?.id]);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 60000);
        return () => clearInterval(interval);
    }, [fetchData]);

    useEffect(() => {
        if (!user?.department) return;

        socket.connect();

        socket.on('new_complaint', (data) => {
            if (data.department === user.department) {
                setPool((prev) => [data, ...prev]);
                setStats((s) => ({ ...s, poolCount: s.poolCount + 1 }));
            }
        });

        socket.on('status_update', () => {
            fetchData();
        });

        return () => {
            socket.off('new_complaint');
            socket.off('status_update');
            socket.disconnect();
        };
    }, [user?.department, fetchData]);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(searchTerm), 300);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    const handleAccept = async (id) => {
        try {
            await api.patch(`/complaints/${id}/accept`);
            await fetchData();
            setView('mine');
        } catch (err) {
            if (err?.response?.status === 404) {
                setFetchError('This complaint no longer exists. Refreshing list...');
                await fetchData();
                setTimeout(() => setFetchError(''), 3000);
            } else {
                setFetchError('Assignment failed. Please try again.');
            }
        }
    };

    const handleUpdateProgress = async () => {
        setSubmitting(true);
        try {
            await api.patch(`/complaints/${selectedId}/progress`, progressInput);
            setModal(null);
            fetchData();
        } catch {
            setFetchError('Update failed.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleResolve = async () => {
        if (!resolveInput.proofImage || !resolveInput.resolutionNote) {
            setFetchError('Resolution note and proof image are required for closure.');
            return;
        }
        setSubmitting(true);
        try {
            await api.patch(`/complaints/${selectedId}/resolve`, resolveInput);
            setModal(null);
            fetchData();
        } catch {
            setFetchError('Closure failed.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDirectResolve = async () => {
        if (!directResolveInput.resolutionNote || !directResolveInput.proofImage) {
            setFetchError('Resolution note and proof image are required for instant closure.');
            return;
        }
        setSubmitting(true);
        try {
            await api.patch(`/complaints/${selectedId}/accept-and-resolve`, directResolveInput);
            setModal(null);
            setDirectResolveInput({ resolutionNote: '', proofImage: '' });
            await fetchData();
        } catch {
            setFetchError('Resolution failed.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleFileChange = (e, target) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onloadend = () => {
            if (target === 'resolve') setResolveInput({ ...resolveInput, proofImage: reader.result });
            if (target === 'direct') setDirectResolveInput({ ...directResolveInput, proofImage: reader.result });
        };
        reader.readAsDataURL(file);
    };

    const getTimeLeft = (deadline) => {
        if (!deadline) return { text: 'No SLA', classes: 'text-slate-500 bg-slate-100 border-slate-200' };
        const diff = new Date(deadline) - new Date();
        if (diff < 0) return { text: 'OVERDUE', classes: 'text-red-800 bg-red-50 border-red-200 font-bold' };
        const hours = Math.floor(diff / (1000 * 60 * 60));
        if (hours < 24) return { text: `${hours}h left`, classes: 'text-amber-800 bg-amber-50 border-amber-200 font-semibold' };
        return { text: `${Math.floor(hours / 24)}d left`, classes: 'text-slate-700 bg-slate-100 border-slate-200 font-medium' };
    };

    if (loading) return <DashboardSkeleton cards={4} rows={5} />;

    const baseList = view === 'mine' ? complaints : pool;
    const activeList = baseList.filter((c) => {
        const q = debouncedSearch.toLowerCase().trim();
        const matchesSearch =
            !q ||
            c.ticketId?.toLowerCase().includes(q) ||
            c.title?.toLowerCase().includes(q) ||
            c.status?.toLowerCase().includes(q) ||
            c.category?.toLowerCase().includes(q);
        const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
        const prio = (c.priorityLevel || c.priority || 'Medium').toLowerCase();
        const matchesPriority = priorityFilter === 'All' || prio === priorityFilter.toLowerCase();
        return matchesSearch && matchesStatus && matchesPriority;
    });

    return (
        <main className="flex-1 bg-slate-50 py-8 pb-16">
            <div className="container mx-auto px-4 sm:px-6 max-w-7xl space-y-8">
                {/* Header & View Switcher */}
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-5">
                    <div>
                        <p className="text-xs font-bold text-[#1E3A8A] uppercase tracking-wider mb-1">
                            Field Management System
                        </p>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-snug">
                            Welcome, {user?.name}
                        </h1>
                        <p className="text-sm text-slate-600 mt-1">
                            Departmental Grievance Operations &amp; SLA Queue
                        </p>
                    </div>

                    <div role="tablist" aria-label="Case queue view" className="flex bg-white border border-slate-200 p-1.5 rounded-xl shadow-sm w-full lg:w-auto">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={view === 'mine'}
                            onClick={() => setView('mine')}
                            className={`flex-1 lg:flex-none min-h-[44px] px-5 py-2 rounded-lg text-xs font-bold transition-colors ${
                                view === 'mine' ? 'bg-[#1E3A8A] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Assigned ({stats.total})
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={view === 'pool'}
                            onClick={() => setView('pool')}
                            className={`flex-1 lg:flex-none min-h-[44px] px-5 py-2 rounded-lg text-xs font-bold transition-colors ${
                                view === 'pool' ? 'bg-[#1E3A8A] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Intake Pool ({stats.poolCount})
                        </button>
                    </div>
                </div>

                {/* Summary Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    <SummaryCard label="Assigned Cases" value={stats.total} color="blue" icon={<FileText size={22} />} />
                    <SummaryCard label="Regional Pool" value={stats.poolCount} color="purple" icon={<Users size={22} />} />
                    <SummaryCard label="Active / In Progress" value={stats.inProgress} color="orange" icon={<Activity size={22} />} helper={`${stats.overdue} overdue`} />
                    <SummaryCard label="Resolved" value={stats.resolved} color="green" icon={<CheckCircle2 size={22} />} />
                </div>

                {/* Search & Filters */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row gap-3 lg:items-center">
                    <div className="flex-1 relative flex items-center">
                        <Search className="absolute left-3.5 text-slate-400 pointer-events-none" size={18} aria-hidden="true" />
                        <input
                            type="text"
                            aria-label="Search grievances"
                            placeholder="Search by Ticket ID, title, status, or category..."
                            className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 outline-none"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                aria-label="Clear search"
                                onClick={() => setSearchTerm('')}
                                className="absolute right-1.5 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <select
                            aria-label="Filter by status"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 outline-none focus:border-[#1D4ED8]"
                        >
                            <option value="All">All Statuses</option>
                            <option value="NEW">Pending</option>
                            <option value="ASSIGNED">Assigned</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="OVERDUE">Overdue</option>
                            <option value="ESCALATED">Escalated</option>
                            <option value="RESOLVED">Resolved</option>
                        </select>

                        <select
                            aria-label="Filter by priority"
                            value={priorityFilter}
                            onChange={(e) => setPriorityFilter(e.target.value)}
                            className="min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 outline-none focus:border-[#1D4ED8]"
                        >
                            <option value="All">All Priorities</option>
                            <option value="High">High Priority</option>
                            <option value="Medium">Medium Priority</option>
                            <option value="Low">Low Priority</option>
                        </select>
                    </div>
                </div>

                {fetchError && (
                    <div role="alert" className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm font-semibold text-red-800">
                        {fetchError}
                    </div>
                )}

                {/* Task List */}
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                    <div className="bg-slate-50 border-b border-slate-200 px-5 sm:px-6 py-4 flex items-center justify-between gap-2">
                        <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                            {view === 'mine' ? 'Assigned Operations' : 'Unassigned Citizen Grievances'} ({activeList.length})
                        </h2>
                    </div>

                    <div className="divide-y divide-slate-100">
                        {activeList.length > 0 ? (
                            activeList.map((c) => {
                                const sla = getTimeLeft(c.slaDeadline);
                                return (
                                    <div key={c._id} className="lg:grid lg:grid-cols-12 items-center gap-4 px-5 sm:px-6 py-5 hover:bg-slate-50/60 transition-colors">
                                        {/* ID, Priority & Status */}
                                        <div className="col-span-2 mb-3 lg:mb-0 flex flex-wrap lg:flex-col items-center lg:items-start gap-2">
                                            <span className="font-mono text-xs font-bold text-[#1E3A8A] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
                                                #{c.ticketId}
                                            </span>
                                            <PriorityBadge priority={c.priorityLevel || c.priority} />
                                            <StatusBadge status={c.status} />
                                        </div>

                                        {/* Title & Briefing */}
                                        <div className="col-span-5 mb-4 lg:mb-0 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap mb-1">
                                                <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate" title={c.title}>
                                                    {c.title}
                                                </h3>
                                                {c.language && c.language !== 'en' && (
                                                    <span className="text-[11px] font-semibold text-violet-800 bg-violet-50 px-2 py-0.5 rounded-full border border-violet-200">
                                                        Translated
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed mb-2">
                                                {c.description}
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedComplaint(c);
                                                    setIsZoomed(false);
                                                    setShowOriginal(false);
                                                    setModal('detail');
                                                }}
                                                className="min-h-[36px] inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                                            >
                                                View Full Details <ChevronRight size={14} aria-hidden="true" />
                                            </button>
                                        </div>

                                        {/* Location & SLA */}
                                        <div className="col-span-3 mb-4 lg:mb-0 space-y-2">
                                            <div className="flex items-start gap-2 text-xs text-slate-700">
                                                <MapPin size={15} className="text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                                                <span className="line-clamp-2 font-medium" title={c.location?.address}>
                                                    {c.location?.address || 'Location not provided'}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Clock size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                                                <span className={`text-xs px-2.5 py-0.5 rounded-full border ${sla.classes}`}>
                                                    {sla.text}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="col-span-2 flex flex-col gap-2">
                                            {view === 'pool' ? (
                                                <>
                                                    <Button size="sm" onClick={() => handleAccept(c._id)} className="w-full">
                                                        Accept Case
                                                    </Button>
                                                    <Button
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={() => {
                                                            setSelectedId(c._id);
                                                            setSelectedComplaint(c);
                                                            setModal('directResolve');
                                                        }}
                                                        className="w-full text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                                                    >
                                                        Direct Resolve
                                                    </Button>
                                                </>
                                            ) : (
                                                <>
                                                    {(c.status === 'NEW' || c.status === 'REOPENED') && (
                                                        <Button size="sm" onClick={() => handleAccept(c._id)} className="w-full">
                                                            Start Operation
                                                        </Button>
                                                    )}
                                                    {(c.status === 'IN_PROGRESS' || c.status === 'ASSIGNED' || c.status === 'ESCALATED' || c.status === 'OVERDUE') && (
                                                        <>
                                                            <div className="space-y-1">
                                                                <div className="flex justify-between text-xs font-semibold text-slate-600">
                                                                    <span>Progress</span>
                                                                    <span>{c.progress || 0}%</span>
                                                                </div>
                                                                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                                                    <div className="h-full bg-[#1E3A8A] transition-all duration-300" style={{ width: `${c.progress || 0}%` }} />
                                                                </div>
                                                            </div>
                                                            <Button
                                                                variant="secondary"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setSelectedId(c._id);
                                                                    setSelectedComplaint(c);
                                                                    setModal('progress');
                                                                    setProgressInput({ progress: c.progress || 0, note: '' });
                                                                }}
                                                                className="w-full"
                                                            >
                                                                Update Progress
                                                            </Button>
                                                            <Button
                                                                variant="success"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setSelectedId(c._id);
                                                                    setSelectedComplaint(c);
                                                                    setModal('resolve');
                                                                }}
                                                                className="w-full"
                                                            >
                                                                Mark Resolved
                                                            </Button>
                                                        </>
                                                    )}
                                                    {c.status === 'RESOLVED' && (
                                                        <div className="w-full min-h-[40px] flex items-center justify-center bg-emerald-50 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-200">
                                                            Closed
                                                        </div>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <EmptyState
                                icon={<Search size={28} />}
                                title="No matching cases"
                                description="No grievances match your current search or filter criteria."
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* Unified Modal */}
            <Modal
                open={Boolean(modal)}
                onClose={() => setModal(null)}
                maxWidth={modal === 'detail' ? 'max-w-3xl' : 'max-w-lg'}
                title={
                    modal === 'progress'
                        ? 'Update Operational Progress'
                        : modal === 'detail'
                            ? 'Grievance Operational Report'
                            : 'Incident Closure Certification'
                }
                subtitle={selectedComplaint ? `Ticket #${selectedComplaint.ticketId}` : ''}
                footer={
                    modal === 'detail' ? null : (
                        <>
                            <Button variant="secondary" onClick={() => setModal(null)}>
                                Cancel
                            </Button>
                            <Button
                                variant={modal?.includes('resolve') || modal === 'directResolve' ? 'success' : 'primary'}
                                loading={submitting}
                                onClick={
                                    modal === 'progress'
                                        ? handleUpdateProgress
                                        : modal === 'resolve'
                                            ? handleResolve
                                            : handleDirectResolve
                                }
                            >
                                Confirm &amp; Save
                            </Button>
                        </>
                    )
                }
            >
                {modal === 'detail' && selectedComplaint && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <div>
                                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Subject</p>
                                    <h4 className="text-lg font-bold text-slate-900 leading-snug">{selectedComplaint.title}</h4>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <span className="bg-blue-50 text-[#1E3A8A] border border-blue-200 px-3 py-1 rounded-full text-xs font-semibold">
                                        {selectedComplaint.category}
                                    </span>
                                    <PriorityBadge priority={selectedComplaint.priorityLevel || selectedComplaint.priority} />
                                    <StatusBadge status={selectedComplaint.status} />
                                </div>
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Description</p>
                                        {selectedComplaint.language && selectedComplaint.language !== 'en' && (
                                            <button
                                                type="button"
                                                onClick={() => setShowOriginal(!showOriginal)}
                                                className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                                            >
                                                {showOriginal ? 'View English Translation' : 'View Original Text'}
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200 whitespace-pre-wrap">
                                        {showOriginal && selectedComplaint.originalText ? selectedComplaint.originalText : selectedComplaint.description}
                                    </p>
                                </div>
                            </div>

                            <div>
                                {selectedComplaint.imageData ? (
                                    <div>
                                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Visual Evidence</p>
                                        <button
                                            type="button"
                                            onClick={() => setIsZoomed(!isZoomed)}
                                            className="relative group w-full text-left rounded-xl overflow-hidden border border-slate-200"
                                        >
                                            <img
                                                src={selectedComplaint.imageData}
                                                alt="Complaint evidence"
                                                className={`w-full ${isZoomed ? 'object-contain max-h-96' : 'h-48 object-cover'}`}
                                            />
                                            {!isZoomed && (
                                                <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                                    <Maximize2 size={24} className="text-white" />
                                                </div>
                                            )}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="h-48 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-500 gap-2">
                                        <Camera size={28} />
                                        <span className="text-xs font-semibold">No Photo Attached</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="bg-slate-900 text-white p-5 rounded-2xl relative overflow-hidden">
                            <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
                                <div className="space-y-2 flex-1">
                                    <div className="flex items-center gap-2 text-blue-300 text-xs font-semibold uppercase tracking-wider">
                                        <MapPin size={15} /> Target Location
                                    </div>
                                    <p className="text-sm font-semibold leading-relaxed">{selectedComplaint.location?.address}</p>
                                    {selectedComplaint.location?.landmark && (
                                        <div className="inline-flex items-center gap-1.5 bg-blue-500/20 px-3 py-1 rounded-lg border border-blue-400/30 text-xs text-blue-100">
                                            <Zap size={13} className="text-amber-300" /> Landmark: {selectedComplaint.location.landmark}
                                        </div>
                                    )}
                                    <div className="flex gap-4 text-xs font-mono text-blue-200">
                                        <span>LAT: {selectedComplaint.location?.lat?.toFixed(6)}</span>
                                        <span>LNG: {selectedComplaint.location?.lng?.toFixed(6)}</span>
                                    </div>
                                </div>
                                <a
                                    href={`https://www.google.com/maps?q=${selectedComplaint.location?.lat},${selectedComplaint.location?.lng}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="min-h-[44px] bg-white text-slate-900 px-5 py-2.5 rounded-xl font-semibold text-xs inline-flex items-center justify-center gap-2 hover:bg-blue-50 transition-colors whitespace-nowrap"
                                >
                                    <ExternalLink size={15} /> Open in Maps
                                </a>
                            </div>
                        </div>

                        <div className="pt-2">
                            {['NEW', 'REOPENED', 'Pending', 'Reopened'].includes(selectedComplaint.status) ? (
                                <Button
                                    onClick={() => {
                                        handleAccept(selectedComplaint._id);
                                        setModal(null);
                                    }}
                                    className="w-full"
                                    size="lg"
                                >
                                    Accept &amp; Start Operation
                                </Button>
                            ) : ['IN_PROGRESS', 'ASSIGNED', 'OVERDUE', 'ESCALATED'].includes(selectedComplaint.status) ? (
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <Button
                                        variant="secondary"
                                        onClick={() => {
                                            setSelectedId(selectedComplaint._id);
                                            setProgressInput({ progress: selectedComplaint.progress || 0, note: '' });
                                            setModal('progress');
                                        }}
                                        className="flex-1"
                                    >
                                        Update Log
                                    </Button>
                                    <Button
                                        variant="success"
                                        onClick={() => {
                                            setSelectedId(selectedComplaint._id);
                                            setModal('resolve');
                                        }}
                                        className="flex-1"
                                    >
                                        Mark Resolved
                                    </Button>
                                </div>
                            ) : (
                                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-center">
                                    <p className="text-emerald-800 font-semibold text-sm">Operation Successfully Concluded</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {modal === 'progress' && (
                    <div className="space-y-5">
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                            <div className="flex justify-between text-xs font-bold text-slate-700 mb-3">
                                <span>Completion Progress</span>
                                <span className="text-[#1E3A8A]">{progressInput.progress}%</span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max="100"
                                aria-label="Progress percentage"
                                value={progressInput.progress}
                                onChange={(e) => setProgressInput({ ...progressInput, progress: Number(e.target.value) })}
                                className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer accent-[#1E3A8A]"
                            />
                        </div>
                        <div>
                            <label htmlFor="progress-note" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Field Observation Note
                            </label>
                            <textarea
                                id="progress-note"
                                rows={4}
                                value={progressInput.note}
                                onChange={(e) => setProgressInput({ ...progressInput, note: e.target.value })}
                                placeholder="Document current field situation..."
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#1D4ED8] outline-none text-sm"
                            />
                        </div>
                    </div>
                )}

                {(modal === 'resolve' || modal === 'directResolve') && (
                    <div className="space-y-5">
                        <div>
                            <label htmlFor="resolve-note" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Resolution Brief <span className="text-red-600">*</span>
                            </label>
                            <textarea
                                id="resolve-note"
                                rows={3}
                                value={modal === 'resolve' ? resolveInput.resolutionNote : directResolveInput.resolutionNote}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    if (modal === 'resolve') setResolveInput({ ...resolveInput, resolutionNote: val });
                                    else setDirectResolveInput({ ...directResolveInput, resolutionNote: val });
                                }}
                                placeholder="Explain how the issue was resolved..."
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#15803D] outline-none text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-2">
                                Field Proof Photo <span className="text-red-600">*</span>
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleFileChange(e, modal === 'resolve' ? 'resolve' : 'direct')}
                                className="hidden"
                                id="proof-upload"
                            />
                            <label
                                htmlFor="proof-upload"
                                className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 h-40 rounded-2xl cursor-pointer hover:border-[#15803D] hover:bg-emerald-50/40 transition-colors overflow-hidden bg-slate-50"
                            >
                                {(modal === 'resolve' ? resolveInput.proofImage : directResolveInput.proofImage) ? (
                                    <img
                                        src={modal === 'resolve' ? resolveInput.proofImage : directResolveInput.proofImage}
                                        alt="Resolution proof preview"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <>
                                        <Camera size={28} className="text-slate-400" />
                                        <span className="text-xs font-semibold text-slate-600">Upload Resolution Proof Photo</span>
                                    </>
                                )}
                            </label>
                        </div>
                    </div>
                )}
            </Modal>
        </main>
    );
};

export default OfficerDashboard;
