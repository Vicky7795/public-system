import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
    Search, Loader2, CheckCircle2, Clock, AlertCircle,
    Download, Phone, MessageSquare, RefreshCcw, Star, X, Copy, Check
} from 'lucide-react';
import api from '../utils/api';
import BackButton from '../components/BackButton';
import { useTranslation } from 'react-i18next';
import { Button, Card, CardBody, StatusBadge, PriorityBadge } from '../components/ui';

const statusStepMap = {
    NEW: 0,
    NEEDS_REVIEW: 0,
    REOPENED: 0,
    ASSIGNED: 1,
    IN_PROGRESS: 1,
    OVERDUE: 1,
    ESCALATED: 1,
    RESOLVED: 2,
};

const TrackTicket = () => {
    const { t } = useTranslation();
    const STEPS = [t('track.steps.submitted'), t('track.steps.processing'), t('track.steps.resolved')];
    const location = useLocation();
    const [ticketId, setTicketId] = useState('');
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [confirmReopen, setConfirmReopen] = useState(false);
    const [submittingFeedback, setSubmittingFeedback] = useState(false);
    const [feedbackInput, setFeedbackInput] = useState({ rating: 5, feedback: '' });

    const trackTicket = useCallback(async (id) => {
        if (!id.trim()) return;
        setLoading(true);
        setError('');
        setConfirmReopen(false);
        try {
            const clean = id.trim().replace(/^#/, '').toUpperCase();
            const { data } = await api.get(`/complaints/track/${clean}`);
            setResult(data);
            if (data.rating) setFeedbackInput({ rating: data.rating, feedback: data.feedback || '' });
        } catch (err) {
            setError(err.response?.data?.message || t('track.error_not_found'));
            setResult(null);
        } finally {
            setLoading(false);
        }
    }, [t]);

    useEffect(() => {
        const prefill = location.state?.prefill;
        if (prefill) {
            setTicketId(prefill);
            trackTicket(prefill);
        }
    }, [location.state, trackTicket]);

    const handleTrack = (e) => {
        e.preventDefault();
        trackTicket(ticketId);
    };

    const handleCopy = async () => {
        if (!result?.ticketId) return;
        try {
            await navigator.clipboard.writeText(result.ticketId);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Clipboard fallback ignored cleanly
        }
    };

    const handleReopen = async () => {
        try {
            const { data } = await api.patch(`/complaints/${result._id}/reopen`);
            setResult(data);
            setConfirmReopen(false);
            toast.success(t('status.reopened', 'Reopened'));
        } catch {
            toast.error(t('track.reopen_failed', 'Could not reopen grievance. Please try again.'));
        }
    };

    const handleFeedback = async () => {
        setSubmittingFeedback(true);
        try {
            const { data } = await api.patch(`/complaints/${result._id}/feedback`, feedbackInput);
            setResult(data);
            toast.success(t('track.feedback_thanks', 'Thank you for your feedback!'));
        } catch {
            toast.error(t('track.feedback_failed', 'Could not submit feedback. Please try again.'));
        } finally {
            setSubmittingFeedback(false);
        }
    };

    const handleWhatsApp = (wa) => {
        if (!wa) return;
        const url = `https://wa.me/${wa.replace(/[^0-9]/g, '')}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    const scrollToContact = () => {
        const el = document.getElementById('dept-contact-card');
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    const currentStep = result ? (statusStepMap[result.status] ?? 0) : 0;
    const dept = result?.departmentId;

    return (
        <main className="flex-1 bg-slate-50 py-8 pb-16 px-4 sm:px-6">
            <div className="w-full max-w-2xl mx-auto space-y-6">
                <BackButton fallbackPath="/dashboard" className="!mb-0" />

                {/* Search Header */}
                <Card accentTop>
                    <CardBody className="space-y-4">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-snug">
                                {t('track.title')}
                            </h1>
                            <p className="text-sm text-slate-600 mt-1">{t('track.subtitle')}</p>
                        </div>

                        <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
                            <div className="relative flex-1 flex items-center">
                                <Search className="absolute left-3.5 text-slate-400 pointer-events-none" size={18} aria-hidden="true" />
                                <input
                                    type="text"
                                    aria-label={t('track.placeholder')}
                                    value={ticketId}
                                    onChange={(e) => setTicketId(e.target.value.toUpperCase())}
                                    placeholder={t('track.placeholder')}
                                    className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 outline-none transition-all font-mono font-bold text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400"
                                />
                                {ticketId && (
                                    <button
                                        type="button"
                                        onClick={() => setTicketId('')}
                                        aria-label={t('common.actions.clear_filters', 'Clear')}
                                        className="absolute right-1.5 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg"
                                    >
                                        <X size={16} />
                                    </button>
                                )}
                            </div>
                            <Button
                                type="submit"
                                loading={loading}
                                disabled={!ticketId.trim()}
                                className="sm:w-auto w-full"
                            >
                                {t('track.btn')}
                            </Button>
                        </form>
                        <p className="text-xs text-slate-500">{t('track.search_hint', 'Example: GRV-1024 or 6-character ticket code')}</p>
                    </CardBody>
                </Card>

                {error && (
                    <div role="alert" className="bg-red-50 border border-red-200 text-red-800 rounded-2xl p-4 flex gap-3 items-start">
                        <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                        <span className="text-sm font-medium">{error}</span>
                    </div>
                )}

                {result && (
                    <Card>
                        {/* Header */}
                        <div className="p-5 sm:p-6 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                                    {t('track.reference_label')}
                                </span>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-xl font-extrabold text-slate-900 font-mono tracking-tight">
                                        #{result.ticketId}
                                    </h2>
                                    <button
                                        type="button"
                                        onClick={handleCopy}
                                        aria-label={t('track.copy_id', 'Copy ID')}
                                        className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1"
                                    >
                                        {copied ? <Check size={13} className="text-[#15803D]" /> : <Copy size={13} />}
                                        <span>{copied ? t('track.copied_id', 'Copied') : t('track.copy_id', 'Copy ID')}</span>
                                    </button>
                                </div>
                            </div>
                            <StatusBadge status={result.status} />
                        </div>

                        <CardBody className="space-y-7">
                            {/* Visual Progress Stepper */}
                            <div aria-label="Grievance progress" className="py-2">
                                <ol className="grid grid-cols-3 gap-2 relative">
                                    {STEPS.map((stepLabel, i) => {
                                        const isDone = currentStep > i;
                                        const isActive = currentStep === i;
                                        return (
                                            <li key={stepLabel} className="flex flex-col items-center text-center relative">
                                                {i < STEPS.length - 1 && (
                                                    <div
                                                        aria-hidden="true"
                                                        className={`hidden sm:block absolute top-5 left-1/2 w-full h-0.5 ${
                                                            currentStep > i ? 'bg-[#15803D]' : 'bg-slate-200'
                                                        }`}
                                                    />
                                                )}
                                                <div
                                                    className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 text-sm font-bold transition-colors ${
                                                        isDone
                                                            ? 'bg-[#15803D] border-[#15803D] text-white'
                                                            : isActive
                                                                ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white'
                                                                : 'bg-white border-slate-300 text-slate-500'
                                                    }`}
                                                >
                                                    {isDone ? <CheckCircle2 size={18} /> : i + 1}
                                                </div>
                                                <span
                                                    className={`text-xs mt-2 font-semibold leading-snug ${
                                                        isDone || isActive ? 'text-slate-900' : 'text-slate-500'
                                                    }`}
                                                >
                                                    {stepLabel}
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </div>

                            {/* Metadata Rows */}
                            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl px-4 bg-white">
                                <RowItem label={t('track.category_label')} value={result.category || 'General'} />
                                <RowItem
                                    label={t('track.priority_label')}
                                    value={<PriorityBadge priority={result.priorityLevel} />}
                                />
                                <RowItem label={t('track.filed_on_label')} value={new Date(result.createdAt).toLocaleDateString()} />
                                <RowItem label={t('track.sla_label')} value={new Date(result.slaDeadline).toLocaleDateString()} />
                                <RowItem label={t('track.location_label')} value={result.location?.address} isAddress />
                            </div>

                            {/* Department Contact Card */}
                            <div id="dept-contact-card" className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
                                <div className="flex items-center gap-2 mb-3 text-slate-600">
                                    <Phone size={15} aria-hidden="true" />
                                    <span className="text-xs font-bold uppercase tracking-wider">{t('track.dept_contact_label')}</span>
                                </div>

                                {result.officer ? (
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div>
                                            <p className="font-bold text-slate-900 text-base leading-tight">{result.officer.name}</p>
                                            <p className="text-xs text-slate-600 font-medium mt-1">
                                                {dept?.departmentName || result.category || 'Department Officer'}
                                            </p>
                                            <p className="text-sm text-[#1E3A8A] font-semibold mt-1">{result.officer.phone}</p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <a
                                                href={`tel:${result.officer.phone?.replace(/\s+/g, '')}`}
                                                onClick={(e) => {
                                                    if (!/Mobi|Android|iPhone/i.test(navigator.userAgent)) {
                                                        e.preventDefault();
                                                        toast(`Officer Contact: ${result.officer.phone}`);
                                                    }
                                                }}
                                                className="min-h-[44px] inline-flex items-center gap-2 bg-[#1E3A8A] text-white px-4 py-2.5 rounded-xl font-semibold text-sm hover:bg-[#1D4ED8] transition-colors"
                                            >
                                                <Phone size={15} aria-hidden="true" /> {t('track.call_now')}
                                            </a>
                                            {result.officer.whatsapp && (
                                                <Button
                                                    variant="success"
                                                    onClick={() => handleWhatsApp(result.officer.whatsapp)}
                                                    icon={<MessageSquare size={15} />}
                                                >
                                                    {t('track.whatsapp', 'WhatsApp')}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-start gap-2.5 text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                                        <Clock size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                                        <p className="text-sm font-medium">
                                            {t('track.awaiting_officer', 'An officer from the concerned department will be assigned shortly.')}
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Description Box */}
                            <div className="space-y-2">
                                <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                                    {t('track.desc_label')}
                                </h3>
                                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                                    <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-wrap">
                                        {result.description}
                                    </p>
                                </div>
                            </div>

                            {/* Resolution Proof */}
                            {result.status === 'RESOLVED' && result.proofImage && (
                                <div className="space-y-2 pt-4 border-t border-slate-200">
                                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                                        <CheckCircle2 size={15} className="text-[#15803D]" aria-hidden="true" />
                                        {t('track.proof_label')}
                                    </h3>
                                    <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                                        <img src={result.proofImage} alt={t('track.proof_label')} className="w-full h-auto max-h-64 object-cover" />
                                    </div>
                                    {result.resolutionNote && (
                                        <p className="text-sm text-slate-700 italic bg-slate-50 p-3 rounded-xl border border-slate-200">
                                            "{result.resolutionNote}"
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Actions */}
                            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row gap-3 no-print">
                                <Button
                                    variant="secondary"
                                    onClick={() => window.print()}
                                    icon={<Download size={16} />}
                                    className="flex-1"
                                >
                                    {t('track.download_receipt')}
                                </Button>
                                <Button
                                    variant="secondary"
                                    onClick={scrollToContact}
                                    icon={<Phone size={16} />}
                                    className="flex-1"
                                >
                                    {t('track.contact_dept')}
                                </Button>
                            </div>

                            {/* Feedback / Reopen */}
                            {result.status === 'RESOLVED' && !result.rating && (
                                <div className="p-5 bg-blue-50/70 rounded-2xl border border-blue-200 text-center space-y-4 no-print">
                                    <h4 className="font-bold text-slate-900 text-base">{t('track.rate_title')}</h4>
                                    <div className="flex justify-center gap-2">
                                        {[1, 2, 3, 4, 5].map((s) => (
                                            <button
                                                key={s}
                                                type="button"
                                                aria-label={`Rate ${s} stars`}
                                                onClick={() => setFeedbackInput({ ...feedbackInput, rating: s })}
                                                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white transition-colors"
                                            >
                                                <Star
                                                    size={26}
                                                    className={s <= feedbackInput.rating ? 'text-amber-500 fill-amber-400' : 'text-slate-300'}
                                                />
                                            </button>
                                        ))}
                                    </div>
                                    <Button
                                        onClick={handleFeedback}
                                        loading={submittingFeedback}
                                        className="w-full"
                                    >
                                        {t('track.submit_rating')}
                                    </Button>

                                    {!confirmReopen ? (
                                        <button
                                            type="button"
                                            onClick={() => setConfirmReopen(true)}
                                            className="min-h-[44px] px-4 text-xs text-red-700 font-semibold hover:underline"
                                        >
                                            {t('track.reopen_text')}
                                        </button>
                                    ) : (
                                        <div className="bg-white border border-red-200 rounded-xl p-3 space-y-3">
                                            <p className="text-xs font-semibold text-slate-800">{t('track.reopen_confirm')}</p>
                                            <div className="flex gap-2 justify-center">
                                                <Button variant="secondary" size="sm" onClick={() => setConfirmReopen(false)}>
                                                    {t('common.actions.cancel', 'Cancel')}
                                                </Button>
                                                <Button variant="danger" size="sm" onClick={handleReopen} icon={<RefreshCcw size={14} />}>
                                                    {t('common.actions.confirm', 'Confirm')}
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </CardBody>
                    </Card>
                )}
            </div>
        </main>
    );
};

const RowItem = ({ label, value, isAddress }) => (
    <div className={`py-3 flex ${isAddress ? 'flex-col gap-1' : 'justify-between items-center gap-3'}`}>
        <span className="text-xs font-semibold text-slate-600">{label}</span>
        <span className={`text-sm font-semibold text-slate-900 ${isAddress ? 'leading-snug' : 'text-right'}`}>
            {value || '—'}
        </span>
    </div>
);

export default TrackTicket;
