import { useState, useId, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, Link } from 'react-router-dom';
import api from '../utils/api';
import { ShieldCheck, Eye, EyeOff, CheckCircle2, Zap } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import GoogleAuthButton from '../components/GoogleAuthButton';
import { Button, Input, FormField } from '../components/ui';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const getPasswordStrength = (pwd) => {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[A-Z]/.test(pwd)) score++;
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
    const passwordHintId = useId();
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
            errs.confirmPassword = t('common.auth.passwords_dont_match', "Passwords don't match.");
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

    const confirmMismatch = Boolean(confirmPassword && formData.password !== confirmPassword);

    const headlineBlock = (
        <div className="max-w-[460px] mx-auto lg:max-w-none lg:mx-0">
            <p className="text-[12px] font-medium uppercase tracking-[1px] text-[#1E3A8A] mb-2 leading-[1.4]">
                {t('common.auth.branding.portal_kicker', 'Citizen Grievance Portal')}
            </p>
            <h2 className="text-[22px] sm:text-[28px] font-semibold text-[#111827] leading-[1.25] mb-2">
                {t('common.auth.branding.register_hero_text')}
            </h2>
            <p className="text-[15px] text-[#4B5563] leading-[1.5] mb-0 lg:mb-4">
                {t('common.auth.branding.register_hero_sub_short', 'File a complaint, follow it live, and get it resolved faster.')}
            </p>
        </div>
    );

    const featureCards = (
        <div className="flex flex-col gap-[10px]">
            <FeatureRow
                icon={<ShieldCheck size={20} className="text-[#1E3A8A]" />}
                iconBg="bg-[#E0E7FF]"
                title={t('common.auth.branding.feature_secure_title', 'Secure profile')}
                desc={t('common.auth.branding.feature_secure_desc', 'Your identity and data stay private.')}
            />
            <FeatureRow
                icon={<CheckCircle2 size={20} className="text-[#15803D]" />}
                iconBg="bg-[#DCFCE7]"
                title={t('common.auth.branding.feature_tracking_title', 'Live tracking')}
                desc={t('common.auth.branding.feature_tracking_desc', 'See every status update in real time.')}
            />
            <FeatureRow
                icon={<Zap size={20} className="text-[#B45309]" />}
                iconBg="bg-[#FEF3C7]"
                title={t('common.auth.branding.feature_resolution_title', 'Fast resolution')}
                desc={t('common.auth.branding.feature_resolution_desc', 'Every complaint has a deadline for action.')}
            />
        </div>
    );

    return (
        <AuthLayout
            title={t('common.auth.create_account_title', 'Create your account')}
            subtitle={t('common.auth.create_account_subtitle', 'It takes less than a minute.')}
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
                    label={t('common.auth.full_name_short_label', 'Full name')}
                    type="text"
                    required
                    autoComplete="name"
                    placeholder={t('common.auth.full_name_short_placeholder', 'Your full name')}
                    value={formData.name}
                    error={fieldErrors.name}
                    onChange={(e) => {
                        setFormData({ ...formData, name: e.target.value });
                        if (fieldErrors.name) setFieldErrors({ ...fieldErrors, name: '' });
                    }}
                />

                <Input
                    label={t('common.auth.email_addr_label', 'Email')}
                    type="email"
                    required
                    autoComplete="email"
                    placeholder={t('common.auth.email_addr_placeholder', 'name@example.com')}
                    value={formData.email}
                    error={fieldErrors.email}
                    onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value });
                        if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: '' });
                    }}
                />

                <FormField
                    id={phoneId}
                    label={t('common.auth.phone_short_label', 'Phone number')}
                    required
                    error={fieldErrors.phone}
                >
                    <div className="flex items-center gap-2">
                        <span
                            className="inline-flex items-center justify-center h-[44px] px-[14px] rounded-[8px] border border-[#CBD5E1] bg-white text-[15px] text-[#4B5563] select-none shrink-0"
                            aria-hidden="true"
                        >
                            +91
                        </span>
                        <input
                            id={phoneId}
                            type="tel"
                            required
                            autoComplete="tel"
                            placeholder={t('common.auth.phone_short_placeholder', '10-digit number')}
                            value={formData.phone}
                            aria-invalid={Boolean(fieldErrors.phone)}
                            aria-describedby={fieldErrors.phone ? `${phoneId}-error` : undefined}
                            onChange={(e) => {
                                setFormData({ ...formData, phone: e.target.value });
                                if (fieldErrors.phone) setFieldErrors({ ...fieldErrors, phone: '' });
                            }}
                            className={`flex-1 min-w-0 h-[44px] rounded-[8px] border bg-white px-3.5 text-[16px] text-[#111827] placeholder:text-[#6B7280] transition-colors focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1E3A8A] focus-visible:outline-offset-2 ${
                                fieldErrors.phone
                                    ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                                    : 'border-[#CBD5E1] focus:border-[#1E3A8A]'
                            }`}
                        />
                    </div>
                </FormField>

                <div>
                    <Input
                        label={t('common.auth.password_secure_label', 'Password')}
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        placeholder={t('common.auth.password_placeholder')}
                        value={formData.password}
                        error={fieldErrors.password}
                        aria-describedby={passwordHintId}
                        onChange={(e) => {
                            setFormData({ ...formData, password: e.target.value });
                            if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: '' });
                        }}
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
                    <div className="mt-2">
                        <div className="flex gap-1" aria-hidden="true">
                            {[1, 2, 3, 4].map((step) => (
                                <div
                                    key={step}
                                    className={`flex-1 h-[4px] rounded-[2px] transition-colors ${
                                        step <= strength ? 'bg-[#2E8B57]' : 'bg-[#CBD5E1]'
                                    }`}
                                />
                            ))}
                        </div>
                        <p id={passwordHintId} className="text-[12px] text-[#4B5563] mt-1 leading-[1.4]">
                            {t('common.auth.password_hint', 'At least 8 characters, with a number.')}
                        </p>
                    </div>
                </div>

                <Input
                    label={t('common.auth.confirm_password_short', 'Confirm password')}
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    placeholder={t('common.auth.password_placeholder')}
                    value={confirmPassword}
                    error={confirmMismatch ? t('common.auth.passwords_dont_match', "Passwords don't match.") : fieldErrors.confirmPassword}
                    onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (fieldErrors.confirmPassword) setFieldErrors({ ...fieldErrors, confirmPassword: '' });
                    }}
                    rightElement={
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            aria-label={showConfirmPassword ? t('common.actions.hide_password', 'Hide password') : t('common.actions.show_password', 'Show password')}
                            className="h-[44px] w-[44px] flex items-center justify-center text-[#4B5563] hover:text-[#111827] rounded-[8px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1E3A8A] focus-visible:outline-offset-2"
                        >
                            {showConfirmPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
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
                            ? t('common.auth.creating_account_btn', 'Creating account...')
                            : t('common.auth.create_account_btn', 'Create account')}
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
                            onError={() => setError(t('common.auth.google_reg_failed'))}
                            text="signup_with"
                        />
                    </>
                )}
            </form>

            <div className="mt-4 text-center">
                <p className="text-[14px] text-[#4B5563] leading-[1.45]">
                    {t('common.auth.already_have_account')}{' '}
                    <Link
                        to="/citizen/login"
                        className="font-medium text-[#1E3A8A] hover:underline inline-flex items-center min-h-[44px] sm:min-h-[24px] py-1 rounded-[4px]"
                    >
                        {t('common.auth.login_btn_short', 'Log in')}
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

export default CitizenRegister;
