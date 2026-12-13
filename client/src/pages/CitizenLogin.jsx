import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, Link } from 'react-router-dom';
import api from '../utils/api';
import { ShieldCheck, Eye, EyeOff, CheckCircle2, Zap } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import GoogleAuthButton from '../components/GoogleAuthButton';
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
            if (currentRole === 'Officer') navigate('/officer', { replace: true });
            else if (currentRole === 'Admin') navigate('/admin', { replace: true });
            else navigate('/dashboard', { replace: true });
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
            navigate('/dashboard', { replace: true });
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
                navigate('/dashboard', { replace: true });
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

    const headlineBlock = (
        <div className="max-w-[460px] mx-auto lg:max-w-none lg:mx-0">
            <p className="text-[12px] font-medium uppercase tracking-[1px] text-[#1E3A8A] mb-2 leading-[1.4]">
                {t('common.auth.branding.portal_kicker', 'Citizen Grievance Portal')}
            </p>
            <h2 className="text-[22px] sm:text-[28px] font-semibold text-[#111827] leading-[1.25] mb-2">
                {t('common.auth.branding.empowering_text')}
            </h2>
            <p className="text-[15px] text-[#4B5563] leading-[1.5] mb-0 lg:mb-4">
                {t('common.auth.branding.unified_platform')}
            </p>
        </div>
    );

    const featureCards = (
        <div className="flex flex-col gap-[10px]">
            <FeatureRow
                icon={<ShieldCheck size={20} className="text-[#1E3A8A]" />}
                iconBg="bg-[#E0E7FF]"
                title={t('common.auth.branding.security_title')}
                desc={t('common.auth.branding.security_desc')}
            />
            <FeatureRow
                icon={<CheckCircle2 size={20} className="text-[#15803D]" />}
                iconBg="bg-[#DCFCE7]"
                title={t('common.auth.branding.tracking_title')}
                desc={t('common.auth.branding.tracking_desc')}
            />
            <FeatureRow
                icon={<Zap size={20} className="text-[#B45309]" />}
                iconBg="bg-[#FEF3C7]"
                title={t('common.auth.branding.resolution_title')}
                desc={t('common.auth.branding.resolution_desc')}
            />
        </div>
    );

    return (
        <AuthLayout
            title={t('common.auth.citizen_login')}
            subtitle={t('common.auth.access_securely')}
            headlineBlock={headlineBlock}
            featureCards={featureCards}
        >
            {error && (
                <div
                    role="alert"
                    className="bg-[#FEE2E2] border border-[#B91C1C]/30 text-[#B91C1C] p-3 mb-4 rounded-[8px] flex items-start gap-2 text-[13px] font-medium animate-shake leading-[1.4]"
                >
                    <ShieldCheck size={18} className="shrink-0 mt-0.5 text-[#B91C1C]" aria-hidden="true" />
                    <span>{error}</span>
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-3">
                <Input
                    label={t('common.auth.email_label', 'Email')}
                    type="email"
                    required
                    autoComplete="username"
                    placeholder={t('common.auth.email_addr_placeholder', 'name@example.com')}
                    value={formData.email}
                    error={fieldErrors.email}
                    onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value });
                        if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: '' });
                    }}
                />

                <Input
                    label={t('common.auth.password_label', 'Password')}
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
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
                            className="text-[13px] font-medium text-[#1E3A8A] hover:underline inline-flex items-center min-h-[44px] sm:min-h-0 -my-2 sm:my-0 py-1 rounded-[4px]"
                        >
                            {t('common.auth.forgot_password')}
                        </Link>
                    }
                    rightElement={
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? t('common.actions.hide_password', 'Hide password') : t('common.actions.show_password', 'Show password')}
                            className="h-[44px] w-[44px] flex items-center justify-center text-[#4B5563] hover:text-[#111827] rounded-[8px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1E3A8A] focus-visible:outline-offset-2"
                        >
                            {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                        </button>
                    }
                />

                <div className="pt-1">
                    <Button
                        type="submit"
                        loading={loading}
                        className="w-full"
                        size="lg"
                    >
                        {loading
                            ? t('common.auth.logging_in_btn', 'Logging in...')
                            : t('common.auth.login_btn_short', 'Log in')}
                    </Button>
                </div>

                {googleClientId && (
                    <>
                        <div className="flex items-center gap-3 my-[14px]">
                            <div className="flex-1 h-px bg-[#E5E7EB]" />
                            <span className="text-[13px] text-[#6B7280] leading-none">
                                {t('common.auth.or_divider', 'or')}
                            </span>
                            <div className="flex-1 h-px bg-[#E5E7EB]" />
                        </div>

                        <GoogleAuthButton
                            onSuccess={handleGoogleSuccess}
                            onError={() => setError(t('common.auth.google_failed'))}
                            text="continue_with"
                        />
                    </>
                )}
            </form>

            <div className="mt-4 text-center">
                <p className="text-[14px] text-[#4B5563] leading-[1.45]">
                    {t('common.auth.new_here', 'New here?')}{' '}
                    <Link
                        to="/citizen/register"
                        className="font-medium text-[#1E3A8A] hover:underline inline-flex items-center min-h-[44px] sm:min-h-[24px] py-1 rounded-[4px]"
                    >
                        {t('common.auth.create_account_link')}
                    </Link>
                </p>
            </div>
        </AuthLayout>
    );
};

const FeatureRow = ({ icon, iconBg, title, desc }) => (
    <div className="flex items-center gap-3 bg-white p-3 rounded-[10px] border border-[#E5E7EB]">
        <div className={`w-9 h-9 rounded-[10px] ${iconBg} flex items-center justify-center shrink-0`} aria-hidden="true">
            {icon}
        </div>
        <div className="min-w-0">
            <h3 className="text-[14px] font-medium text-[#111827] leading-[1.4]">{title}</h3>
            <p className="text-[13px] text-[#4B5563] leading-[1.45]">{desc}</p>
        </div>
    </div>
);

export default CitizenLogin;
