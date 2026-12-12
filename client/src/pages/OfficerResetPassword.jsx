import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';
import { Lock, Eye, EyeOff, CheckCircle2, ArrowLeft, AlertCircle } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Button, Input } from '../components/ui';

const OfficerResetPassword = () => {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token');

    const [form, setForm] = useState({ newPassword: '', confirmPassword: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    const getStrength = (pwd) => {
        if (!pwd) return { level: 0, label: '', color: '' };
        let score = 0;
        if (pwd.length >= 8) score++;
        if (/[A-Z]/.test(pwd)) score++;
        if (/[0-9]/.test(pwd)) score++;
        if (/[^A-Za-z0-9]/.test(pwd)) score++;
        const levels = [
            { level: 0, label: '', color: '' },
            { level: 1, label: 'Weak', color: 'bg-red-500' },
            { level: 2, label: 'Fair', color: 'bg-amber-500' },
            { level: 3, label: 'Good', color: 'bg-blue-600' },
            { level: 4, label: 'Strong', color: 'bg-emerald-600' },
        ];
        return levels[score];
    };

    const strength = getStrength(form.newPassword);

    useEffect(() => {
        if (!token) {
            setError(t('officer_auth.invalid_token', 'Invalid or missing reset token. Please request a new reset link.'));
        }
    }, [token, t]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.newPassword !== form.confirmPassword) {
            return setError(t('common.auth.passwords_mismatch'));
        }
        if (form.newPassword.length < 6) {
            return setError(t('common.validation.password_min', 'Password must be at least 6 characters.'));
        }
        setLoading(true);
        setError('');
        try {
            await api.post('/auth/reset-password', { token, newPassword: form.newPassword });
            setSuccess(true);
            setTimeout(() => navigate('/officer/login', { replace: true }), 4000);
        } catch (err) {
            setError(err.response?.data?.message || 'Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title={t('officer_auth.new_pwd_title', 'Set New Password')}
            subtitle={t('officer_auth.recovery_subtitle', 'Officer & Admin Account Reset')}
            backTo="/officer/login"
            fallbackPath="/officer/login"
            maxWidth="max-w-md"
        >
            {!success ? (
                <>
                    {error && (
                        <div role="alert" className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-start gap-2 rounded-xl">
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
                                    <div className="flex gap-1">
                                        {[1, 2, 3, 4].map((i) => (
                                            <div key={i} className={`flex-1 h-1.5 rounded-full transition-all ${i <= strength.level ? strength.color : 'bg-slate-200'}`} />
                                        ))}
                                    </div>
                                    <p className="text-xs font-semibold text-slate-600">{strength.label} password</p>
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
                            error={
                                form.confirmPassword && form.newPassword !== form.confirmPassword
                                    ? t('common.auth.passwords_mismatch')
                                    : ''
                            }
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
                            {t('officer_auth.reset_pwd_btn', 'Reset Password')}
                        </Button>
                    </form>
                </>
            ) : (
                <div className="text-center py-4 space-y-4">
                    <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
                        <CheckCircle2 className="text-emerald-700" size={32} aria-hidden="true" />
                    </div>
                    <h2 className="font-bold text-slate-900 text-lg">
                        {t('officer_auth.done_title', 'Password Reset Complete')}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                        {t('officer_auth.reset_complete_desc', 'Your password has been updated successfully. You can now sign in with your new credentials.')}
                    </p>
                    <Link
                        to="/officer/login"
                        className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-semibold text-sm hover:bg-[#1D4ED8] transition-colors"
                    >
                        {t('officer_auth.go_to_login', 'Go to Login')}
                    </Link>
                </div>
            )}

            <div className="mt-6 pt-5 border-t border-slate-200 text-center">
                <Link
                    to="/officer/login"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 text-sm font-semibold text-slate-700 hover:text-[#1E3A8A]"
                >
                    <ArrowLeft size={16} aria-hidden="true" />
                    {t('officer_auth.back_to_login', 'Back to Officer Login')}
                </Link>
            </div>
        </AuthLayout>
    );
};

export default OfficerResetPassword;
