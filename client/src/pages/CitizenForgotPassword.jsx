import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import api from '../utils/api';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Button, Input } from '../components/ui';

const CitizenForgotPassword = () => {
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const prefilledEmail = queryParams.get('email') || '';

    const [email, setEmail] = useState(prefilledEmail);
    const [fieldError, setFieldError] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState({ type: '', message: '' });
    const { t } = useTranslation();

    const validate = () => {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            setFieldError(t('common.validation.email_invalid', 'Please enter a valid email address.'));
            return false;
        }
        setFieldError('');
        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setLoading(true);
        setStatus({ type: '', message: '' });

        try {
            const { data } = await api.post('/auth/citizen/forgot-password', {
                email: email.trim(),
            });
            setStatus({
                type: 'success',
                message: data.message || t('common.auth.reset_link_sent', 'If this email is registered, a reset link has been sent.'),
            });
        } catch (error) {
            setStatus({
                type: 'error',
                message: error.response?.data?.message || t('common.auth.reset_failed'),
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title={t('common.auth.reset_password')}
            subtitle={t('common.auth.forgot_email_subtitle', 'Enter your registered email address to receive a password reset link.')}
            backTo="/citizen/login"
            fallbackPath="/citizen/login"
            maxWidth="max-w-[460px]"
        >
            {status.message && (
                <div
                    role="alert"
                    className={`p-3 rounded-[8px] mb-4 flex items-start gap-2 border text-[13px] font-medium leading-[1.4] ${
                        status.type === 'success'
                            ? 'bg-[#DCFCE7] text-[#15803D] border-[#15803D]/30'
                            : 'bg-[#FEE2E2] text-[#B91C1C] border-[#B91C1C]/30 animate-shake'
                    }`}
                >
                    {status.type === 'success' ? (
                        <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-[#15803D]" aria-hidden="true" />
                    ) : (
                        <AlertCircle size={18} className="shrink-0 mt-0.5 text-[#B91C1C]" aria-hidden="true" />
                    )}
                    <span>{status.message}</span>
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-3">
                <Input
                    label={t('common.auth.email_label', 'Email')}
                    type="email"
                    required
                    autoComplete="email"
                    placeholder={t('common.auth.email_addr_placeholder', 'name@example.com')}
                    value={email}
                    error={fieldError}
                    onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldError) setFieldError('');
                    }}
                />

                <div className="pt-1">
                    <Button
                        type="submit"
                        loading={loading}
                        className="w-full"
                        size="lg"
                    >
                        {t('common.auth.send_reset_link_btn', 'Send Reset Link')}
                    </Button>
                </div>
            </form>

            <p className="mt-4 text-[12px] text-[#4B5563] bg-[#F8FAFC] border border-[#E5E7EB] rounded-[8px] px-3 py-2.5 text-center leading-[1.45]">
                {t('common.auth.google_signin_hint', 'Signed up with Google? Use Sign in with Google on the login page.')}
            </p>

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

export default CitizenForgotPassword;
