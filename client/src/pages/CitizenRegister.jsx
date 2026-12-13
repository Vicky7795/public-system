import { useState, useId, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import api from '../utils/api';
import { User, Mail, Lock, ShieldCheck, Eye, EyeOff, ArrowRight, CheckCircle2, Zap } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Button, Input, FormField } from '../components/ui';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const getPasswordStrength = (pwd) => {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
};

const CitizenRegister = () => {
    const { t } = useTranslation();
    const [formData, setFormData] = useState({ name: '', phone: '', email: '', password: '', role: 'Citizen' });
    const [confirmPassword, setConfirmPassword] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const phoneId = useId();
    const navigate = useNavigate();

    useEffect(() => {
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

    const strength = getPasswordStrength(formData.password);

    const validate = () => {
        const errs = {};
        if (!formData.name.trim()) {
            errs.name = t('common.validation.required_field', 'This field is required.');
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
            errs.email = t('common.validation.email_invalid', 'Please enter a valid email address.');
        }
        if (!/^[0-9+\-\s]{10,15}$/.test(formData.phone.trim())) {
            errs.phone = t('common.validation.phone_invalid', 'Please enter a valid 10-digit phone number.');
        }
        if (formData.password.length < 6) {
            errs.password = t('common.validation.password_min', 'Password must be at least 6 characters.');
        }
        if (formData.password !== confirmPassword) {
            errs.confirmPassword = t('common.auth.passwords_mismatch');
        }
        setFieldErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;
        setLoading(true);
        setError('');
        try {
            const { data } = await api.post('/auth/register', formData);
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            navigate('/dashboard', { replace: true });
        } catch (err) {
            if (!err.response) {
                setError(t('common.auth.login_error_server'));
            } else {
                setError(err.response?.data?.message || t('common.auth.reg_error_failed'));
            }
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSuccess = async (response) => {
        setLoading(true);
        setError('');
        try {
            const { data } = await api.post('/auth/google', { credential: response.credential });
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            navigate('/dashboard', { replace: true });
        } catch (err) {
            setError(err.response?.data?.message || t('common.auth.google_reg_failed'));
        } finally {
            setLoading(false);
        }
    };

    const strengthColors = ['bg-slate-200', 'bg-red-500', 'bg-amber-500', 'bg-emerald-600'];
    const strengthLabels = [
        t('common.auth.strength_levels.too_weak'),
        t('common.auth.strength_levels.weak'),
        t('common.auth.strength_levels.medium'),
        t('common.auth.strength_levels.strong'),
    ];

    const confirmMismatch = confirmPassword && formData.password !== confirmPassword;

    const sidePanel = (
        <div className="space-y-6 pr-2">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-xl border border-slate-200">
                    <img src="/logo.png" alt={t('common.branding.government')} className="h-11 w-11 object-contain" />
                </div>
                <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">{t('common.branding.government')}</p>
                    <h2 className="text-lg font-bold text-slate-900">{t('common.auth.branding.title')}</h2>
                </div>
            </div>

            <div className="space-y-2.5">
                <h2 className="text-3xl font-extrabold text-slate-900 leading-tight">
                    {t('common.auth.branding.register_hero_text')}
                </h2>
                <p className="text-base text-slate-600 leading-relaxed">
                    {t('common.auth.branding.register_hero_sub')}
                </p>
            </div>

            <div className="space-y-3">
                <FeatureRow
                    icon={<ShieldCheck size={20} className="text-[#1E3A8A]" />}
                    title={t('common.auth.branding.secure_profile_title')}
                    desc={t('common.auth.branding.secure_profile_desc')}
                />
                <FeatureRow
                    icon={<CheckCircle2 size={20} className="text-[#15803D]" />}
                    title={t('common.auth.branding.direct_engagement_title')}
                    desc={t('common.auth.branding.direct_engagement_desc')}
                />
                <FeatureRow
                    icon={<Zap size={20} className="text-[#D97706]" />}
                    title={t('common.auth.branding.fast_track_title')}
                    desc={t('common.auth.branding.fast_track_desc')}
                />
            </div>
        </div>
    );

    return (
        <AuthLayout
            title={t('common.auth.register')}
            subtitle={t('common.auth.register_subtitle')}
            backTo="/"
            sidePanel={sidePanel}
        >
            {error && (
                <div
                    role="alert"
                    className="bg-red-50 border border-red-200 text-red-800 p-3.5 mb-5 rounded-xl flex items-start gap-2.5 text-sm font-medium animate-shake"
                >
                    <ShieldCheck size={18} className="shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                    <span>{error}</span>
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <Input
                    label={t('common.auth.full_name_label')}
                    type="text"
                    required
                    autoComplete="name"
                    icon={<User size={18} />}
                    placeholder={t('common.auth.full_name_placeholder')}
                    value={formData.name}
                    error={fieldErrors.name}
                    onChange={(e) => {
                        setFormData({ ...formData, name: e.target.value });
                        if (fieldErrors.name) setFieldErrors({ ...fieldErrors, name: '' });
                    }}
                />

                <Input
                    label={t('common.auth.email_addr_label')}
                    type="email"
                    required
                    autoComplete="email"
                    icon={<Mail size={18} />}
                    placeholder={t('common.auth.email_addr_placeholder')}
                    value={formData.email}
                    error={fieldErrors.email}
                    onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value });
                        if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: '' });
                    }}
                />

                <FormField
                    id={phoneId}
                    label={t('common.auth.phone_label')}
                    required
                    error={fieldErrors.phone}
                >
                    <div className={`flex items-stretch rounded-xl border overflow-hidden bg-white transition-colors ${
                        fieldErrors.phone
                            ? 'border-red-500 focus-within:ring-2 focus-within:ring-red-500/15'
                            : 'border-slate-300 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/15'
                    }`}>
                        <span className="inline-flex items-center px-3 bg-slate-100 border-r border-slate-300 text-sm font-semibold text-slate-700 select-none">
                            +91
                        </span>
                        <input
                            id={phoneId}
                            type="tel"
                            required
                            autoComplete="tel"
                            placeholder="9876543210"
                            value={formData.phone}
                            aria-invalid={Boolean(fieldErrors.phone)}
                            onChange={(e) => {
                                setFormData({ ...formData, phone: e.target.value });
                                if (fieldErrors.phone) setFieldErrors({ ...fieldErrors, phone: '' });
                            }}
                            className="flex-1 min-h-[44px] px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
                        />
                    </div>
                </FormField>

                <div>
                    <Input
                        label={t('common.auth.password_secure_label')}
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        icon={<Lock size={18} />}
                        placeholder={t('common.auth.password_placeholder')}
                        value={formData.password}
                        error={fieldErrors.password}
                        onChange={(e) => {
                            setFormData({ ...formData, password: e.target.value });
                            if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: '' });
                        }}
                        rightElement={
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? t('common.actions.hide_password', 'Hide password') : t('common.actions.show_password', 'Show password')}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        }
                    />
                    {formData.password && (
                        <div className="mt-2 space-y-1">
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-500 font-medium">{t('common.auth.strength')}</span>
                                <span className={`font-semibold ${strength === 3 ? 'text-emerald-700' : 'text-slate-600'}`}>
                                    {strengthLabels[strength]}
                                </span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-1">
                                {[1, 2, 3].map((step) => (
                                    <div
                                        key={step}
                                        className={`h-full flex-1 transition-all ${step <= strength ? strengthColors[strength] : 'bg-transparent'}`}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <Input
                    label={t('common.auth.confirm_password')}
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    icon={<Lock size={18} />}
                    placeholder={t('common.auth.password_placeholder')}
                    value={confirmPassword}
                    error={confirmMismatch ? t('common.auth.passwords_mismatch') : fieldErrors.confirmPassword}
                    onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (fieldErrors.confirmPassword) setFieldErrors({ ...fieldErrors, confirmPassword: '' });
                    }}
                    rightElement={
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            aria-label={showConfirmPassword ? t('common.actions.hide_password', 'Hide password') : t('common.actions.show_password', 'Show password')}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                        >
                            {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    }
                />

                <Button
                    type="submit"
                    loading={loading}
                    icon={<ArrowRight size={18} />}
                    className="w-full"
                    size="lg"
                >
                    {t('common.auth.create_account_btn', 'Create account')}
                </Button>

                {googleClientId && (
                    <>
                        <div className="relative py-2">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-slate-200" />
                            </div>
                            <div className="relative flex justify-center text-xs font-medium text-slate-500">
                                <span className="bg-white px-3">{t('common.auth.or_divider', 'or')}</span>
                            </div>
                        </div>

                        <div className="flex justify-center w-full overflow-hidden">
                            <GoogleLogin
                                onSuccess={handleGoogleSuccess}
                                onError={() => setError(t('common.auth.google_reg_failed'))}
                                theme="outline"
                                shape="pill"
                                text="signup_with"
                                width="280"
                            />
                        </div>
                    </>
                )}
            </form>

            <div className="mt-6 pt-5 border-t border-slate-200 text-center">
                <p className="text-xs text-slate-600">
                    {t('common.auth.already_have_account')}{' '}
                    <Link
                        to="/citizen/login"
                        className="font-bold text-[#1D4ED8] hover:text-[#1E3A8A] hover:underline inline-flex items-center min-h-[36px]"
                    >
                        {t('common.auth.sign_in_instead')}
                    </Link>
                </p>
            </div>
        </AuthLayout>
    );
};

const FeatureRow = ({ icon, title, desc }) => (
    <div className="flex items-start gap-3.5 bg-white p-4 rounded-xl border border-slate-200">
        <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0" aria-hidden="true">
            {icon}
        </div>
        <div>
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{desc}</p>
        </div>
    </div>
);

export default CitizenRegister;
