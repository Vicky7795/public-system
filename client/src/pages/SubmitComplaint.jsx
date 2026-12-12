import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Send, Image, MapPin, CheckCircle2, X, Copy, Check, AlertCircle, FileText } from 'lucide-react';
import BackButton from '../components/BackButton';
import LocationPicker from '../components/LocationPicker';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';
import { Button, Input, Select, Textarea, Card, CardHeader, CardBody, PriorityBadge } from '../components/ui';

const MAX_DESCRIPTION_CHARS = 2000;

const SubmitComplaint = () => {
    const { t, i18n } = useTranslation();
    const [formData, setFormData] = useState({ title: '', description: '', landmark: '' });
    const [imageData, setImageData] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [location, setLocation] = useState(null);
    const [loading, setLoading] = useState(false);
    const [successData, setSuccessData] = useState(null);
    const [copied, setCopied] = useState(false);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('');
    const [error, setError] = useState('');
    const fileInputRef = useRef(null);
    const navigate = useNavigate();

    const [categoriesLoading, setCategoriesLoading] = useState(true);
    const [categoriesError, setCategoriesError] = useState('');

    const token = localStorage.getItem('token');
    let currentRole = null;
    try { currentRole = JSON.parse(localStorage.getItem('user'))?.role; } catch { currentRole = null; }
    const isAuthorized = Boolean(token && currentRole === 'Citizen');

    useEffect(() => {
        if (!token) {
            navigate('/citizen/login', { replace: true });
            return;
        }
        if (currentRole && currentRole !== 'Citizen') {
            navigate(currentRole === 'Officer' ? '/officer' : currentRole === 'Admin' ? '/admin' : '/citizen/login', { replace: true });
            return;
        }

        const fetchCategories = async () => {
            setCategoriesLoading(true);
            setCategoriesError('');
            try {
                const res = await api.get(`/categories?lang=${i18n.language || 'en'}`);
                if (res.data && Array.isArray(res.data)) {
                    setCategories(res.data);
                    if (res.data.length === 0) {
                        setCategoriesError('No categories available in the system.');
                    }
                } else {
                    setCategoriesError('System error: Invalid category data.');
                }
            } catch (err) {
                const msg = err.response?.data?.message || err.message || 'Could not load categories.';
                setCategoriesError(`Error: ${msg}`);
            } finally {
                setCategoriesLoading(false);
            }
        };
        fetchCategories();
    }, [navigate, i18n.language, token, currentRole]);

    if (!isAuthorized) return null;

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            setError(t('submit.file_too_large', 'Image must be smaller than 5 MB.'));
            return;
        }
        setError('');
        setImagePreview(URL.createObjectURL(file));
        const reader = new FileReader();
        reader.onloadend = () => setImageData(reader.result);
        reader.readAsDataURL(file);
    };

    const removeImage = () => {
        setImageData(null);
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleLocationSelect = (loc) => {
        setLocation(loc);
        setError('');
    };

    const handleCopyTicket = async () => {
        if (!successData?.ticketId) return;
        try {
            await navigator.clipboard.writeText(successData.ticketId);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            // Clipboard fallback ignored cleanly
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!location) {
            setError(t('submit.error_location'));
            return;
        }

        setLoading(true);
        setError('');

        try {
            const { data } = await api.post('/complaints', {
                ...formData,
                categoryId: selectedCategory || null,
                imageData: imageData || null,
                language: i18n.language || 'en',
                location: {
                    ...location,
                    landmark: formData.landmark
                },
            });
            setSuccessData(data);
        } catch (err) {
            setError(err.response?.data?.message || t('submit.submit_failed', 'Submission failed. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    if (successData) {
        return (
            <main className="flex-1 bg-slate-50 py-10 px-4">
                <div className="max-w-xl mx-auto bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="tricolor-bar" aria-hidden="true" />
                    <div className="p-6 sm:p-8 text-center">
                        <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-5">
                            <CheckCircle2 className="text-[#15803D]" size={36} aria-hidden="true" />
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">
                            {t('submit.success.title')}
                        </h1>
                        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                            {t('submit.success.desc')}
                        </p>

                        {/* Prominent Ticket ID Box */}
                        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 mb-6 flex flex-col sm:flex-row items-center justify-between gap-3">
                            <div className="text-center sm:text-left">
                                <span className="text-xs font-semibold text-[#1E3A8A] uppercase tracking-wider block">
                                    {t('submit.success.ticket_label')}
                                </span>
                                <span className="font-mono text-2xl font-extrabold text-slate-900 tracking-tight">
                                    #{successData.ticketId}
                                </span>
                            </div>
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={handleCopyTicket}
                                icon={copied ? <Check size={16} className="text-[#15803D]" /> : <Copy size={16} />}
                            >
                                {copied ? t('submit.copied_ticket', 'Copied!') : t('submit.copy_ticket', 'Copy Ticket ID')}
                            </Button>
                        </div>

                        <div className="bg-slate-50 p-5 rounded-2xl mb-6 text-left space-y-3 border border-slate-200">
                            <div className="flex justify-between items-center border-b border-slate-200 pb-2.5 gap-3">
                                <span className="text-xs font-semibold text-slate-600">{t('submit.success.category_label')}</span>
                                <span className="bg-blue-100 text-[#1E3A8A] px-3 py-1 rounded-full text-xs font-bold">
                                    {successData.category}
                                </span>
                            </div>
                            <div className="flex justify-between items-center border-b border-slate-200 pb-2.5 gap-3">
                                <span className="text-xs font-semibold text-slate-600">{t('submit.success.priority_label')}</span>
                                <PriorityBadge priority={successData.priorityLevel} />
                            </div>
                            {successData.location?.address && (
                                <div className="pt-1">
                                    <span className="text-xs font-semibold text-slate-600 block mb-1">
                                        {t('submit.success.location_label')}
                                    </span>
                                    <p className="text-slate-800 text-xs sm:text-sm font-medium leading-relaxed">
                                        {successData.location.address}
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3">
                            <Button
                                onClick={() => navigate('/dashboard', { replace: true })}
                                className="flex-1"
                                size="lg"
                            >
                                {t('submit.success.back_to_dashboard')}
                            </Button>
                            <Link
                                to="/track"
                                state={{ prefill: successData.ticketId }}
                                className="flex-1 min-h-[48px] inline-flex items-center justify-center border border-slate-300 bg-white text-slate-800 px-6 py-3 rounded-xl font-semibold text-base hover:bg-slate-50 transition-colors"
                            >
                                {t('submit.success.track_status')}
                            </Link>
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="flex-1 bg-slate-50 py-8 pb-16">
            <div className="container mx-auto px-4 sm:px-6 max-w-4xl space-y-6">
                <div className="flex items-center justify-between">
                    <BackButton fallbackPath="/dashboard" className="!mb-0" />
                </div>

                <header className="space-y-1.5">
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-snug">
                        {t('submit.title')}
                    </h1>
                    <p className="text-sm text-slate-600 leading-relaxed">
                        {t('submit.subtitle')}
                    </p>
                </header>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Section 1: Grievance Details */}
                    <Card accentTop>
                        <CardHeader
                            title={
                                <span className="inline-flex items-center gap-2">
                                    <FileText size={18} className="text-[#1E3A8A]" aria-hidden="true" />
                                    {t('submit.steps.details', '1. Grievance Details')}
                                </span>
                            }
                        />
                        <CardBody className="space-y-5">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <Input
                                    label={t('submit.form_title')}
                                    type="text"
                                    required
                                    placeholder={t('submit.form_title_placeholder')}
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                />

                                <Select
                                    label={t('submit.category_label')}
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                    disabled={categoriesLoading}
                                    error={categoriesError}
                                    hint={!categoriesError ? t('submit.category_hint') : ''}
                                >
                                    <option value="">
                                        {categoriesLoading
                                            ? t('common.auth.loading')
                                            : t('submit.select_category_placeholder')}
                                    </option>
                                    {categories.map((cat) => (
                                        <option key={cat.categoryId} value={cat.categoryId}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </Select>
                            </div>

                            <Textarea
                                label={t('submit.form_description')}
                                required
                                rows={5}
                                maxLength={MAX_DESCRIPTION_CHARS}
                                placeholder={t('submit.form_description_placeholder')}
                                value={formData.description}
                                hint={t('submit.ai_hint')}
                                labelAction={
                                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                                        {t('submit.char_count', {
                                            count: formData.description.length,
                                            max: MAX_DESCRIPTION_CHARS,
                                            defaultValue: `${formData.description.length} / ${MAX_DESCRIPTION_CHARS}`
                                        })}
                                    </span>
                                }
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            />

                            <Input
                                label={t('submit.form_landmark')}
                                type="text"
                                placeholder={t('submit.form_landmark_placeholder')}
                                hint={t('submit.form_landmark_desc')}
                                value={formData.landmark}
                                onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                            />
                        </CardBody>
                    </Card>

                    {/* Section 2: Evidence Upload */}
                    <Card>
                        <CardHeader
                            title={
                                <span className="inline-flex items-center gap-2">
                                    <Image size={18} className="text-[#1E3A8A]" aria-hidden="true" />
                                    {t('submit.steps.evidence', '2. Photo Evidence (Optional)')}
                                </span>
                            }
                            subtitle={t('submit.upload_desc')}
                        />
                        <CardBody>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                aria-label={t('submit.evidence_label')}
                                onChange={handleImageChange}
                            />

                            {imagePreview ? (
                                <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                                    <img
                                        src={imagePreview}
                                        alt={t('submit.evidence_label')}
                                        className="w-full h-64 sm:h-72 object-cover"
                                    />
                                    <button
                                        type="button"
                                        onClick={removeImage}
                                        aria-label={t('common.actions.close', 'Remove image')}
                                        className="absolute top-3 right-3 min-h-[44px] min-w-[44px] flex items-center justify-center bg-white/95 text-red-600 rounded-xl shadow-md hover:bg-red-50 border border-red-200"
                                    >
                                        <X size={20} />
                                    </button>
                                    <div className="bg-[#15803D] text-white text-xs font-semibold text-center py-2 px-4">
                                        {t('submit.image_success')}
                                    </div>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-full min-h-[180px] flex flex-col items-center justify-center gap-3 border-2 border-dashed border-slate-300 rounded-2xl text-slate-600 hover:border-[#1D4ED8] hover:text-[#1E3A8A] hover:bg-blue-50/40 transition-all p-6"
                                >
                                    <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500">
                                        <Image size={26} aria-hidden="true" />
                                    </div>
                                    <div className="text-center">
                                        <span className="block font-semibold text-sm text-slate-800">
                                            {t('submit.upload_btn')}
                                        </span>
                                        <span className="text-xs text-slate-500 mt-1 block">
                                            {t('submit.upload_desc')}
                                        </span>
                                    </div>
                                </button>
                            )}
                        </CardBody>
                    </Card>

                    {/* Section 3: Location Picker */}
                    <Card>
                        <CardHeader
                            title={
                                <span className="inline-flex items-center gap-2">
                                    <MapPin size={18} className="text-[#1E3A8A]" aria-hidden="true" />
                                    {t('submit.steps.location', '3. Pinpoint Location')}
                                    <span className="text-red-600" aria-hidden="true">*</span>
                                </span>
                            }
                            action={
                                location && (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                                        <CheckCircle2 size={14} aria-hidden="true" />
                                        {t('submit.precision_verified')}
                                    </span>
                                )
                            }
                        />
                        <CardBody>
                            <LocationPicker onLocationSelect={handleLocationSelect} initialLocation={location} />
                        </CardBody>
                    </Card>

                    {error && (
                        <div
                            role="alert"
                            className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-800 animate-shake"
                        >
                            <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                            <p className="text-sm font-semibold">{error}</p>
                        </div>
                    )}

                    <Button
                        type="submit"
                        loading={loading}
                        icon={<Send size={18} />}
                        className="w-full"
                        size="lg"
                    >
                        {loading ? t('submit.submitting_btn') : t('submit.submit_btn')}
                    </Button>
                </form>
            </div>
        </main>
    );
};

export default SubmitComplaint;
