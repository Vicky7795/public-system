import { useState, useId } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';
import { Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Button, Input } from '../components/ui';

const getStrength = (pwd) => {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
};

const CitizenResetPassword = () => {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token');
    const passwordHintId = useId();

    const [form, setForm] = useState({ newPassword: '', confirmPassword: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState(
        token ? '' : t('common.auth.reset_link_invalid', 'Invalid or missing reset link. Please request a new one.')
    );

    const strength = getStrength(form.newPassword);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!token) {
            return setError(t('common.auth.reset_link_invalid', 'Invalid or missing reset link. Please request a new one.'));
        }
        if (form.newPassword.length < 6) {
            return setError(t('common.validation.password_min', 'Password must be at least 6 characters.'));
        }
        if (form.newPassword !== form.confirmPassword) {
            return setError(t('common.auth.passwords_dont_match', "Passwords don't match."));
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

    const mismatch = Boolean(form.confirmPassword && form.newPassword !== form.confirmPassword);

    return (
        <AuthLayout
            title={t('common.auth.reset_password')}
            subtitle={t('common.auth.set_new_password_subtitle', 'Choose a new password for your Citizen account.')}
            backTo="/citizen/login"
            fallbackPath="/citizen/login"
            maxWidth="max-w-[460px]"
        >
            {!success ? (
                <>
                    {error && (
                        <div role="alert" className="mb-4 p-3 bg-[#FEE2E2] border border-[#B91C1C]/30 text-[#B91C1C] text-[13px] font-medium flex items-start gap-2 rounded-[8px] animate-shake leading-[1.4]">
                            <AlertCircle className="h-[18px] w-[18px] shrink-0 mt-0.5 text-[#B91C1C]" aria-hidden="true" />
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-3">
                        <div>
                            <Input
                                label={t('common.auth.new_password')}
                                type={showPassword ? 'text' : 'password'}
                                required
                                autoComplete="new-password"
                                placeholder={t('common.auth.password_placeholder')}
                                value={form.newPassword}
                                aria-describedby={passwordHintId}
                                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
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
                            value={form.confirmPassword}
                            error={mismatch ? t('common.auth.passwords_dont_match', "Passwords don't match.") : ''}
                            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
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
                            <Button type="submit" loading={loading} disabled={!token} className="w-full" size="lg">
                                {t('common.auth.update_password_btn')}
                            </Button>
                        </div>
                    </form>

                    {!token && (
                        <div className="mt-3 text-center">
                            <Link
                                to="/citizen/forgot-password"
                                className="inline-flex items-center justify-center min-h-[44px] px-3 text-[13px] font-medium text-[#1E3A8A] hover:underline rounded-[8px]"
                            >
                                {t('common.auth.reset_link_expired_action', 'Request New Reset Link')}
                            </Link>
                        </div>
                    )}
                </>
            ) : (
                <div className="text-center py-4 space-y-4">
                    <div className="w-14 h-14 bg-[#DCFCE7] rounded-full flex items-center justify-center mx-auto border border-[#15803D]/25">
                        <CheckCircle2 className="text-[#15803D]" size={28} aria-hidden="true" />
                    </div>
                    <p className="text-[14px] text-[#111827] font-medium leading-[1.45]">
                        {t('common.auth.reset_success')}
                    </p>
                    <Link
                        to="/citizen/login"
                        className="inline-flex items-center justify-center min-h-[48px] w-full px-5 rounded-[8px] bg-[#1E3A8A] text-white font-medium text-[16px] hover:bg-[#172E6E] transition-colors"
                    >
                        {t('common.auth.return_login')}
                    </Link>
                </div>
            )}

            <div className="mt-4 text-center">
                <Link
                    to="/citizen/login"
                    className="inline-flex items-center justify-center min-h-[44px] px-3 text-[14px] font-medium text-[#1E3A8A] hover:underline rounded-[8px]"
                >
                    {t('common.auth.return_login')}
                </Link>
            </div>
        </AuthLayout>
    );
};

export default CitizenResetPassword;
