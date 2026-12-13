import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { User, Phone, Mail, Lock, Building2, ShieldCheck, Eye, EyeOff, Shield, KeyRound } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Button, Input, Select } from '../components/ui';

const OfficerPortal = () => {
    const { t } = useTranslation();
    // Options: 'Officer Login', 'Officer Registration', 'Admin Login'
    const [activeTab, setActiveTab] = useState('Officer Login');

    // Officer Registration States
    const [regOfficerData, setRegOfficerData] = useState({ name: '', phone: '', email: '', password: '', departmentId: '' });
    const [inviteCode, setInviteCode] = useState('');

    // Login States
    const [loginData, setLoginData] = useState({ email: '', password: '' });
    const [rememberMe, setRememberMe] = useState(false);

    // Shared UI States
    const [showLoginPassword, setShowLoginPassword] = useState(false);
    const [showOfficerPassword, setShowOfficerPassword] = useState(false);
    const [showInviteCode, setShowInviteCode] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [departments, setDepartments] = useState([]);

    const navigate = useNavigate();

    useEffect(() => {
        const fetchDepartments = async () => {
            try {
                const { data } = await api.get('/departments');
                setDepartments(data);
            } catch {
                console.error('Failed to fetch departments');
            }
        };
        fetchDepartments();

        const token = localStorage.getItem('token');
        let currentRole = null;
        try { currentRole = JSON.parse(localStorage.getItem('user'))?.role; } catch { currentRole = null; }

        if (token) {
            if (currentRole === 'Officer') navigate('/officer', { replace: true });
            else if (currentRole === 'Admin') navigate('/admin', { replace: true });
            else if (currentRole === 'Citizen') navigate('/dashboard', { replace: true });
            else {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
            }
        }
    }, [navigate]);

    const handleOfficerSubmit = async (e) => {
        e.preventDefault();
        if (!regOfficerData.departmentId) {
            return setError(t('officer_auth.department_required', 'Department is required'));
        }
        if (regOfficerData.password.length < 6) {
            return setError(t('common.validation.password_min', 'Password must be at least 6 characters.'));
        }
        if (!inviteCode.trim()) {
            return setError(t('officer_auth.invite_code_required', 'Invite code is required'));
        }

        setLoading(true);
        setError('');
        try {
            const { data } = await api.post('/auth/officer-register', {
                ...regOfficerData,
                inviteCode: inviteCode.trim()
            });
            toast.success(t('officer_auth.registration_success', 'Registration Successful'));
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            setTimeout(() => navigate('/officer', { replace: true }), 1000);
        } catch (err) {
            setError(err.response?.data?.message || t('common.auth.reg_error_failed', 'Registration failed'));
        } finally {
            setLoading(false);
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const { data } = await api.post('/auth/officer/login', loginData);

            if (activeTab === 'Officer Login' && data.user.role === 'Admin') {
                toast.success('Logged in as Admin');
            } else if (activeTab === 'Admin Login' && data.user.role === 'Officer') {
                toast.success('Logged in as Officer');
            }

            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));

            if (data.user.role === 'Officer') navigate('/officer', { replace: true });
            else if (data.user.role === 'Admin') navigate('/admin', { replace: true });
        } catch (err) {
            if (!err.response) {
                setError(t('common.auth.login_error_server'));
            } else {
                setError(err.response?.data?.message || 'Authentication failed: Invalid credentials.');
            }
        } finally {
            setLoading(false);
        }
    };

    // Derive role group ('Officer' | 'Admin') and mode ('Login' | 'Registration') from activeTab
    const roleGroup = activeTab.startsWith('Admin') ? 'Admin' : 'Officer';
    const mode = activeTab === 'Officer Registration' ? 'Registration' : 'Login';

    const switchRoleOrMode = (nextRole, nextMode) => {
        if (nextRole === 'Admin') {
            setActiveTab('Admin Login');
        } else {
            setActiveTab(`Officer ${nextMode}`);
        }
        setError('');
    };

    const renderForm = () => {
        if (activeTab === 'Officer Registration') {
            return (
                <form onSubmit={handleOfficerSubmit} className="space-y-4">
                    <Input
                        label={t('common.auth.full_name_label')}
                        type="text"
                        required
                        autoComplete="name"
                        icon={<User size={18} />}
                        placeholder={t('common.auth.full_name_placeholder')}
                        value={regOfficerData.name}
                        onChange={(e) => setRegOfficerData({ ...regOfficerData, name: e.target.value })}
                    />

                    <Select
                        label={t('officer_auth.department', 'Department')}
                        required
                        icon={<Building2 size={18} />}
                        value={regOfficerData.departmentId}
                        onChange={(e) => setRegOfficerData({ ...regOfficerData, departmentId: e.target.value })}
                    >
                        <option value="" disabled>{t('officer_auth.select_department', 'Select Department')}</option>
                        {departments.map((dep) => (
                            <option key={dep._id} value={dep._id}>{dep.departmentName}</option>
                        ))}
                    </Select>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input
                            label={t('officer_auth.contact_number', 'Contact Number')}
                            type="tel"
                            required
                            autoComplete="tel"
                            icon={<Phone size={18} />}
                            placeholder={t('common.auth.phone_placeholder')}
                            value={regOfficerData.phone}
                            onChange={(e) => setRegOfficerData({ ...regOfficerData, phone: e.target.value })}
                        />
                        <Input
                            label={t('common.auth.email_label', 'Email')}
                            type="email"
                            required
                            autoComplete="username"
                            icon={<Mail size={18} />}
                            placeholder="officer@gov.in"
                            value={regOfficerData.email}
                            onChange={(e) => setRegOfficerData({ ...regOfficerData, email: e.target.value })}
                        />
                    </div>

                    <Input
                        label={t('common.auth.password_label', 'Password')}
                        type={showOfficerPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        icon={<Lock size={18} />}
                        placeholder={t('common.auth.password_placeholder')}
                        value={regOfficerData.password}
                        onChange={(e) => setRegOfficerData({ ...regOfficerData, password: e.target.value })}
                        rightElement={
                            <button
                                type="button"
                                onClick={() => setShowOfficerPassword((prev) => !prev)}
                                aria-label={showOfficerPassword ? t('common.actions.hide_password', 'Hide password') : t('common.actions.show_password', 'Show password')}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                            >
                                {showOfficerPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        }
                    />

                    <Input
                        label={t('officer_auth.invite_code', 'Invite code')}
                        type={showInviteCode ? 'text' : 'password'}
                        required
                        autoComplete="off"
                        icon={<KeyRound size={18} />}
                        placeholder={t('officer_auth.invite_code_placeholder', 'Enter official invite code')}
                        value={inviteCode}
                        onChange={(e) => setInviteCode(e.target.value)}
                        rightElement={
                            <button
                                type="button"
                                onClick={() => setShowInviteCode((prev) => !prev)}
                                aria-label={showInviteCode ? t('common.actions.hide_password', 'Hide password') : t('common.actions.show_password', 'Show password')}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                            >
                                {showInviteCode ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        }
                    />

                    <Button type="submit" loading={loading} className="w-full" size="lg">
                        {t('officer_auth.register_duty_btn', 'Register for Duty')}
                    </Button>
                </form>
            );
        }

        return (
            <form onSubmit={handleLogin} className="space-y-4">
                <Input
                    label={t('common.auth.email_label', 'Email')}
                    type="email"
                    required
                    autoComplete="username"
                    icon={<Mail size={18} />}
                    placeholder={t('common.auth.email_placeholder')}
                    value={loginData.email}
                    onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                />

                <Input
                    label={t('common.auth.password_label', 'Password')}
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    icon={<Lock size={18} />}
                    placeholder={t('common.auth.password_placeholder')}
                    value={loginData.password}
                    onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                    labelAction={
                        <Link to="/officer/forgot-password" className="text-xs font-semibold text-[#1D4ED8] hover:underline py-1">
                            {t('officer_auth.forgot_password', 'Forgot Password?')}
                        </Link>
                    }
                    rightElement={
                        <button
                            type="button"
                            onClick={() => setShowLoginPassword((prev) => !prev)}
                            aria-label={showLoginPassword ? t('common.actions.hide_password', 'Hide password') : t('common.actions.show_password', 'Show password')}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                        >
                            {showLoginPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    }
                />

                <label className="inline-flex items-center gap-2.5 cursor-pointer min-h-[40px]">
                    <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-[#1E3A8A] focus:ring-[#1D4ED8]"
                    />
                    <span className="text-xs font-semibold text-slate-700">
                        {t('officer_auth.remember_me', 'Remember me')}
                    </span>
                </label>

                <Button type="submit" loading={loading} className="w-full" size="lg">
                    {t('officer_auth.login_btn', 'Log in to portal')}
                </Button>
            </form>
        );
    };

    return (
        <AuthLayout
            title={roleGroup === 'Admin' ? t('officer_auth.tabs.admin_login', 'Admin login') : t('officer_auth.tabs.officer_login', 'Officer login')}
            subtitle={t('common.auth.authorized_staff_only', 'Authorized department staff only')}
            maxWidth="max-w-lg"
            backTo="/"
            fallbackPath="/"
            icon={<Shield size={28} className="text-[#1E3A8A]" aria-hidden="true" />}
        >
            {/* Primary Group Switcher (Officer vs Admin) + Officer Login/Register Toggle */}
            <div className="space-y-2.5 mb-5">
                <div role="tablist" aria-label="Portal role group" className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                    {[
                        { id: 'Officer', label: t('officer_auth.officer_group', 'Officer') },
                        { id: 'Admin', label: t('officer_auth.admin_group', 'Admin') },
                    ].map((group) => {
                        const selected = roleGroup === group.id;
                        return (
                            <button
                                key={group.id}
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                onClick={() => switchRoleOrMode(group.id, mode)}
                                className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-bold transition-colors ${
                                    selected
                                        ? 'bg-[#1E3A8A] text-white'
                                        : 'text-slate-700 hover:text-slate-900'
                                }`}
                            >
                                {group.label}
                            </button>
                        );
                    })}
                </div>

                {roleGroup === 'Officer' && (
                    <div role="tablist" aria-label="Authentication mode" className="grid grid-cols-2 gap-1.5 bg-slate-50 border border-slate-200 p-1 rounded-xl">
                        {[
                            { id: 'Login', label: t('officer_auth.mode_login', 'Login') },
                            { id: 'Registration', label: t('officer_auth.mode_register', 'Register') },
                        ].map((m) => {
                            const selected = mode === m.id;
                            return (
                                <button
                                    key={m.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={selected}
                                    onClick={() => switchRoleOrMode(roleGroup, m.id)}
                                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                        selected
                                            ? 'bg-white text-[#1E3A8A] border border-slate-200'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {m.label}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {error && (
                <div
                    role="alert"
                    className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-start gap-2.5 rounded-xl animate-shake"
                >
                    <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                    <span>{error}</span>
                </div>
            )}

            {renderForm()}

            <div className="flex items-center justify-center gap-6 mt-6 pt-5 border-t border-slate-200 text-xs font-semibold text-slate-600">
                <div className="flex items-center gap-1.5">
                    <ShieldCheck size={16} className="text-emerald-700" aria-hidden="true" />
                    <span>{t('officer_auth.secure_safe', 'Encrypted & Secure')}</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <Shield size={16} className="text-[#1E3A8A]" aria-hidden="true" />
                    <span>{t('officer_auth.gov_verified', 'Government Verified')}</span>
                </div>
            </div>
        </AuthLayout>
    );
};

export default OfficerPortal;
