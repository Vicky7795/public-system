import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import api from '../utils/api';
import { User, Phone, Mail, Lock, ShieldCheck, Eye, EyeOff, CheckCircle2, Zap, ArrowRight } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Button, Input } from '../components/ui';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const CitizenRegister = () => {
    const { t } = useTranslation();
    const [formData, setFormData] = useState({ name: '', phone: '', email: '', password: '', role: 'Citizen' });
    const [fieldErrors, setFieldErrors] = useState({});
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const validate = () => {
        const errs = {};
        if (!formData.name.trim()) {
            errs.name = t('common.validation.required_field', 'This field is required.');
        }
        if (!/^[0-9+\-\s]{10,15}$/.test(formData.phone.trim())) {
            errs.phone = t('common.validation.phone_invalid', 'Please enter a valid 10-digit phone number.');
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
            errs.email = t('common.validation.email_invalid', 'Please enter a valid email address.');
        }
        if (formData.password.length < 6) {
            errs.password = t('common.validation.password_min', 'Password must be at least 6 characters.');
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
            navigate('/dashboard');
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
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || t('common.auth.google_reg_failed'));
        } finally {
            setLoading(false);
        }
    };

    const sidePanel = (
        <div className="space-y-8 pr-4">
            <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white rounded-xl shadow-sm border border-slate-200">
                    <img src="/logo.png" alt={t('common.branding.government')} className="h-11 w-11 object-contain" />
                </div>
                <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">{t('common.branding.government')}</p>
                    <h2 className="text-lg font-bold text-slate-900">{t('common.auth.branding.title')}</h2>
                </div>
            </div>

            <div className="space-y-3">
                <h2 className="text-3xl font-extrabold text-slate-900 leading-tight">
                    {t('common.auth.branding.register_hero_text')}
                </h2>
                <p className="text-base text-slate-600 leading-relaxed">
                    {t('common.auth.branding.register_hero_sub')}
                </p>
            </div>

            <div className="space-y-4">
                <FeatureRow
                    icon={<ShieldCheck size={20} className="text-[#1E3A8A]" />}
                    title={t('common.auth.branding.secure_profile_title')}
                    desc={t('common.auth.branding.secure_profile_desc')}
                />
                <FeatureRow
                    icon={<CheckCircle2 size={20} className="text-[#15803D]" />}
                    title={t('common.auth.branding.direct_engagement_title')}
                    desc={t('common.auth.branding.direct_engagement_desc')}
                />
                <FeatureRow
                    icon={<Zap size={20} className="text-[#D97706]" />}
                    title={t('common.auth.branding.fast_track_title')}
                    desc={t('common.auth.branding.fast_track_desc')}
                />
            </div>

            <p className="text-xs font-medium text-slate-500 pt-4 border-t border-slate-200">
                {t('common.auth.branding.footer')}
            </p>
        </div>
    );

    return (
        <AuthLayout
            title={t('common.auth.register')}
            subtitle={t('common.auth.register_subtitle')}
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t('common.auth.full_name_label')}
                        type="text"
                        required
                        autoComplete="name"
                        icon={<User size={18} />}
                        placeholder={t('common.auth.full_name_placeholder')}
                        value={formData.name}
                        error={fieldErrors.name}
                        onChange={(e) => {
                            setFormData({ ...formData, name: e.target.value });
                            if (fieldErrors.name) setFieldErrors({ ...fieldErrors, name: '' });
                        }}
                    />

                    <Input
                        label={t('common.auth.phone_label')}
                        type="tel"
                        required
                        autoComplete="tel"
                        icon={<Phone size={18} />}
                        placeholder={t('common.auth.phone_placeholder')}
                        value={formData.phone}
                        error={fieldErrors.phone}
                        onChange={(e) => {
                            setFormData({ ...formData, phone: e.target.value });
                            if (fieldErrors.phone) setFieldErrors({ ...fieldErrors, phone: '' });
                        }}
                    />
                </div>

                <Input
                    label={t('common.auth.email_addr_label')}
                    type="email"
                    required
                    autoComplete="email"
                    icon={<Mail size={18} />}
                    placeholder={t('common.auth.email_addr_placeholder')}
                    value={formData.email}
                    error={fieldErrors.email}
                    onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value });
                        if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: '' });
                    }}
                />

                <Input
                    label={t('common.auth.password_secure_label')}
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    icon={<Lock size={18} />}
                    placeholder={t('common.auth.password_placeholder')}
                    value={formData.password}
                    error={fieldErrors.password}
                    onChange={(e) => {
                        setFormData({ ...formData, password: e.target.value });
                        if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: '' });
                    }}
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
                    icon={<ArrowRight size={18} />}
                    className="w-full"
                    size="lg"
                >
                    {t('common.auth.register_btn')}
                </Button>

                {googleClientId && (
                    <>
                        <div className="relative py-2">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-slate-200" />
                            </div>
                            <div className="relative flex justify-center text-xs font-medium text-slate-500">
                                <span className="bg-white px-3">{t('common.auth.trusted_verification')}</span>
                            </div>
                        </div>

                        <div className="flex justify-center w-full overflow-hidden">
                            <GoogleLogin
                                onSuccess={handleGoogleSuccess}
                                onError={() => setError(t('common.auth.google_reg_failed'))}
                                theme="outline"
                                shape="pill"
                                text="signup_with"
                                width="280"
                            />
                        </div>
                    </>
                )}
            </form>

            <div className="mt-6 pt-5 border-t border-slate-200 text-center space-y-2">
                <p className="text-xs font-medium text-slate-600">
                    {t('common.auth.already_have_account')}
                </p>
                <Link
                    to="/citizen/login"
                    className="inline-flex items-center justify-center min-h-[44px] px-4 text-sm font-bold text-[#1D4ED8] hover:text-[#1E3A8A] hover:underline"
                >
                    {t('common.auth.sign_in_instead')}
                </Link>
            </div>
        </AuthLayout>
    );
};

const FeatureRow = ({ icon, title, desc }) => (
    <div className="flex items-start gap-3.5 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0" aria-hidden="true">
            {icon}
        </div>
        <div>
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{desc}</p>
        </div>
    </div>
);

export default CitizenRegister;
