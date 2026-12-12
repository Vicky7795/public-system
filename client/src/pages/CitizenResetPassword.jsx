import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';
import { Lock, Eye, EyeOff, CheckCircle2, ArrowLeft, AlertCircle } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Button, Input } from '../components/ui';

const getStrength = (pwd) => {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
};

const CitizenResetPassword = () => {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token');

    const [form, setForm] = useState({ newPassword: '', confirmPassword: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState(
        token ? '' : t('common.auth.reset_link_invalid', 'Invalid or missing reset link. Please request a new one.')
    );

    const strength = getStrength(form.newPassword);
    const strengthColors = ['bg-slate-200', 'bg-red-500', 'bg-amber-500', 'bg-emerald-600'];
    const strengthLabels = [
        t('common.auth.strength_levels.too_weak'),
        t('common.auth.strength_levels.weak'),
        t('common.auth.strength_levels.medium'),
        t('common.auth.strength_levels.strong'),
    ];

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!token) {
            return setError(t('common.auth.reset_link_invalid', 'Invalid or missing reset link. Please request a new one.'));
        }
        if (form.newPassword.length < 6) {
            return setError(t('common.validation.password_min', 'Password must be at least 6 characters.'));
        }
        if (form.newPassword !== form.confirmPassword) {
            return setError(t('common.auth.passwords_mismatch'));
        }

        setLoading(true);
        setError('');
        try {
            await api.post('/auth/reset-password', { token, newPassword: form.newPassword });
            setSuccess(true);
            setTimeout(() => navigate('/citizen/login', { replace: true }), 3500);
        } catch (err) {
            setError(err.response?.data?.message || t('common.auth.reset_failed'));
        } finally {
            setLoading(false);
        }
    };

    const mismatch = form.confirmPassword && form.newPassword !== form.confirmPassword;

    return (
        <AuthLayout
            title={t('common.auth.reset_password')}
            subtitle={t('common.auth.set_new_password_subtitle', 'Choose a new password for your Citizen account.')}
            backTo="/citizen/login"
            fallbackPath="/citizen/login"
            maxWidth="max-w-md"
        >
            {!success ? (
                <>
                    {error && (
                        <div role="alert" className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-start gap-2.5 rounded-xl animate-shake">
                            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <Input
                                label={t('common.auth.new_password')}
                                type={showPassword ? 'text' : 'password'}
                                required
                                autoComplete="new-password"
                                icon={<Lock size={18} />}
                                placeholder={t('common.auth.password_placeholder')}
                                value={form.newPassword}
                                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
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
                            {form.newPassword && (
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
                            value={form.confirmPassword}
                            error={mismatch ? t('common.auth.passwords_mismatch') : ''}
                            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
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

                        <Button type="submit" loading={loading} disabled={!token} className="w-full" size="lg">
                            {t('common.auth.update_password_btn')}
                        </Button>
                    </form>

                    {!token && (
                        <div className="mt-4 text-center">
                            <Link
                                to="/citizen/forgot-password"
                                className="inline-flex items-center justify-center min-h-[40px] text-xs font-semibold text-[#1D4ED8] hover:underline"
                            >
                                {t('common.auth.reset_link_expired_action', 'Request New Reset Link')}
                            </Link>
                        </div>
                    )}
                </>
            ) : (
                <div className="text-center py-4 space-y-4">
                    <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
                        <CheckCircle2 className="text-emerald-700" size={32} aria-hidden="true" />
                    </div>
                    <p className="text-sm text-slate-700 font-medium leading-relaxed">
                        {t('common.auth.reset_success')}
                    </p>
                    <Link
                        to="/citizen/login"
                        className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-semibold text-sm hover:bg-[#1D4ED8] transition-colors"
                    >
                        {t('common.auth.return_login')}
                    </Link>
                </div>
            )}

            <div className="mt-6 pt-4 border-t border-slate-200 text-center">
                <Link
                    to="/citizen/login"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 text-sm font-semibold text-slate-700 hover:text-[#1E3A8A]"
                >
                    <ArrowLeft size={16} aria-hidden="true" />
                    {t('common.auth.return_login')}
                </Link>
            </div>
        </AuthLayout>
    );
};

export default CitizenResetPassword;
