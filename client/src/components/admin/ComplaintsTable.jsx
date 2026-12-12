import React from 'react';
import { Activity, AlertTriangle, AlertCircle, FileText, Users } from 'lucide-react';
import { StatusBadge, PriorityBadge, EmptyState } from '../ui';

const ComplaintsTable = ({ complaints, allOfficers, onAction, setCommandModal, setCommandInput }) => {
    if (complaints.length === 0) {
        return (
            <EmptyState
                icon={<FileText size={26} />}
                title="No operational records found"
                description="Try adjusting your global search filter or check back when new grievances arrive."
            />
        );
    }

    const getDeptOfficers = (c) =>
        allOfficers.filter((o) => {
            const oDeptId = o.departmentId?._id || o.departmentId;
            const cDeptId = c.departmentId?._id || c.departmentId;
            return oDeptId === cDeptId || !cDeptId;
        });

    const renderActions = (c) => (
        <div className="flex items-center justify-end gap-1.5">
            <button
                type="button"
                onClick={() => {
                    setCommandInput('');
                    setCommandModal({ show: true, type: 'warn', complaint: c });
                }}
                title={c.assignedOfficerId ? 'Issue Command Warning' : 'Assign officer first to warn'}
                aria-label={`Warn officer for ticket ${c.ticketId}`}
                disabled={!c.assignedOfficerId}
                className={`min-h-[40px] min-w-[40px] flex items-center justify-center border rounded-xl transition-colors ${
                    !c.assignedOfficerId
                        ? 'bg-slate-50 text-slate-300 border-slate-200 cursor-not-allowed'
                        : c.hasWarning
                            ? 'bg-amber-50 text-amber-700 border-amber-300'
                            : 'bg-white border-slate-200 text-amber-600 hover:bg-amber-50 hover:border-amber-300'
                }`}
            >
                <AlertCircle size={16} />
            </button>
            <button
                type="button"
                onClick={() => {
                    setCommandInput('');
                    setCommandModal({ show: true, type: 'remark', complaint: c });
                }}
                title="Add Remark"
                aria-label={`Add remark to ticket ${c.ticketId}`}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-white border border-slate-200 text-[#1D4ED8] hover:bg-blue-50 hover:border-blue-300 rounded-xl transition-colors"
            >
                <FileText size={16} />
            </button>
            <button
                type="button"
                onClick={() =>
                    onAction(c._id, 'priority', {
                        priorityLevel: c.priorityLevel === 'High' ? 'Medium' : 'High',
                    })
                }
                title="Toggle High Priority"
                aria-label={`Toggle priority for ticket ${c.ticketId}`}
                className={`min-h-[40px] min-w-[40px] flex items-center justify-center bg-white border rounded-xl transition-colors ${
                    c.priorityLevel === 'High'
                        ? 'text-red-700 border-red-300 bg-red-50'
                        : 'text-slate-500 border-slate-200 hover:text-red-600 hover:bg-red-50'
                }`}
            >
                <Activity size={16} />
            </button>
            <button
                type="button"
                onClick={() => setCommandModal({ show: true, type: 'contact', complaint: c })}
                title="Contact Officer"
                aria-label={`Contact officer for ticket ${c.ticketId}`}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-white border border-slate-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 rounded-xl transition-colors"
            >
                <Users size={16} />
            </button>
        </div>
    );

    return (
        <>
            {/* Mobile Card List (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
                {complaints.map((c) => (
                    <div key={c._id} className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-bold text-[#1E3A8A] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
                                    #{c.ticketId}
                                </span>
                                <StatusBadge status={c.status} />
                                {c.priorityLevel === 'High' && <PriorityBadge priority="High" />}
                            </div>
                        </div>

                        <div>
                            <p className="text-sm font-bold text-slate-900 leading-snug">{c.title}</p>
                            <p className="text-xs text-slate-600 mt-0.5">{c.category}</p>
                            {c.status !== 'RESOLVED' && c.slaDeadline && (
                                <p className="text-xs text-slate-500 mt-1">
                                    SLA: {new Date(c.slaDeadline).toLocaleDateString()}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                            <select
                                aria-label={`Assign officer for ticket ${c.ticketId}`}
                                className="min-h-[44px] text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus:border-[#1D4ED8] outline-none flex-1"
                                value={c.assignedOfficerId?._id || ''}
                                onChange={(e) => onAction(c._id, 'reassign', { officerId: e.target.value })}
                            >
                                <option value="">Pool (Unassigned)</option>
                                {getDeptOfficers(c).map((o) => (
                                    <option key={o._id} value={o._id}>{o.name}</option>
                                ))}
                            </select>
                            {renderActions(c)}
                        </div>
                    </div>
                ))}
            </div>

            {/* Desktop / Tablet Table (md+) */}
            <div className="hidden md:block table-responsive max-h-[65vh] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                        <tr className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                            <th className="px-5 py-3.5 whitespace-nowrap">Ticket ID</th>
                            <th className="px-5 py-3.5">Grievance Subject</th>
                            <th className="px-5 py-3.5">Status &amp; SLA</th>
                            <th className="px-5 py-3.5">Assignment</th>
                            <th className="px-5 py-3.5 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {complaints.map((c) => (
                            <tr key={c._id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="px-5 py-4 align-top">
                                    <span className="font-mono text-xs font-bold text-[#1E3A8A] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg inline-block">
                                        #{c.ticketId}
                                    </span>
                                    {c.requiresTriage && (
                                        <div className="mt-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                                            <AlertCircle size={12} aria-hidden="true" /> Needs Triage
                                        </div>
                                    )}
                                    {c.priorityLevel === 'High' && (
                                        <div className="mt-1.5 text-[11px] font-semibold text-red-700 flex items-center gap-1">
                                            <AlertTriangle size={12} aria-hidden="true" /> High Priority
                                        </div>
                                    )}
                                    {c.hasWarning && (
                                        <div className="mt-1 text-[11px] font-semibold text-amber-700 flex items-center gap-1">
                                            <AlertCircle size={12} aria-hidden="true" /> Warning Issued
                                        </div>
                                    )}
                                </td>
                                <td className="px-5 py-4 align-top max-w-xs">
                                    <p className="text-sm font-bold text-slate-900 line-clamp-1">{c.title}</p>
                                    <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">{c.category}</p>
                                </td>
                                <td className="px-5 py-4 align-top">
                                    <div className="flex flex-col items-start gap-1.5">
                                        <StatusBadge status={c.status} />
                                        {c.status !== 'RESOLVED' && c.slaDeadline && (
                                            <span className="text-xs text-slate-500 font-medium">
                                                SLA: {new Date(c.slaDeadline).toLocaleDateString()}
                                            </span>
                                        )}
                                    </div>
                                </td>
                                <td className="px-5 py-4 align-top">
                                    <select
                                        aria-label={`Assign officer for ticket ${c.ticketId}`}
                                        className="min-h-[40px] text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl px-3 py-1.5 focus:border-[#1D4ED8] outline-none w-full max-w-[175px]"
                                        value={c.assignedOfficerId?._id || ''}
                                        onChange={(e) => onAction(c._id, 'reassign', { officerId: e.target.value })}
                                    >
                                        <option value="">Pool (Unassigned)</option>
                                        {getDeptOfficers(c).map((o) => (
                                            <option key={o._id} value={o._id}>{o.name}</option>
                                        ))}
                                    </select>
                                </td>
                                <td className="px-5 py-4 align-top text-right">
                                    {renderActions(c)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
};

export default ComplaintsTable;
