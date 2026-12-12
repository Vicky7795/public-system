import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import api from '../utils/api';
import { Mail, CheckCircle2, AlertCircle, Send } from 'lucide-react';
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

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <Input
                    label={t('common.auth.email_label', 'Email')}
                    type="email"
                    required
                    autoComplete="email"
                    icon={<Mail size={18} />}
                    placeholder={t('common.auth.email_placeholder')}
                    value={email}
                    error={fieldError}
                    onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldError) setFieldError('');
                    }}
                />

                <Button
                    type="submit"
                    loading={loading}
                    icon={<Send size={16} />}
                    className="w-full"
                    size="lg"
                >
                    {t('common.auth.send_reset_link_btn', 'Send Reset Link')}
                </Button>
            </form>

            <p className="mt-4 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-center">
                {t('common.auth.google_signin_hint', 'Signed up with Google? Use Sign in with Google on the login page.')}
            </p>

            <div className="mt-5 pt-4 border-t border-slate-200 text-center">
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
