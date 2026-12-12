import React, { useState } from 'react';
import {
    Edit2, Trash2, Clock, Activity, ArrowRight, Users, AlertTriangle,
    MoreVertical, UserPlus, BarChart2, EyeOff, FileDown, X,
    CheckCircle2, Loader2
} from 'lucide-react';
import api from '../../utils/api';

const DEPT_COLORS = ['#1E3A8A', '#6D28D9', '#15803D', '#B45309', '#B91C1C', '#0E7490', '#7E22CE', '#047857'];

const StatPill = ({ label, value, highlight }) => (
    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
        <p className="text-xs font-semibold text-slate-500 mb-0.5">{label}</p>
        <p className={`text-sm font-bold ${highlight ? 'text-[#1E3A8A]' : 'text-slate-900'}`}>{value}</p>
    </div>
);

const DeptCard = ({ dep, colorIndex, onEdit, onDelete, allOfficers = [], onRefresh, addToast }) => {
    const color = DEPT_COLORS[colorIndex % DEPT_COLORS.length];
    const perf = dep.slaPerformance ?? 100;
    const deptOfficers = allOfficers.filter((o) => o.departmentId?._id === dep._id || o.departmentId === dep._id);
    const activeOfficers = deptOfficers.filter((o) => o.status === 'Active');
    const isLowPerf = perf < 50;

    const [showQuickMenu, setShowQuickMenu] = useState(false);
    const [showOfficers, setShowOfficers] = useState(false);
    const [showAssign, setShowAssign] = useState(false);
    const [showAnalytics, setShowAnalytics] = useState(false);
    const [showConfirmDelete, setShowConfirmDelete] = useState(false);
    const [assignId, setAssignId] = useState('');
    const [actionLoading, setActionLoading] = useState(false);

    const resolved = dep.resolved ?? 0;
    const pending = dep.pending ?? 0;
    const total = dep.totalComplaints ?? 0;

    const handleDelete = async () => {
        setActionLoading(true);
        try {
            await api.delete(`/departments/${dep._id}`);
            addToast?.(`${dep.departmentName} decommissioned`, 'success');
            onDelete?.();
            setShowConfirmDelete(false);
            onRefresh?.();
        } catch (err) {
            addToast?.(err.response?.data?.message || 'Delete failed.', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleAssign = async () => {
        if (!assignId) return;
        setActionLoading(true);
        try {
            await api.patch(`/auth/officers/${assignId}`, { departmentId: dep._id });
            addToast?.('Officer assigned successfully', 'success');
            setShowAssign(false);
            setAssignId('');
            onRefresh?.();
        } catch (err) {
            addToast?.(err.response?.data?.message || 'Assignment failed.', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDisable = () => {
        setShowQuickMenu(false);
        addToast?.('Department suspension feature coming soon.', 'info');
    };

    const handleExport = () => {
        setShowQuickMenu(false);
        const csv = [
            'Metric,Value',
            `Department,${dep.departmentName}`,
            `Total Complaints,${total}`,
            `Resolved,${resolved}`,
            `Pending,${pending}`,
            `Efficiency,${perf}%`,
            `SLA Hours,${dep.slaHours}h`,
            `Active Officers,${activeOfficers.length}`,
        ].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${dep.departmentName}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        addToast?.('Export downloaded', 'success');
    };

    if (showAnalytics) {
        return (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                <div className="h-1.5 w-full" style={{ backgroundColor: color }} />
                <div className="p-5 flex-1 space-y-5">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Detailed Analytics</p>
                            <h3 className="text-base font-bold text-slate-900 mt-0.5">{dep.departmentName}</h3>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowAnalytics(false)}
                            aria-label="Close analytics view"
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-slate-100 rounded-xl text-slate-500"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                        <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
                            <p className="text-lg font-extrabold text-[#1E3A8A]">{total}</p>
                            <p className="text-xs font-semibold text-slate-600">Total</p>
                        </div>
                        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
                            <p className="text-lg font-extrabold text-[#15803D]">{resolved}</p>
                            <p className="text-xs font-semibold text-slate-600">Resolved</p>
                        </div>
                        <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 text-center">
                            <p className="text-lg font-extrabold text-[#B45309]">{pending}</p>
                            <p className="text-xs font-semibold text-slate-600">Pending</p>
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between text-xs font-semibold mb-1.5">
                            <span className="text-slate-600">SLA Efficiency</span>
                            <span style={{ color: perf >= 80 ? '#15803D' : perf >= 50 ? '#B45309' : '#B91C1C' }}>{perf}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div
                                className="h-full rounded-full transition-all duration-700"
                                style={{ width: `${perf}%`, backgroundColor: perf >= 80 ? '#15803D' : perf >= 50 ? '#D97706' : '#B91C1C' }}
                            />
                        </div>
                    </div>

                    <div>
                        <p className="text-xs font-semibold text-slate-600 mb-2">Officers ({deptOfficers.length})</p>
                        {deptOfficers.length === 0 ? (
                            <p className="text-xs text-slate-500 text-center py-3 bg-slate-50 rounded-xl">No officers assigned</p>
                        ) : (
                            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                                {deptOfficers.map((o) => (
                                    <div key={o._id} className="flex items-center justify-between text-xs bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
                                        <span className="font-semibold text-slate-800 truncate">{o.name}</span>
                                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${o.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                                            {o.status || 'Active'}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex gap-2.5 pt-1">
                        <button
                            type="button"
                            onClick={handleExport}
                            className="flex-1 min-h-[44px] py-2 bg-slate-900 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-slate-800 transition-colors"
                        >
                            <FileDown size={14} /> Export CSV
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setShowAnalytics(false);
                                onEdit?.();
                            }}
                            className="flex-1 min-h-[44px] py-2 border border-slate-300 text-slate-800 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-slate-50 transition-colors"
                        >
                            <Edit2 size={14} /> Edit Dept
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col relative">
            <div className="h-1.5 w-full" style={{ backgroundColor: color }} />

            <div className="p-5 flex-1">
                <div className="flex justify-between items-start gap-2 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0" aria-hidden="true">
                        <Activity size={20} />
                    </div>
                    <div className="flex gap-1 items-center relative">
                        <button
                            type="button"
                            onClick={onEdit}
                            title="Edit Department"
                            aria-label={`Edit ${dep.departmentName}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-[#1D4ED8] hover:bg-blue-50 rounded-xl transition-colors"
                        >
                            <Edit2 size={15} />
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowConfirmDelete(true)}
                            title="Delete Department"
                            aria-label={`Delete ${dep.departmentName}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors"
                        >
                            <Trash2 size={15} />
                        </button>
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setShowQuickMenu((p) => !p)}
                                title="More Actions"
                                aria-label={`More actions for ${dep.departmentName}`}
                                aria-expanded={showQuickMenu}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
                            >
                                <MoreVertical size={15} />
                            </button>
                            {showQuickMenu && (
                                <div className="absolute right-0 top-11 z-30 w-48 bg-white border border-slate-200 rounded-xl shadow-xl py-1">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowQuickMenu(false);
                                            setShowAnalytics(true);
                                        }}
                                        className="w-full min-h-[40px] text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 flex items-center gap-2"
                                    >
                                        <BarChart2 size={14} className="text-[#1D4ED8]" /> Detailed Analytics
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowQuickMenu(false);
                                            setShowOfficers((p) => !p);
                                        }}
                                        className="w-full min-h-[40px] text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                    >
                                        <Users size={14} className="text-violet-700" /> View Officers
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowQuickMenu(false);
                                            setShowAssign(true);
                                        }}
                                        className="w-full min-h-[40px] text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 flex items-center gap-2"
                                    >
                                        <UserPlus size={14} className="text-emerald-700" /> Assign Officer
                                    </button>
                                    <div className="border-t border-slate-100 my-1" />
                                    <button
                                        type="button"
                                        onClick={handleDisable}
                                        className="w-full min-h-[40px] text-left px-4 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 flex items-center gap-2"
                                    >
                                        <EyeOff size={14} /> Disable Unit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleExport}
                                        className="w-full min-h-[40px] text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                    >
                                        <FileDown size={14} /> Export Data
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {isLowPerf && (
                    <div className="inline-flex items-center gap-1.5 bg-red-50 text-red-800 border border-red-200 text-xs font-semibold px-2.5 py-1 rounded-full mb-2">
                        <AlertTriangle size={12} aria-hidden="true" /> Low Performance
                    </div>
                )}

                <h3 className="text-base font-bold text-slate-900 mb-1">
                    {dep.departmentName}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2 mb-4">
                    {dep.description || 'No operational brief provided.'}
                </p>

                <div className="grid grid-cols-2 gap-2.5 mb-4">
                    <StatPill label="Active Officers" value={`${activeOfficers.length} / ${deptOfficers.length}`} />
                    <StatPill
                        label="Target SLA"
                        value={
                            <span className="inline-flex items-center gap-1">
                                <Clock size={13} className="text-[#1D4ED8]" aria-hidden="true" /> {dep.slaHours}h
                            </span>
                        }
                    />
                    <StatPill label="Total Cases" value={total} />
                    <StatPill label="Resolved" value={resolved} highlight />
                </div>

                <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-600">Unit Efficiency</span>
                        <span style={{ color: isLowPerf ? '#B91C1C' : perf >= 80 ? '#15803D' : '#B45309' }}>{perf}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                                width: `${perf}%`,
                                backgroundColor: isLowPerf ? '#B91C1C' : perf >= 80 ? '#15803D' : color
                            }}
                        />
                    </div>
                </div>

                {showOfficers && (
                    <div className="mt-4 pt-4 border-t border-slate-200">
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-semibold text-slate-600">Officers in Unit</p>
                            <button
                                type="button"
                                onClick={() => setShowAssign(true)}
                                className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
                            >
                                <UserPlus size={12} /> Assign
                            </button>
                        </div>
                        {deptOfficers.length === 0 ? (
                            <p className="text-xs text-slate-500 text-center py-3 bg-slate-50 rounded-xl">No officers assigned</p>
                        ) : (
                            <div className="space-y-1.5 max-h-36 overflow-y-auto">
                                {deptOfficers.map((o) => (
                                    <div key={o._id} className="flex items-center justify-between text-xs bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
                                        <span className="font-semibold text-slate-800 truncate">{o.name}</span>
                                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${o.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                                            {o.status || 'Active'}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {showAssign && (
                    <div className="mt-4 pt-4 border-t border-slate-200">
                        <p className="text-xs font-semibold text-slate-600 mb-2">Assign Officer to This Unit</p>
                        <div className="flex gap-2">
                            <select
                                aria-label="Select officer to assign"
                                value={assignId}
                                onChange={(e) => setAssignId(e.target.value)}
                                className="flex-1 min-h-[40px] px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-xl outline-none focus:border-[#1D4ED8] bg-white"
                            >
                                <option value="">Select officer…</option>
                                {allOfficers.filter((o) => o.departmentId?._id !== dep._id && o.departmentId !== dep._id).map((o) => (
                                    <option key={o._id} value={o._id}>{o.name}</option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={handleAssign}
                                disabled={!assignId || actionLoading}
                                className="min-h-[40px] px-3.5 bg-[#1E3A8A] text-white rounded-xl text-xs font-semibold hover:bg-[#1D4ED8] transition-colors disabled:opacity-50 inline-flex items-center gap-1"
                            >
                                {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                                Assign
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowAssign(false);
                                    setAssignId('');
                                }}
                                aria-label="Cancel assignment"
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-slate-100 rounded-xl text-slate-500"
                            >
                                <X size={15} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <button
                type="button"
                onClick={() => setShowAnalytics(true)}
                className="w-full min-h-[44px] py-2.5 px-4 bg-slate-50 border-t border-slate-200 text-xs font-semibold text-slate-700 hover:bg-[#1E3A8A] hover:text-white transition-colors flex items-center justify-center gap-2"
            >
                Detailed Analytics <ArrowRight size={14} aria-hidden="true" />
            </button>

            {showConfirmDelete && (
                <div className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center p-6 z-20 rounded-2xl">
                    <div className="p-3 bg-red-100 rounded-2xl mb-3">
                        <Trash2 size={24} className="text-red-700" aria-hidden="true" />
                    </div>
                    <p className="font-bold text-slate-900 text-base mb-1 text-center">Delete Department?</p>
                    <p className="text-xs text-slate-600 text-center mb-5">
                        <strong className="text-slate-800">{dep.departmentName}</strong> will be permanently removed from the system.
                    </p>
                    <div className="flex gap-2.5 w-full">
                        <button
                            type="button"
                            onClick={() => setShowConfirmDelete(false)}
                            className="flex-1 min-h-[44px] py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={actionLoading}
                            className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-red-700 text-white font-semibold text-xs hover:bg-red-800 flex items-center justify-center gap-1.5 disabled:opacity-70"
                        >
                            {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                            Delete
                        </button>
                    </div>
                </div>
            )}

            {showQuickMenu && (
                <div className="fixed inset-0 z-20" onClick={() => setShowQuickMenu(false)} />
            )}
        </div>
    );
};

export default DeptCard;
