import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import api from '../utils/api';
import { Mail, Phone, Lock, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Button, Input } from '../components/ui';

const CitizenForgotPassword = () => {
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const prefilledEmail = queryParams.get('email') || '';

    const [formData, setFormData] = useState({
        email: prefilledEmail,
        phone: '',
        newPassword: '',
        confirmPassword: '',
        emailOptIn: true,
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [passwordStrength, setPasswordStrength] = useState(0);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState({ type: '', message: '' });
    const { t } = useTranslation();
    const navigate = useNavigate();

    const checkPasswordStrength = (password) => {
        let strength = 0;
        if (password.length > 7) strength++;
        if (/[A-Z]/.test(password) && /[0-9]/.test(password)) strength++;
        if (/[^A-Za-z0-9]/.test(password)) strength++;
        return strength;
    };

    useEffect(() => {
        setPasswordStrength(checkPasswordStrength(formData.newPassword));
    }, [formData.newPassword]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (formData.newPassword !== formData.confirmPassword) {
            return setStatus({ type: 'error', message: t('common.auth.passwords_mismatch') });
        }
        if (passwordStrength < 1) {
            return setStatus({ type: 'error', message: t('common.auth.password_weak') });
        }

        setLoading(true);
        setStatus({ type: '', message: '' });

        try {
            const { data } = await api.post('/auth/reset-password', {
                email: formData.email,
                phone: formData.phone,
                newPassword: formData.newPassword,
                emailOptIn: formData.emailOptIn,
            });
            setStatus({ type: 'success', message: data.message || t('common.auth.reset_success') });
            setTimeout(() => navigate('/citizen/login'), 3000);
        } catch (error) {
            setStatus({ type: 'error', message: error.response?.data?.message || t('common.auth.reset_failed') });
        } finally {
            setLoading(false);
        }
    };

    const getStrengthColor = () => {
        if (passwordStrength === 0) return 'bg-slate-200';
        if (passwordStrength === 1) return 'bg-red-500';
        if (passwordStrength === 2) return 'bg-amber-500';
        return 'bg-emerald-600';
    };

    const getStrengthText = () => {
        if (passwordStrength === 0) return t('common.auth.strength_levels.too_weak');
        if (passwordStrength === 1) return t('common.auth.strength_levels.weak');
        if (passwordStrength === 2) return t('common.auth.strength_levels.medium');
        return t('common.auth.strength_levels.strong');
    };

    return (
        <AuthLayout
            title={t('common.auth.reset_password')}
            subtitle={t('common.auth.verify_identity')}
            fallbackPath="/citizen/login"
            maxWidth="max-w-md"
        >
            {status.message && (
                <div
                    role="alert"
                    className={`p-3.5 rounded-xl mb-5 flex items-start gap-2.5 border text-sm font-medium ${
                        status.type === 'success'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-red-50 text-red-800 border-red-200 animate-shake'
                    }`}
                >
                    {status.type === 'success' ? (
                        <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-600" aria-hidden="true" />
                    ) : (
                        <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                    )}
                    <span>{status.message}</span>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <Input
                        label={t('common.auth.registered_email')}
                        type="email"
                        required
                        autoComplete="email"
                        icon={<Mail size={18} />}
                        placeholder={t('common.auth.email_placeholder')}
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />

                    <label className="inline-flex items-center gap-2.5 mt-3 cursor-pointer min-h-[40px]">
                        <input
                            type="checkbox"
                            className="w-4 h-4 rounded border-slate-300 text-[#1E3A8A] focus:ring-[#1D4ED8]"
                            checked={formData.emailOptIn}
                            onChange={(e) => setFormData({ ...formData, emailOptIn: e.target.checked })}
                        />
                        <span className="text-xs font-medium text-slate-600">
                            {t('common.auth.send_confirmation_email')}
                        </span>
                    </label>
                </div>

                <Input
                    label={t('common.auth.phone_label')}
                    type="tel"
                    required
                    autoComplete="tel"
                    icon={<Phone size={18} />}
                    placeholder={t('common.auth.phone_placeholder')}
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />

                <div>
                    <Input
                        label={t('common.auth.new_password')}
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        icon={<Lock size={18} />}
                        placeholder={t('common.auth.password_placeholder')}
                        value={formData.newPassword}
                        onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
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
                    {formData.newPassword && (
                        <div className="mt-2 space-y-1.5">
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-500 font-medium">{t('common.auth.strength')}</span>
                                <span className={`font-semibold ${passwordStrength === 3 ? 'text-emerald-700' : 'text-slate-600'}`}>
                                    {getStrengthText()}
                                </span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-1">
                                {[1, 2, 3].map((step) => (
                                    <div
                                        key={step}
                                        className={`h-full flex-1 transition-all duration-300 ${step <= passwordStrength ? getStrengthColor() : 'bg-transparent'}`}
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
                    value={formData.confirmPassword}
                    error={
                        formData.confirmPassword && formData.newPassword !== formData.confirmPassword
                            ? t('common.auth.passwords_mismatch')
                            : ''
                    }
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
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
                    disabled={status.type === 'success'}
                    className="w-full"
                    size="lg"
                >
                    {t('common.auth.update_password_btn')}
                </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-200 text-center">
                <Link
                    to="/citizen/login"
                    className="inline-flex items-center justify-center min-h-[44px] px-4 text-sm font-semibold text-[#1D4ED8] hover:underline"
                >
                    {t('common.auth.return_login')}
                </Link>
            </div>
        </AuthLayout>
    );
};

export default CitizenForgotPassword;
