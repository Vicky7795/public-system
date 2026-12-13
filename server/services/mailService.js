const axios = require('axios');
const nodemailer = require('nodemailer');

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const DEFAULT_TIMEOUT_MS = 15000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeShortError(msg) {
    return String(msg || 'Request failed')
        .replace(/https?:\/\/\S+/gi, '[redacted-url]')
        .replace(/xkeysib-[A-Za-z0-9-]+/gi, '[redacted-key]')
        .slice(0, 160);
}

function parseSender(rawFrom, fallbackEmail, defaultName = 'PGRS') {
    const raw = typeof rawFrom === 'string' ? rawFrom.trim() : '';
    const bracketMatch = raw.match(/^(.+?)\s*<([^<>@\s]+@[^<>@\s]+)>$/);
    if (bracketMatch) {
        const parsedName = bracketMatch[1].replace(/^["']|["']$/g, '').trim() || defaultName;
        const parsedEmail = bracketMatch[2].trim();
        if (EMAIL_REGEX.test(parsedEmail)) {
            return { name: parsedName, email: parsedEmail };
        }
    }
    if (raw && EMAIL_REGEX.test(raw)) {
        return { name: defaultName, email: raw };
    }
    const fallback = typeof fallbackEmail === 'string' ? fallbackEmail.trim() : '';
    if (fallback && EMAIL_REGEX.test(fallback)) {
        return { name: defaultName, email: fallback };
    }
    return null;
}

function getMailProvider() {
    const brevoKey = typeof process.env.BREVO_API_KEY === 'string' ? process.env.BREVO_API_KEY.trim() : '';
    if (brevoKey) return 'brevo';

    const emailUser = typeof process.env.EMAIL_USER === 'string' ? process.env.EMAIL_USER.trim() : '';
    const emailPass = typeof process.env.EMAIL_PASS === 'string' ? process.env.EMAIL_PASS.trim() : '';
    if (emailUser && emailPass) return 'smtp';

    return null;
}

/**
 * Send a transactional email via Brevo HTTPS API (when BREVO_API_KEY is set)
 * or fallback to Gmail SMTP via nodemailer (for local development).
 * Never logs secrets, OTPs, reset tokens, or full reset links.
 */
async function sendMail({ to, subject, html, text, fromName = 'PGRS' }) {
    const recipient = typeof to === 'string' ? to.trim() : '';
    if (!recipient || !EMAIL_REGEX.test(recipient)) {
        console.error('[MAIL ERROR] Invalid recipient email address');
        return { ok: false, provider: null, error: 'Invalid recipient email address' };
    }

    const brevoKey = typeof process.env.BREVO_API_KEY === 'string' ? process.env.BREVO_API_KEY.trim() : '';
    const emailUser = typeof process.env.EMAIL_USER === 'string' ? process.env.EMAIL_USER.trim() : '';
    const emailPass = typeof process.env.EMAIL_PASS === 'string' ? process.env.EMAIL_PASS.trim() : '';

    if (brevoKey) {
        const sender = parseSender(process.env.EMAIL_FROM, emailUser, fromName || 'PGRS');
        if (!sender) {
            console.error('[MAIL ERROR] EMAIL_FROM is not configured for Brevo');
            return { ok: false, provider: 'brevo', error: 'EMAIL_FROM is not configured' };
        }

        const payload = {
            sender,
            to: [{ email: recipient }],
            subject
        };
        if (html) payload.htmlContent = html;
        if (text) payload.textContent = text;

        try {
            const response = await axios.post(BREVO_ENDPOINT, payload, {
                headers: {
                    'api-key': brevoKey,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                timeout: DEFAULT_TIMEOUT_MS
            });
            return {
                ok: true,
                provider: 'brevo',
                messageId: response.data?.messageId || null
            };
        } catch (err) {
            const status = err.response?.status || err.code || 'ERR';
            const shortMsg = sanitizeShortError(err.response?.data?.message || err.message);
            console.error(`[MAIL ERROR] provider=brevo status=${status} message=${shortMsg}`);
            return {
                ok: false,
                provider: 'brevo',
                status,
                error: shortMsg
            };
        }
    }

    if (emailUser && emailPass) {
        const sender = parseSender(process.env.EMAIL_FROM, emailUser, fromName || 'PGRS');
        try {
            const transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: {
                    user: emailUser,
                    pass: emailPass
                },
                connectionTimeout: DEFAULT_TIMEOUT_MS,
                greetingTimeout: DEFAULT_TIMEOUT_MS,
                socketTimeout: DEFAULT_TIMEOUT_MS
            });

            const mailOptions = {
                from: `"${sender.name}" <${sender.email}>`,
                to: recipient,
                subject
            };
            if (html) mailOptions.html = html;
            if (text) mailOptions.text = text;

            const info = await transporter.sendMail(mailOptions);
            return {
                ok: true,
                provider: 'smtp',
                messageId: info?.messageId || null
            };
        } catch (err) {
            const status = err.responseCode || err.code || 'SMTP_ERROR';
            const shortMsg = sanitizeShortError(err.message);
            console.error(`[MAIL ERROR] provider=smtp status=${status} message=${shortMsg}`);
            return {
                ok: false,
                provider: 'smtp',
                status,
                error: shortMsg
            };
        }
    }

    console.error('[MAIL ERROR] No email provider configured');
    return { ok: false, provider: null, error: 'No email provider configured' };
}

module.exports = { sendMail, getMailProvider };
