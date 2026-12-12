import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import {
    Users, AlertTriangle, CheckCircle2, AlertCircle,
    LayoutDashboard, Building2, BarChart3,
    Settings, LogOut, Plus, ShieldCheck, Edit2, Trash2,
    Search, ChevronRight, Activity, X, Menu,
    FileText, Percent, Eye, EyeOff
} from 'lucide-react';
import {
    Tooltip, ResponsiveContainer,
    XAxis, YAxis, CartesianGrid, Legend,
    BarChart, Bar
} from 'recharts';
import SummaryCard from '../components/SummaryCard';
import ComplaintsTable from '../components/admin/ComplaintsTable';
import DeptCard from '../components/admin/DeptCard';
import socket from '../utils/socket';
import { Button, Input, Select, Textarea, Modal, EmptyState, DashboardSkeleton } from '../components/ui';

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [complaints, setComplaints] = useState([]);
    const [officers, setOfficers] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('Overview');
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [deptForm, setDeptForm] = useState({ departmentName: '', description: '', slaHours: 48 });
    const [deptSearch, setDeptSearch] = useState('');
    const [debouncedDeptSearch, setDebouncedDeptSearch] = useState('');
    const [officerSearch, setOfficerSearch] = useState('');
    const [debouncedOfficerSearch, setDebouncedOfficerSearch] = useState('');
    const [globalSearch, setGlobalSearch] = useState('');
    const [debouncedGlobalSearch, setDebouncedGlobalSearch] = useState('');
    const [saving, setSaving] = useState(false);

    // Pagination for Master Registry
    const [complaintsPage, setComplaintsPage] = useState(1);
    const complaintsPerPage = 10;

    // Officer Form State
    const [showOfficerModal, setShowOfficerModal] = useState(false);
    const [showOfficerPassword, setShowOfficerPassword] = useState(false);
    const [editingOfficerId, setEditingOfficerId] = useState(null);
    const [officerForm, setOfficerForm] = useState({ name: '', email: '', phone: '', password: '', departmentId: '', assignedArea: '', designation: '', status: 'Active' });
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [mounted, setMounted] = useState(false);
    const [toasts, setToasts] = useState([]);
    const [commandModal, setCommandModal] = useState({ show: false, type: '', complaint: null });
    const [commandInput, setCommandInput] = useState('');
    const [selectedOfficer, setSelectedOfficer] = useState(null);
    const [officerLoading, setOfficerLoading] = useState(false);
    const [officerError, setOfficerError] = useState('');

    const [selectedDept, setSelectedDept] = useState(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const addToast = useCallback((msg, type = 'success') => {
        const id = Date.now() + Math.random();
        setToasts((prev) => [...prev, { id, msg, type }]);
        setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
    }, []);

    let authUser = null;
    try { authUser = JSON.parse(localStorage.getItem('user')); } catch { authUser = null; }
    const authToken = localStorage.getItem('token');
    const isAuthorized = Boolean(authToken && authUser?.role === 'Admin');

    useEffect(() => {
        if (!isAuthorized) {
            navigate('/officer/login', { replace: true });
        }
    }, [isAuthorized, navigate]);

    const fetchAll = useCallback(async () => {
        try {
            const [cRes, oRes, dRes] = await Promise.all([
                api.get('/complaints/all'),
                api.get('/auth/officers'),
                api.get('/departments'),
            ]);
            setComplaints(cRes.data);
            setOfficers(oRes.data);
            setDepartments(dRes.data);

            if (selectedDept) {
                const updated = dRes.data.find((d) => d._id === selectedDept._id);
                if (updated) setSelectedDept(updated);
            }
        } catch (err) {
            addToast(err.response?.data?.message || 'Data synchronization failure.', 'error');
        } finally {
            setLoading(false);
        }
    }, [selectedDept, addToast]);

    useEffect(() => { fetchAll(); }, [fetchAll]);
    useEffect(() => { setMounted(true); }, []);

    useEffect(() => {
        socket.connect();

        socket.on('new_complaint', (newComplaint) => {
            setComplaints((prev) => [newComplaint, ...prev]);
            addToast(`New complaint filed: #${newComplaint.ticketId}`, 'info');
        });

        socket.on('status_update', (updatedComplaint) => {
            setComplaints((prev) => prev.map((c) => (c._id === updatedComplaint._id ? updatedComplaint : c)));
            addToast(`Complaint #${updatedComplaint.ticketId} updated to ${updatedComplaint.status}`, 'success');
        });

        return () => {
            socket.off('new_complaint');
            socket.off('status_update');
            socket.disconnect();
        };
    }, [addToast]);

    const fetchOfficerDetails = useCallback(async (officerId) => {
        if (!officerId) return;
        setOfficerLoading(true);
        setOfficerError('');
        try {
            const res = await api.get(`/auth/officers/${officerId}`);
            setSelectedOfficer(res.data);
        } catch {
            setOfficerError('Unable to load officer details. Please try again.');
        } finally {
            setOfficerLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer1 = setTimeout(() => setDebouncedDeptSearch(deptSearch), 300);
        const timer2 = setTimeout(() => setDebouncedOfficerSearch(officerSearch), 300);
        const timer3 = setTimeout(() => {
            setDebouncedGlobalSearch(globalSearch);
            setComplaintsPage(1);
        }, 300);
        return () => { clearTimeout(timer1); clearTimeout(timer2); clearTimeout(timer3); };
    }, [deptSearch, officerSearch, globalSearch]);

    useEffect(() => {
        if (commandModal.show && commandModal.type === 'contact' && commandModal.complaint?.assignedOfficerId?._id) {
            fetchOfficerDetails(commandModal.complaint.assignedOfficerId._id);
        } else if (!commandModal.show) {
            setSelectedOfficer(null);
        }
    }, [commandModal.show, commandModal.type, commandModal.complaint?.assignedOfficerId?._id, fetchOfficerDetails]);

    const resolvedCount = complaints.filter((c) => c.status === 'RESOLVED').length;
    const inProgressCount = complaints.filter((c) => ['ASSIGNED', 'IN_PROGRESS', 'REOPENED', 'ESCALATED'].includes(c.status)).length;
    const pendingCount = complaints.filter((c) => ['NEW', 'NEEDS_REVIEW'].includes(c.status)).length;
    const overdueCount = useMemo(() => {
        const now = new Date();
        return complaints.filter((c) => c.status !== 'RESOLVED' && (c.status === 'OVERDUE' || (c.slaDeadline && new Date(c.slaDeadline) < now))).length;
    }, [complaints]);

    const categoryChartData = useMemo(() => {
        const counts = {};
        complaints.forEach((c) => {
            const key = (c.category || 'General').split(' ')[0];
            if (!counts[key]) counts[key] = { name: key, total: 0, resolved: 0 };
            counts[key].total += 1;
            if (c.status === 'RESOLVED') counts[key].resolved += 1;
        });
        return Object.values(counts).slice(0, 8);
    }, [complaints]);

    const slaStats = useMemo(() => {
        const resolved = complaints.filter((c) => c.status === 'RESOLVED');
        const withinDeadline = resolved.filter((c) => {
            if (!c.slaDeadline) return true;
            const resolvedDate = new Date(c.resolvedAt || c.updatedAt || Date.now());
            return resolvedDate <= new Date(c.slaDeadline);
        }).length;
        const pct = resolved.length > 0 ? Math.round((withinDeadline / resolved.length) * 100) : 100;
        return { resolvedCount: resolved.length, withinDeadline, pct };
    }, [complaints]);

    const statusSplit = [
        { name: 'Pending', value: pendingCount, color: '#D97706' },
        { name: 'In Progress', value: inProgressCount, color: '#1D4ED8' },
        { name: 'Resolved', value: resolvedCount, color: '#15803D' },
        { name: 'Overdue', value: overdueCount, color: '#B91C1C' },
    ];

    const openAdd = () => { setEditingId(null); setDeptForm({ departmentName: '', description: '', slaHours: 48 }); setShowModal(true); };
    const openEdit = (d) => { setEditingId(d._id); setDeptForm({ departmentName: d.departmentName, description: d.description || '', slaHours: d.slaHours }); setShowModal(true); };

    const saveDept = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (editingId) await api.patch(`/departments/${editingId}`, deptForm);
            else await api.post('/departments', deptForm);
            setShowModal(false);
            addToast(editingId ? 'Department updated successfully' : 'Department created successfully');
            await fetchAll();
        } catch (err) {
            addToast(err.response?.data?.message || 'Operation failed.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const deleteDept = async (id) => {
        try {
            await api.delete(`/departments/${id}`);
            addToast('Department decommissioned successfully');
            await fetchAll();
        } catch (err) {
            addToast(err.response?.data?.message || 'Decommission failed.', 'error');
        }
    };

    const openAddOfficer = () => {
        setEditingOfficerId(null);
        setOfficerForm({ name: '', email: '', phone: '', password: '', departmentId: '', assignedArea: '', designation: '', status: 'Active' });
        setShowOfficerModal(true);
    };

    const openEditOfficer = (o) => {
        setEditingOfficerId(o._id);
        setOfficerForm({
            name: o.name,
            email: o.email,
            phone: o.phone,
            password: '',
            departmentId: o.departmentId?._id || '',
            assignedArea: o.assignedArea || '',
            designation: o.designation || '',
            status: o.status || 'Active'
        });
        setShowOfficerModal(true);
    };

    const saveOfficer = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (editingOfficerId) await api.patch(`/auth/officers/${editingOfficerId}`, officerForm);
            else await api.post('/auth/register', { ...officerForm, role: 'Officer' });
            setShowOfficerModal(false);
            addToast(editingOfficerId ? 'Officer updated' : 'Officer commissioned');
            await fetchAll();
        } catch (err) {
            addToast(err.response?.data?.message || 'Operation failed.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const deleteOfficer = async (id) => {
        try {
            await api.delete(`/auth/officers/${id}`);
            setConfirmDeleteId(null);
            addToast('Officer removed from registry');
            await fetchAll();
        } catch (err) {
            addToast(err.response?.data?.message || 'Operation failed.', 'error');
        }
    };

    const filteredOfficers = officers.filter((o) => {
        const q = debouncedOfficerSearch.toLowerCase().trim();
        if (!q) return true;
        return (
            o.name?.toLowerCase().includes(q) ||
            o.email?.toLowerCase().includes(q) ||
            o.departmentId?.departmentName?.toLowerCase().includes(q) ||
            o.assignedArea?.toLowerCase().includes(q)
        );
    });

    const filteredDepts = departments.filter((d) => {
        const q = debouncedDeptSearch.toLowerCase().trim();
        if (!q) return true;
        return d.departmentName?.toLowerCase().includes(q) || d.description?.toLowerCase().includes(q);
    });

    const filteredComplaints = complaints.filter((c) => {
        const q = debouncedGlobalSearch.toLowerCase().trim();
        if (!q) return true;
        return (
            c.ticketId?.toLowerCase().includes(q) ||
            c.title?.toLowerCase().includes(q) ||
            c.category?.toLowerCase().includes(q) ||
            c.status?.toLowerCase().includes(q)
        );
    });

    const totalComplaintPages = Math.max(1, Math.ceil(filteredComplaints.length / complaintsPerPage));
    const paginatedComplaints = filteredComplaints.slice(
        (complaintsPage - 1) * complaintsPerPage,
        complaintsPage * complaintsPerPage
    );

    const handleAction = async (id, action, data = {}) => {
        setSaving(true);
        try {
            let res;
            if (action === 'reassign') res = await api.patch(`/complaints/${id}/reassign`, { officerId: data.officerId });
            else if (action === 'warn') res = await api.post(`/complaints/${id}/warn`, { message: data.message });
            else if (action === 'priority') res = await api.patch(`/complaints/${id}/priority`, { priorityLevel: data.priorityLevel });
            else if (action === 'remark') res = await api.post(`/complaints/${id}/remark`, { remark: data.remark });

            addToast(`Command Successful: ${action.toUpperCase()}`);
            setCommandModal({ show: false, type: '', complaint: null });
            setCommandInput('');
            await fetchAll();
            return res.data;
        } catch (err) {
            addToast(err.response?.data?.message || 'Command Failed', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/', { replace: true });
    };

    if (!isAuthorized) return null;
    if (loading) return <DashboardSkeleton cards={4} rows={6} />;

    const navItems = [
        { id: 'Overview', icon: <LayoutDashboard size={18} />, label: 'Overview' },
        { id: 'Complaints', icon: <AlertTriangle size={18} />, label: 'Master Registry' },
        { id: 'Officers', icon: <Users size={18} />, label: 'Officers' },
        { id: 'Departments', icon: <Building2 size={18} />, label: 'Departments' },
        { id: 'Analytics', icon: <BarChart3 size={18} />, label: 'Analytics' },
        { id: 'Settings', icon: <Settings size={18} />, label: 'Portal Config' },
    ];

    return (
        <div className="flex-1 bg-slate-50 flex flex-col lg:flex-row">
            {/* Mobile Sidebar Drawer */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 z-[110] lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                aria-label="Admin navigation"
                className={`fixed lg:sticky top-0 lg:top-[67px] left-0 z-[115] lg:z-20 w-64 bg-white border-r border-slate-200 flex flex-col h-screen lg:h-[calc(100vh-67px)] shrink-0 transition-transform duration-200 ${
                    isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                }`}
            >
                <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="bg-[#1E3A8A] text-white p-2 rounded-xl">
                            <ShieldCheck size={18} aria-hidden="true" />
                        </div>
                        <span className="text-sm font-bold text-slate-900">Admin Console</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsSidebarOpen(false)}
                        aria-label="Close admin sidebar"
                        className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:bg-slate-100 rounded-xl"
                    >
                        <X size={18} />
                    </button>
                </div>

                <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
                    {navItems.map(({ id, icon, label }) => {
                        const active = activeTab === id;
                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => {
                                    setActiveTab(id);
                                    setIsSidebarOpen(false);
                                }}
                                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-colors ${
                                    active
                                        ? 'bg-[#1E3A8A] text-white shadow-sm'
                                        : 'text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                {icon}
                                <span className="flex-1 text-left">{label}</span>
                                {id === 'Complaints' && pendingCount > 0 && !active && (
                                    <span className="bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                                        {pendingCount}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3">
                    <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-3">
                        <div className="w-9 h-9 bg-slate-900 text-white rounded-lg flex items-center justify-center font-bold text-sm shrink-0">
                            A
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">Chief Administrator</p>
                            <p className="text-[11px] text-[#1E3A8A] font-semibold">Superuser Access</p>
                        </div>
                    </div>
                    <Button variant="secondary" size="sm" onClick={handleLogout} icon={<LogOut size={15} />} className="w-full text-red-700 border-red-200 hover:bg-red-50">
                        Sign Out
                    </Button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
                <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setIsSidebarOpen(true)}
                            aria-label="Open admin menu"
                            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center bg-white border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50"
                        >
                            <Menu size={20} />
                        </button>
                        <div>
                            <p className="text-xs font-bold text-[#1E3A8A] uppercase tracking-wider">Operational Control</p>
                            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">{activeTab}</h1>
                        </div>
                    </div>

                    <div className="relative flex items-center w-full sm:w-80">
                        <Search className="absolute left-3.5 text-slate-400 pointer-events-none" size={16} aria-hidden="true" />
                        <input
                            type="text"
                            aria-label="Search complaints globally"
                            className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-white rounded-xl border border-slate-300 text-sm focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 outline-none shadow-sm"
                            placeholder="Search complaints globally..."
                            value={globalSearch}
                            onChange={(e) => setGlobalSearch(e.target.value)}
                        />
                        {globalSearch && (
                            <button
                                type="button"
                                aria-label="Clear search"
                                onClick={() => setGlobalSearch('')}
                                className="absolute right-1.5 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                            >
                                <X size={15} />
                            </button>
                        )}
                    </div>
                </header>

                {/* OVERVIEW */}
                {activeTab === 'Overview' && (
                    <div className="space-y-6">
                        {/* 4 Summary Cards: Total, Pending, Resolved, Overdue */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                            <SummaryCard label="Total" value={complaints.length} color="blue" icon={<FileText size={22} />} />
                            <SummaryCard label="Pending" value={pendingCount} color="amber" icon={<AlertCircle size={22} />} />
                            <SummaryCard label="Resolved" value={resolvedCount} color="green" icon={<CheckCircle2 size={22} />} />
                            <SummaryCard label="Overdue" value={overdueCount} color="red" icon={<AlertTriangle size={22} />} />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Complaints by Category BarChart */}
                            <div className="lg:col-span-2 bg-white p-5 sm:p-6 rounded-xl border border-slate-200">
                                <h2 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <BarChart3 size={15} className="text-[#1E3A8A]" aria-hidden="true" /> Complaints by Category
                                </h2>
                                <div className="h-[260px] min-w-0">
                                    {mounted && categoryChartData.length > 0 ? (
                                        <ResponsiveContainer width="100%" height={260} debounce={50}>
                                            <BarChart data={categoryChartData}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }} />
                                                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }} />
                                                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0' }} />
                                                <Legend verticalAlign="top" align="right" />
                                                <Bar dataKey="total" fill="#1E3A8A" radius={[4, 4, 0, 0]} name="Total" />
                                                <Bar dataKey="resolved" fill="#15803D" radius={[4, 4, 0, 0]} name="Resolved" />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div className="h-full flex items-center justify-center text-xs font-semibold text-slate-500">
                                            No complaint category data yet
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Resolved Within Deadline Progress Card */}
                            <div className="lg:col-span-1 bg-white p-5 sm:p-6 rounded-xl border border-slate-200 flex flex-col justify-between gap-5">
                                <div>
                                    <h2 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                                        <Percent size={15} className="text-[#15803D]" aria-hidden="true" /> Resolved Within Deadline
                                    </h2>
                                    <div className="flex items-baseline justify-between mb-2">
                                        <span className="text-3xl font-extrabold text-slate-900 tabular-nums">{slaStats.pct}%</span>
                                        <span className="text-xs font-semibold text-slate-600">
                                            {slaStats.withinDeadline} of {slaStats.resolvedCount} resolved on time
                                        </span>
                                    </div>
                                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[#15803D] rounded-full transition-all duration-500"
                                            style={{ width: `${slaStats.pct}%` }}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2.5 pt-4 border-t border-slate-100">
                                    {statusSplit.map((d) => (
                                        <div key={d.name} className="flex justify-between items-center text-xs">
                                            <span className="flex items-center gap-2 font-semibold text-slate-700">
                                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                                                {d.name}
                                            </span>
                                            <span className="font-bold text-slate-900 tabular-nums">{d.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                            <div className="tricolor-bar" aria-hidden="true" />
                            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap justify-between items-center gap-2">
                                <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Recent Complaints</h2>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('Complaints')}
                                    className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1 min-h-[36px]"
                                >
                                    View All ({filteredComplaints.length}) <ChevronRight size={15} aria-hidden="true" />
                                </button>
                            </div>
                            <ComplaintsTable
                                complaints={filteredComplaints.slice(0, 8)}
                                allOfficers={officers}
                                onAction={handleAction}
                                setCommandModal={setCommandModal}
                                setCommandInput={setCommandInput}
                            />
                        </div>
                    </div>
                )}

                {/* COMPLAINTS */}
                {activeTab === 'Complaints' && (
                    <div className="space-y-4">
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap gap-4 items-center justify-between">
                                <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Consolidated Master Registry</h2>
                                <div className="flex items-center gap-5">
                                    <div className="text-right">
                                        <span className="text-xs text-slate-500 block">Total</span>
                                        <span className="text-sm font-bold text-[#1E3A8A] tabular-nums">{complaints.length}</span>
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
                                onAction={handleAction}
                                setCommandModal={setCommandModal}
                                setCommandInput={setCommandInput}
                            />
                        </div>

                        {totalComplaintPages > 1 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-5 py-3.5 shadow-sm">
                                <p className="text-xs font-semibold text-slate-600">
                                    Showing {paginatedComplaints.length} of {filteredComplaints.length} records
                                </p>
                                <div className="flex items-center gap-2">
                                    <Button variant="secondary" size="sm" disabled={complaintsPage === 1} onClick={() => setComplaintsPage((p) => p - 1)}>
                                        Previous
                                    </Button>
                                    <span className="text-xs font-bold text-slate-800 px-3 tabular-nums">
                                        {complaintsPage} / {totalComplaintPages}
                                    </span>
                                    <Button variant="secondary" size="sm" disabled={complaintsPage === totalComplaintPages} onClick={() => setComplaintsPage((p) => p + 1)}>
                                        Next
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* OFFICERS */}
                {activeTab === 'Officers' && (
                    <div className="space-y-6">
                        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                            <div className="relative flex-1 sm:max-w-md flex items-center">
                                <Search className="absolute left-3.5 text-slate-400 pointer-events-none" size={18} aria-hidden="true" />
                                <input
                                    aria-label="Search officers"
                                    className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-white rounded-xl border border-slate-300 shadow-sm text-sm focus:border-[#1D4ED8] outline-none"
                                    placeholder="Search officers..."
                                    value={officerSearch}
                                    onChange={(e) => setOfficerSearch(e.target.value)}
                                />
                                {officerSearch && (
                                    <button
                                        type="button"
                                        aria-label="Clear officer search"
                                        onClick={() => setOfficerSearch('')}
                                        className="absolute right-1.5 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                                    >
                                        <X size={16} />
                                    </button>
                                )}
                            </div>
                            <Button onClick={openAddOfficer} icon={<Plus size={18} />}>
                                Commission Officer
                            </Button>
                        </div>

                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50">
                                <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Active Duty Registry ({filteredOfficers.length})</h2>
                            </div>
                            <div className="divide-y divide-slate-100">
                                {filteredOfficers.length === 0 ? (
                                    <EmptyState icon={<Users size={26} />} title="No officers found" description="Try adjusting your search query or commission a new officer." />
                                ) : (
                                    filteredOfficers.map((o) => (
                                        <div key={o._id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-slate-50/70 transition-colors">
                                            <div className="flex items-start gap-4 flex-1 min-w-0">
                                                <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-base shrink-0">
                                                    {o.name?.charAt(0) || '?'}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                                        <p className="font-bold text-slate-900 text-sm sm:text-base truncate">{o.name}</p>
                                                        <span className="text-xs font-semibold px-2.5 py-0.5 bg-blue-50 text-[#1E3A8A] rounded-full border border-blue-200">
                                                            {o.departmentId?.departmentName || 'General Service'}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-600 mb-2 break-all">
                                                        {o.email} • {o.phone || 'No phone'} • {o.assignedArea || 'General Zone'}
                                                    </p>
                                                    <div className="flex flex-wrap gap-4 text-xs">
                                                        <span className="font-semibold text-emerald-700">Resolved: {o.resolvedCount || 0}</span>
                                                        <span className="font-semibold text-red-700">Overdue: {o.overdueCount || 0}</span>
                                                        <span className="font-semibold text-amber-700">Escalated: {o.escalatedCount || 0}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 self-end sm:self-center">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditOfficer(o)}
                                                    aria-label={`Edit ${o.name}`}
                                                    className="min-h-[44px] min-w-[44px] flex items-center justify-center bg-white border border-slate-300 text-slate-700 hover:text-[#1D4ED8] hover:border-[#1D4ED8] rounded-xl transition-colors"
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                {confirmDeleteId === o._id ? (
                                                    <div className="flex items-center gap-1.5 bg-red-50 rounded-xl p-1 border border-red-200">
                                                        <Button variant="danger" size="sm" onClick={() => deleteOfficer(o._id)}>
                                                            Confirm
                                                        </Button>
                                                        <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(null)}>
                                                            Cancel
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => setConfirmDeleteId(o._id)}
                                                        aria-label={`Remove ${o.name}`}
                                                        className="min-h-[44px] min-w-[44px] flex items-center justify-center bg-red-50 text-red-700 hover:bg-red-100 rounded-xl border border-red-200 transition-colors"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* DEPARTMENTS */}
                {activeTab === 'Departments' && (
                    <div className="space-y-6">
                        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                            <div className="relative flex-1 sm:max-w-md flex items-center">
                                <Search className="absolute left-3.5 text-slate-400 pointer-events-none" size={18} aria-hidden="true" />
                                <input
                                    aria-label="Search departments"
                                    className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-white rounded-xl border border-slate-300 shadow-sm text-sm focus:border-[#1D4ED8] outline-none"
                                    placeholder="Search institutional units..."
                                    value={deptSearch}
                                    onChange={(e) => setDeptSearch(e.target.value)}
                                />
                                {deptSearch && (
                                    <button
                                        type="button"
                                        aria-label="Clear department search"
                                        onClick={() => setDeptSearch('')}
                                        className="absolute right-1.5 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                                    >
                                        <X size={16} />
                                    </button>
                                )}
                            </div>
                            <Button onClick={openAdd} icon={<Plus size={18} />}>
                                Initialise Department
                            </Button>
                        </div>

                        {filteredDepts.length === 0 ? (
                            <div className="bg-white rounded-2xl border border-slate-200">
                                <EmptyState icon={<Building2 size={26} />} title="No departments found" description="Try another search query or add a new department." />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {filteredDepts.map((dep, i) => (
                                    <DeptCard
                                        key={dep._id}
                                        dep={dep}
                                        colorIndex={i}
                                        onEdit={() => openEdit(dep)}
                                        onDelete={() => deleteDept(dep._id)}
                                        allOfficers={officers}
                                        onRefresh={fetchAll}
                                        addToast={addToast}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ANALYTICS */}
                {activeTab === 'Analytics' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200">
                            <h2 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                                <BarChart3 size={15} className="text-[#1E3A8A]" aria-hidden="true" /> Operational Load per Department
                            </h2>
                            <div className="h-64 min-w-0 overflow-hidden">
                                {mounted && (
                                    <ResponsiveContainer width="100%" height={256} debounce={50}>
                                        <BarChart data={departments.map((d) => ({ name: d.departmentName.split(' ')[0], total: d.totalComplaints || 0, resolved: d.resolved || 0 }))}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }} />
                                            <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }} />
                                            <Tooltip cursor={{ fill: 'rgba(241, 245, 249, 0.7)' }} contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0' }} />
                                            <Legend />
                                            <Bar dataKey="total" fill="#1E3A8A" radius={[4, 4, 0, 0]} name="Filed" />
                                            <Bar dataKey="resolved" fill="#15803D" radius={[4, 4, 0, 0]} name="Resolved" />
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                        </div>

                        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200">
                            <h2 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                                <Percent size={15} className="text-[#15803D]" aria-hidden="true" /> Unit SLA Efficiency
                            </h2>
                            <div className="space-y-4 max-h-64 overflow-y-auto pr-2">
                                {departments.length === 0 ? (
                                    <p className="text-slate-500 font-semibold text-center py-6 text-sm">No departments registered</p>
                                ) : (
                                    departments.map((dep) => {
                                        const p = dep.slaPerformance ?? 100;
                                        const c = p >= 80 ? '#15803D' : p >= 50 ? '#B45309' : '#B91C1C';
                                        return (
                                            <div key={dep._id}>
                                                <div className="flex justify-between items-center mb-1.5 text-xs font-semibold">
                                                    <span className="text-slate-800">{dep.departmentName}</span>
                                                    <span style={{ color: c }}>{p}%</span>
                                                </div>
                                                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${p}%`, backgroundColor: c }} />
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* SETTINGS / PORTAL CONFIG */}
                {activeTab === 'Settings' && (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">Portal Configuration Summary</h2>
                            <p className="text-sm text-slate-600 mt-1">
                                Current operational status of departments, SLA targets, and active personnel.
                            </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                <p className="text-xs font-semibold text-slate-500">Registered Units</p>
                                <p className="text-2xl font-bold text-slate-900 mt-1">{departments.length}</p>
                            </div>
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                <p className="text-xs font-semibold text-slate-500">Active Officers</p>
                                <p className="text-2xl font-bold text-slate-900 mt-1">
                                    {officers.filter((o) => o.status !== 'Inactive').length}
                                </p>
                            </div>
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                <p className="text-xs font-semibold text-slate-500">Avg Department SLA</p>
                                <p className="text-2xl font-bold text-slate-900 mt-1">
                                    {departments.length
                                        ? `${Math.round(departments.reduce((sum, d) => sum + (d.slaHours || 48), 0) / departments.length)}h`
                                        : '48h'}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <Button variant="secondary" onClick={fetchAll}>Refresh Live Data</Button>
                            <Button onClick={() => setActiveTab('Departments')}>Manage Department SLAs</Button>
                        </div>
                    </div>
                )}
            </main>

            {/* Department & Officer Modal */}
            <Modal
                open={showModal || showOfficerModal}
                onClose={() => {
                    setShowModal(false);
                    setShowOfficerModal(false);
                }}
                title={
                    showModal
                        ? editingId ? 'Update Department' : 'Create Department'
                        : editingOfficerId ? 'Update Officer Record' : 'Commission New Officer'
                }
                subtitle="Administrative Registry"
            >
                {showModal && (
                    <form onSubmit={saveDept} className="space-y-4">
                        <Input
                            label="Department Name"
                            required
                            placeholder="e.g. Infrastructure & Water"
                            value={deptForm.departmentName}
                            onChange={(e) => setDeptForm({ ...deptForm, departmentName: e.target.value })}
                        />
                        <Textarea
                            label="Operational Scope Brief"
                            placeholder="Briefly describe the unit's mandate..."
                            value={deptForm.description}
                            onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                        />
                        <div className="p-4 bg-blue-50 rounded-xl border border-blue-200 flex items-center justify-between gap-4">
                            <div>
                                <p className="text-xs font-bold text-[#1E3A8A]">Service SLA Target (hours)</p>
                                <p className="text-xs text-slate-600">Maximum resolution window</p>
                            </div>
                            <input
                                type="number"
                                min="1"
                                max="720"
                                aria-label="SLA hours"
                                className="w-24 min-h-[44px] px-3 py-2 rounded-xl bg-white border border-blue-200 text-center font-bold text-[#1E3A8A] outline-none"
                                value={deptForm.slaHours}
                                onChange={(e) => setDeptForm({ ...deptForm, slaHours: parseInt(e.target.value, 10) || 48 })}
                                required
                            />
                        </div>
                        <div className="flex gap-3 pt-2">
                            <Button variant="secondary" onClick={() => setShowModal(false)} className="flex-1">
                                Cancel
                            </Button>
                            <Button type="submit" loading={saving} className="flex-1">
                                {editingId ? 'Save Changes' : 'Create Unit'}
                            </Button>
                        </div>
                    </form>
                )}

                {showOfficerModal && (
                    <form onSubmit={saveOfficer} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input
                                label="Full Name"
                                required
                                value={officerForm.name}
                                onChange={(e) => setOfficerForm({ ...officerForm, name: e.target.value })}
                            />
                            <Input
                                label="Phone Number"
                                required
                                placeholder="Phone number"
                                value={officerForm.phone}
                                onChange={(e) => setOfficerForm({ ...officerForm, phone: e.target.value })}
                            />
                        </div>
                        <Input
                            label="Email"
                            type="email"
                            required
                            value={officerForm.email}
                            onChange={(e) => setOfficerForm({ ...officerForm, email: e.target.value })}
                        />
                        {!editingOfficerId && (
                            <Input
                                label="Password"
                                type={showOfficerPassword ? 'text' : 'password'}
                                required
                                value={officerForm.password}
                                onChange={(e) => setOfficerForm({ ...officerForm, password: e.target.value })}
                                rightElement={
                                    <button
                                        type="button"
                                        onClick={() => setShowOfficerPassword((prev) => !prev)}
                                        aria-label={showOfficerPassword ? 'Hide password' : 'Show password'}
                                        className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                                    >
                                        {showOfficerPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                }
                            />
                        )}
                        <Select
                            label="Department"
                            required
                            value={officerForm.departmentId}
                            onChange={(e) => setOfficerForm({ ...officerForm, departmentId: e.target.value })}
                        >
                            <option value="">-- Select Department --</option>
                            {departments.map((d) => <option key={d._id} value={d._id}>{d.departmentName}</option>)}
                        </Select>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input
                                label="Designation"
                                placeholder="e.g. Senior Inspector"
                                value={officerForm.designation}
                                onChange={(e) => setOfficerForm({ ...officerForm, designation: e.target.value })}
                            />
                            <Select
                                label="Duty Status"
                                value={officerForm.status}
                                onChange={(e) => setOfficerForm({ ...officerForm, status: e.target.value })}
                            >
                                <option value="Active">Active</option>
                                <option value="Inactive">Inactive</option>
                            </Select>
                        </div>
                        <div className="flex gap-3 pt-2">
                            <Button variant="secondary" onClick={() => setShowOfficerModal(false)} className="flex-1">
                                Cancel
                            </Button>
                            <Button type="submit" loading={saving} className="flex-1">
                                {editingOfficerId ? 'Save Changes' : 'Create Officer'}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Command Modal */}
            <Modal
                open={commandModal.show}
                onClose={() => setCommandModal({ show: false, type: '', complaint: null })}
                maxWidth="max-w-md"
                title={
                    commandModal.type === 'warn'
                        ? 'Issue Command Warning'
                        : commandModal.type === 'remark'
                            ? 'Administrative Remark'
                            : 'Officer Details'
                }
                subtitle={commandModal.complaint ? `Ticket #${commandModal.complaint.ticketId}` : ''}
            >
                {commandModal.type === 'contact' ? (
                    <div className="space-y-4">
                        {officerLoading ? (
                            <div className="flex flex-col items-center justify-center gap-3 py-10">
                                <div className="w-10 h-10 border-4 border-slate-200 border-t-[#1E3A8A] rounded-full animate-spin" />
                                <p className="text-xs font-semibold text-slate-600">Loading officer record...</p>
                            </div>
                        ) : officerError ? (
                            <div className="text-center py-8 space-y-4">
                                <AlertCircle size={36} className="text-red-600 mx-auto" />
                                <p className="text-sm font-semibold text-slate-800">{officerError}</p>
                                <Button size="sm" onClick={() => fetchOfficerDetails(commandModal.complaint.assignedOfficerId._id)}>
                                    Retry
                                </Button>
                            </div>
                        ) : selectedOfficer ? (
                            <div className="space-y-4">
                                <div className="flex items-center gap-3.5 bg-slate-900 text-white p-4 rounded-xl">
                                    <div className="w-12 h-12 rounded-xl bg-[#1D4ED8] flex items-center justify-center font-bold text-xl shrink-0">
                                        {selectedOfficer.name?.charAt(0)}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-base font-bold truncate">{selectedOfficer.name}</p>
                                        <p className="text-xs text-blue-200 flex items-center gap-1.5">
                                            <Activity size={12} /> {selectedOfficer.designation || 'Duty Officer'}
                                        </p>
                                    </div>
                                </div>
                                <div className="space-y-2 text-sm">
                                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                                        <p className="text-xs text-slate-500 font-semibold">Phone</p>
                                        <p className="font-bold text-slate-900">{selectedOfficer.phone || 'Not provided'}</p>
                                    </div>
                                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                                        <p className="text-xs text-slate-500 font-semibold">Department</p>
                                        <p className="font-bold text-slate-900">{selectedOfficer.departmentId?.departmentName || 'General Services'}</p>
                                    </div>
                                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                                        <p className="text-xs text-slate-500 font-semibold">Email</p>
                                        <p className="font-bold text-slate-900 truncate">{selectedOfficer.email || 'Not provided'}</p>
                                    </div>
                                </div>
                                {selectedOfficer.phone && (
                                    <a
                                        href={`tel:${selectedOfficer.phone}`}
                                        className="w-full min-h-[44px] bg-[#15803D] text-white py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 hover:bg-green-800 transition-colors"
                                    >
                                        Call Officer
                                    </a>
                                )}
                            </div>
                        ) : (
                            <p className="text-sm text-slate-600 text-center py-8">No officer assigned to this ticket yet.</p>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        <Textarea
                            label="Official Statement"
                            required
                            placeholder={commandModal.type === 'warn' ? 'Identify breach of protocol or delay reason...' : 'Enter official remark for internal tracking...'}
                            value={commandInput}
                            onChange={(e) => setCommandInput(e.target.value)}
                        />
                        <div className="flex gap-3">
                            <Button variant="secondary" onClick={() => setCommandModal({ show: false, type: '', complaint: null })} className="flex-1">
                                Cancel
                            </Button>
                            <Button
                                variant={commandModal.type === 'warn' ? 'danger' : 'primary'}
                                loading={saving}
                                disabled={!commandInput.trim()}
                                onClick={() =>
                                    handleAction(commandModal.complaint._id, commandModal.type, {
                                        [commandModal.type === 'warn' ? 'message' : 'remark']: commandInput
                                    })
                                }
                                className="flex-1"
                            >
                                {commandModal.type === 'warn' ? 'Send Warning' : 'Save Remark'}
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Toasts */}
            <div className="fixed bottom-4 right-4 z-[200] space-y-2 pointer-events-none max-w-sm w-[calc(100vw-2rem)]">
                {toasts.map((toastItem) => (
                    <div
                        key={toastItem.id}
                        role="status"
                        className={`pointer-events-auto px-4 py-3 rounded-xl shadow-lg border flex items-center gap-3 font-semibold text-xs ${
                            toastItem.type === 'error'
                                ? 'bg-red-50 border-red-200 text-red-800'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        }`}
                    >
                        {toastItem.type === 'error' ? <AlertCircle size={16} className="shrink-0" /> : <CheckCircle2 size={16} className="shrink-0" />}
                        <span>{toastItem.msg}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default AdminDashboard;
