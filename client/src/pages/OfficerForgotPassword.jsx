import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';
import { Mail, CheckCircle2, ArrowLeft, Lock, Eye, EyeOff, RefreshCw, AlertCircle } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Button, Input } from '../components/ui';

const StepBar = ({ step }) => {
    const steps = ['Email', 'OTP', 'New Password'];
    return (
        <div className="flex items-center justify-center mb-6">
            {steps.map((label, i) => (
                <div key={label} className="flex items-center">
                    <div className="flex flex-col items-center">
                        <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                                step > i
                                    ? 'bg-[#15803D] border-[#15803D] text-white'
                                    : step === i
                                        ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white'
                                        : 'bg-white border-slate-300 text-slate-500'
                            }`}
                        >
                            {step > i ? <CheckCircle2 size={16} /> : i + 1}
                        </div>
                        <span className={`text-xs font-semibold mt-1 ${step >= i ? 'text-[#1E3A8A]' : 'text-slate-500'}`}>
                            {label}
                        </span>
                    </div>
                    {i < steps.length - 1 && (
                        <div className={`w-10 sm:w-14 h-0.5 mb-5 mx-1.5 transition-colors ${step > i ? 'bg-[#15803D]' : 'bg-slate-200'}`} />
                    )}
                </div>
            ))}
        </div>
    );
};

const OtpBoxes = ({ value, onChange }) => {
    const inputs = useRef([]);
    const digits = value.split('');

    const handleChange = (e, idx) => {
        const val = e.target.value.replace(/[^0-9]/g, '').slice(-1);
        const newDigits = [...digits];
        newDigits[idx] = val;
        onChange(newDigits.join(''));
        if (val && idx < 5) inputs.current[idx + 1]?.focus();
    };

    const handleKeyDown = (e, idx) => {
        if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
            inputs.current[idx - 1]?.focus();
        }
    };

    const handlePaste = (e) => {
        const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
        onChange(pasted.padEnd(6, '').slice(0, 6));
        inputs.current[Math.min(pasted.length, 5)]?.focus();
        e.preventDefault();
    };

    return (
        <div className="flex gap-2 justify-center">
            {Array(6).fill(0).map((_, idx) => (
                <input
                    key={idx}
                    ref={(el) => (inputs.current[idx] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    aria-label={`OTP digit ${idx + 1}`}
                    value={digits[idx] || ''}
                    onChange={(e) => handleChange(e, idx)}
                    onKeyDown={(e) => handleKeyDown(e, idx)}
                    onPaste={handlePaste}
                    className="w-11 h-12 text-center text-lg font-bold border-2 rounded-xl outline-none transition-all focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 border-slate-300 text-slate-900 bg-slate-50 focus:bg-white"
                />
            ))}
        </div>
    );
};

const PasswordStrength = ({ password }) => {
    if (!password) return null;
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    const configs = [
        { label: 'Very Weak', color: 'bg-red-500', text: 'text-red-700' },
        { label: 'Weak', color: 'bg-red-500', text: 'text-red-700' },
        { label: 'Fair', color: 'bg-amber-500', text: 'text-amber-700' },
        { label: 'Good', color: 'bg-blue-600', text: 'text-blue-700' },
        { label: 'Strong', color: 'bg-emerald-600', text: 'text-emerald-700' },
    ];
    const cfg = configs[score];
    return (
        <div className="mt-2 space-y-1">
            <div className="flex gap-1">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className={`flex-1 h-1.5 rounded-full ${i < score ? cfg.color : 'bg-slate-200'}`} />
                ))}
            </div>
            <p className={`text-xs font-semibold ${cfg.text}`}>{cfg.label} password</p>
        </div>
    );
};

const OfficerForgotPassword = () => {
    const { t } = useTranslation();
    const [step, setStep] = useState(0);
    const [email, setEmail] = useState('');
    const [demoOtp, setDemoOtp] = useState('');
    const [otp, setOtp] = useState('');
    const [timer, setTimer] = useState(300);
    const [resetToken, setResetToken] = useState('');
    const [passwords, setPasswords] = useState({ newPassword: '', confirmPassword: '' });
    const [showPwd, setShowPwd] = useState(false);
    const [showConfirmPwd, setShowConfirmPwd] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (step !== 1 || timer <= 0) return;
        const interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
        return () => clearInterval(interval);
    }, [step, timer]);

    const formatTime = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

    const handleSendOtp = async (e) => {
        e?.preventDefault();
        setLoading(true);
        setError('');
        setDemoOtp('');
        try {
            const { data } = await api.post('/auth/send-otp', { email });
            setDemoOtp(data.demoOtp || '');
            setTimer(300);
            setOtp('');
            setStep(1);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to send OTP. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e?.preventDefault();
        if (otp.length < 6) return setError('Please enter the complete 6-digit OTP.');
        setLoading(true);
        setError('');
        try {
            const { data } = await api.post('/auth/verify-otp', { email, otp });
            setResetToken(data.resetToken);
            setStep(2);
        } catch (err) {
            setError(err.response?.data?.message || 'OTP verification failed.');
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e?.preventDefault();
        if (passwords.newPassword !== passwords.confirmPassword) return setError(t('common.auth.passwords_mismatch'));
        if (passwords.newPassword.length < 6) return setError(t('common.validation.password_min', 'Password must be at least 6 characters.'));
        setLoading(true);
        setError('');
        try {
            await api.post('/auth/reset-password', { token: resetToken, newPassword: passwords.newPassword });
            setStep(3);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to reset password. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const stepTitle =
        step === 0
            ? t('officer_auth.recovery_title', 'Password Recovery')
            : step === 1
                ? t('officer_auth.otp_title', 'OTP Verification')
                : step === 2
                    ? t('officer_auth.new_pwd_title', 'Set New Password')
                    : t('officer_auth.done_title', 'Password Reset Complete');

    return (
        <AuthLayout
            title={stepTitle}
            subtitle={t('officer_auth.recovery_subtitle', 'Officer & Admin Account Reset')}
            backTo="/officer/login"
            fallbackPath="/officer/login"
            maxWidth="max-w-md"
        >
            {step < 3 && <StepBar step={step} />}

            {error && (
                <div role="alert" className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-start gap-2 rounded-xl">
                    <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                    <span>{error}</span>
                </div>
            )}

            {step === 0 && (
                <form onSubmit={handleSendOtp} className="space-y-4">
                    <p className="text-sm text-slate-600 leading-relaxed">
                        {t('officer_auth.send_otp_hint', 'Enter your registered official email to receive a 6-digit verification code.')}
                    </p>
                    <Input
                        label={t('officer_auth.official_email', 'Official Email ID')}
                        type="email"
                        required
                        autoComplete="username"
                        icon={<Mail size={18} />}
                        placeholder="officer@gov.in"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                    <Button type="submit" loading={loading} className="w-full" size="lg">
                        {t('officer_auth.send_otp', 'Send OTP')}
                    </Button>
                </form>
            )}

            {step === 1 && (
                <form onSubmit={handleVerifyOtp} className="space-y-5">
                    <p className="text-sm text-slate-600 text-center">
                        {t('officer_auth.otp_sent_to', 'Verification code sent to')} <strong className="text-slate-900">{email}</strong>
                    </p>

                    {demoOtp && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center">
                            <p className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-1">Demo OTP</p>
                            <p className="text-2xl font-extrabold tracking-[0.25em] text-[#1E3A8A]">{demoOtp}</p>
                        </div>
                    )}

                    <div>
                        <p className="text-xs font-semibold text-slate-700 mb-3 text-center">
                            {t('officer_auth.enter_otp', 'Enter 6-Digit OTP')}
                        </p>
                        <OtpBoxes value={otp} onChange={setOtp} />
                    </div>

                    <div className="text-center text-sm">
                        {timer > 0 ? (
                            <p className="text-slate-600">
                                {t('officer_auth.otp_expires_in', 'OTP expires in')}{' '}
                                <span className={`font-bold ${timer < 60 ? 'text-red-700' : 'text-[#1E3A8A]'}`}>
                                    {formatTime(timer)}
                                </span>
                            </p>
                        ) : (
                            <p className="text-red-700 font-semibold">{t('officer_auth.otp_expired', 'OTP has expired.')}</p>
                        )}
                    </div>

                    <Button type="submit" loading={loading} disabled={otp.length < 6} className="w-full" size="lg">
                        {t('officer_auth.verify_otp', 'Verify OTP')}
                    </Button>

                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                            setStep(0);
                            setError('');
                            setOtp('');
                        }}
                        icon={<RefreshCw size={16} />}
                        className="w-full"
                    >
                        {t('officer_auth.resend_otp', 'Resend OTP')}
                    </Button>
                </form>
            )}

            {step === 2 && (
                <form onSubmit={handleResetPassword} className="space-y-4">
                    <div>
                        <Input
                            label={t('common.auth.new_password')}
                            type={showPwd ? 'text' : 'password'}
                            required
                            autoComplete="new-password"
                            icon={<Lock size={18} />}
                            placeholder={t('common.auth.password_placeholder')}
                            value={passwords.newPassword}
                            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                            rightElement={
                                <button
                                    type="button"
                                    onClick={() => setShowPwd((prev) => !prev)}
                                    aria-label={showPwd ? t('common.actions.hide_password', 'Hide password') : t('common.actions.show_password', 'Show password')}
                                    className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                                >
                                    {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            }
                        />
                        <PasswordStrength password={passwords.newPassword} />
                    </div>

                    <Input
                        label={t('common.auth.confirm_password')}
                        type={showConfirmPwd ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        icon={<Lock size={18} />}
                        placeholder={t('common.auth.password_placeholder')}
                        value={passwords.confirmPassword}
                        error={
                            passwords.confirmPassword && passwords.newPassword !== passwords.confirmPassword
                                ? t('common.auth.passwords_mismatch')
                                : ''
                        }
                        onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                        rightElement={
                            <button
                                type="button"
                                onClick={() => setShowConfirmPwd((prev) => !prev)}
                                aria-label={showConfirmPwd ? t('common.actions.hide_password', 'Hide password') : t('common.actions.show_password', 'Show password')}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                            >
                                {showConfirmPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        }
                    />

                    <Button type="submit" loading={loading} className="w-full" size="lg">
                        {t('officer_auth.reset_pwd_btn', 'Reset Password')}
                    </Button>
                </form>
            )}

            {step === 3 && (
                <div className="text-center py-4 space-y-4">
                    <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
                        <CheckCircle2 className="text-emerald-700" size={32} aria-hidden="true" />
                    </div>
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

export default OfficerForgotPassword;
