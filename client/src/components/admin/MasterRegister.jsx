import BackButton from '../BackButton';
import ComplaintsTable from './ComplaintsTable';
import { Button } from '../ui';

/**
 * Dedicated Master Register page displaying all complaints with pagination,
 * officer assignment, and administrative command actions.
 */
const MasterRegister = ({
    totalComplaints,
    filteredComplaintsCount,
    paginatedComplaints,
    officers,
    pendingCount,
    resolvedCount,
    complaintsPage,
    totalComplaintPages,
    setComplaintsPage,
    onAction,
    setCommandModal,
    setCommandInput,
}) => {
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
                <BackButton fallbackPath="/admin" className="!mb-0" />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap gap-4 items-center justify-between">
                    <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Consolidated Master Registry</h2>
                    <div className="flex items-center gap-5">
                        <div className="text-right">
                            <span className="text-xs text-slate-500 block">Total</span>
                            <span className="text-sm font-bold text-[#1E3A8A] tabular-nums">{totalComplaints}</span>
                        </div>
                        <div className="text-right">
                            <span className="text-xs text-slate-500 block">Action Needed</span>
                            <span className="text-sm font-bold text-red-700 tabular-nums">{pendingCount}</span>
                        </div>
                        <div className="text-right">
                            <span className="text-xs text-slate-500 block">Resolved</span>
                            <span className="text-sm font-bold text-[#15803D] tabular-nums">{resolvedCount}</span>
                        </div>
                    </div>
                </div>
                <ComplaintsTable
                    complaints={paginatedComplaints}
                    allOfficers={officers}
                    onAction={onAction}
                    setCommandModal={setCommandModal}
                    setCommandInput={setCommandInput}
                />
            </div>

            {totalComplaintPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-5 py-3.5 shadow-sm">
                    <p className="text-xs font-semibold text-slate-600">
                        Showing {paginatedComplaints.length} of {filteredComplaintsCount} records
                    </p>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            disabled={complaintsPage <= 1}
                            onClick={() => setComplaintsPage((p) => Math.max(1, p - 1))}
                        >
                            Previous
                        </Button>
                        <span className="text-xs font-bold text-slate-800 px-3 tabular-nums">
                            {complaintsPage} / {totalComplaintPages}
                        </span>
                        <Button
                            variant="secondary"
                            size="sm"
                            disabled={complaintsPage >= totalComplaintPages}
                            onClick={() => setComplaintsPage((p) => Math.min(totalComplaintPages, p + 1))}
                        >
                            Next
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MasterRegister;
