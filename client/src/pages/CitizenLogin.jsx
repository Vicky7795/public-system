import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import api from '../utils/api';
import { Mail, Lock, ShieldCheck, Eye, EyeOff, CheckCircle2, Zap, LogIn } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Button, Input } from '../components/ui';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const CitizenLogin = () => {
    const { t } = useTranslation();
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [fieldErrors, setFieldErrors] = useState({});
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem('token');
        let currentRole = null;
        try { currentRole = JSON.parse(localStorage.getItem('user'))?.role; } catch { currentRole = null; }

        if (token) {
            if (currentRole === 'Officer') navigate('/officer');
            else if (currentRole === 'Admin') navigate('/admin');
            else navigate('/dashboard');
        }
    }, [navigate]);

    const validate = () => {
        const errs = {};
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
            errs.email = t('common.validation.email_invalid', 'Please enter a valid email address.');
        }
        if (!formData.password) {
            errs.password = t('common.validation.required_field', 'This field is required.');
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
            const { data } = await api.post('/auth/citizen/login', formData);
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            navigate('/dashboard');
        } catch (err) {
            if (!err.response) {
                setError(t('common.auth.login_error_server'));
            } else if (err.response.status === 403) {
                setError(t('common.auth.login_error_official'));
            } else {
                setError(err.response?.data?.message || t('common.auth.login_error_failed'));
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

            if (data.user && data.user.role === 'Citizen') {
                navigate('/dashboard');
            } else if (data.user?.role === 'Admin' || data.user?.role === 'Officer') {
                setError(t('common.auth.login_error_official'));
                localStorage.removeItem('token');
                localStorage.removeItem('user');
            } else {
                setError(t('common.auth.google_failed'));
                localStorage.removeItem('token');
                localStorage.removeItem('user');
            }
        } catch (err) {
            setError(err.response?.data?.message || t('common.auth.google_failed'));
        } finally {
            setLoading(false);
        }
    };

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
                    {t('common.auth.branding.empowering_text')}
                </h2>
                <p className="text-base text-slate-600 leading-relaxed">
                    {t('common.auth.branding.unified_platform')}
                </p>
            </div>

            <div className="space-y-3">
                <FeatureRow
                    icon={<ShieldCheck size={20} className="text-[#1E3A8A]" />}
                    title={t('common.auth.branding.security_title')}
                    desc={t('common.auth.branding.security_desc')}
                />
                <FeatureRow
                    icon={<CheckCircle2 size={20} className="text-[#15803D]" />}
                    title={t('common.auth.branding.tracking_title')}
                    desc={t('common.auth.branding.tracking_desc')}
                />
                <FeatureRow
                    icon={<Zap size={20} className="text-[#D97706]" />}
                    title={t('common.auth.branding.resolution_title')}
                    desc={t('common.auth.branding.resolution_desc')}
                />
            </div>
        </div>
    );

    return (
        <AuthLayout
            title={t('common.auth.citizen_login')}
            subtitle={t('common.auth.access_securely')}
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
                    label={t('common.auth.email_label')}
                    type="email"
                    required
                    autoComplete="username"
                    icon={<Mail size={18} />}
                    placeholder={t('common.auth.email_placeholder')}
                    value={formData.email}
                    error={fieldErrors.email}
                    onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value });
                        if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: '' });
                    }}
                />

                <Input
                    label={t('common.auth.password_label')}
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    icon={<Lock size={18} />}
                    placeholder={t('common.auth.password_placeholder')}
                    value={formData.password}
                    error={fieldErrors.password}
                    onChange={(e) => {
                        setFormData({ ...formData, password: e.target.value });
                        if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: '' });
                    }}
                    labelAction={
                        <Link
                            to="/citizen/forgot-password"
                            className="text-xs font-semibold text-[#1D4ED8] hover:underline py-1"
                        >
                            {t('common.auth.forgot_password')}
                        </Link>
                    }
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

                <Button
                    type="submit"
                    loading={loading}
                    icon={<LogIn size={18} />}
                    className="w-full"
                    size="lg"
                >
                    {t('common.auth.login_btn_short', 'Log in')}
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
                                onError={() => setError(t('common.auth.google_failed'))}
                                theme="outline"
                                shape="pill"
                                text="continue_with"
                                width="280"
                            />
                        </div>
                    </>
                )}
            </form>

            <div className="mt-6 pt-5 border-t border-slate-200 text-center space-y-2">
                <p className="text-xs text-slate-600">
                    {t('common.auth.new_here', 'New here?')}{' '}
                    <Link
                        to="/citizen/register"
                        className="font-bold text-[#1D4ED8] hover:text-[#1E3A8A] hover:underline inline-flex items-center min-h-[36px]"
                    >
                        {t('common.auth.create_account_link')}
                    </Link>
                </p>
                <div>
                    <Link
                        to="/officer/login"
                        className="inline-flex items-center justify-center min-h-[36px] text-xs font-semibold text-slate-600 hover:text-[#1E3A8A] hover:underline"
                    >
                        {t('common.auth.officer_login_link', 'Officer login')}
                    </Link>
                </div>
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

export default CitizenLogin;
