const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const Department = require('../models/Department');
const { auth, adminAuth } = require('../middleware/auth');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const sanitizeOfficer = (userDoc) => {
    if (!userDoc) return null;
    const obj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
    delete obj.password;
    delete obj.resetToken;
    delete obj.resetTokenExpiry;
    delete obj.otp;
    delete obj.otpExpiry;
    delete obj.otpAttempts;
    return obj;
};

const safeEqualHex = (a, b) => {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length === 0 || a.length !== b.length) {
        return false;
    }
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

const isAuthorizedAdminUser = (user) => {
    if (!user || user.role !== 'Admin') return true;
    const allowedAdminEmail = process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.toLowerCase().trim() : '';
    if (!allowedAdminEmail) return true;
    return user.email === allowedAdminEmail;
};

// In-Memory Rate Limiter (OTP, Forgot Password, Reset Password)
const resetRateLimits = new Map();
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_MAX_ATTEMPTS = 5;

const checkResetRateLimit = (key) => {
    const now = Date.now();
    if (resetRateLimits.size > 1000) {
        for (const [k, entry] of resetRateLimits.entries()) {
            if (entry.resetAt <= now) resetRateLimits.delete(k);
        }
    }
    const entry = resetRateLimits.get(key);
    if (!entry || entry.resetAt <= now) {
        resetRateLimits.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
        return true;
    }
    if (entry.count >= RATE_MAX_ATTEMPTS) {
        return false;
    }
    entry.count += 1;
    return true;
};

const verifyInviteCode = (candidate) => {
    const expected = process.env.OFFICER_INVITE_CODE;
    if (typeof expected !== 'string' || !expected.trim()) {
        return { configured: false, valid: false };
    }
    if (typeof candidate !== 'string' || !candidate) {
        return { configured: true, valid: false };
    }
    const candidateDigest = crypto.createHash('sha256').update(candidate).digest();
    const expectedDigest = crypto.createHash('sha256').update(expected).digest();
    return { configured: true, valid: crypto.timingSafeEqual(candidateDigest, expectedDigest) };
};

// Nodemailer transporter (Gmail SMTP)
const createTransporter = () => {
    return nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });
};

// Public Citizen Registration ONLY (ignores any client-supplied role)
router.post('/register', async (req, res) => {
    try {
        const { name, phone, email, password } = req.body || {};

        const trimmedName = typeof name === 'string' ? name.trim() : '';
        if (!trimmedName) return res.status(400).json({ message: 'Full name is required' });

        const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : '';
        if (!normalizedEmail) return res.status(400).json({ message: 'Email is required' });

        const normalizedPhone = phone !== undefined && phone !== null ? phone.toString().trim() : '';
        if (!normalizedPhone) return res.status(400).json({ message: 'Phone number is required' });

        if (typeof password !== 'string' || password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const existingEmail = await User.findOne({ email: normalizedEmail }).select('_id');
        if (existingEmail) {
            return res.status(400).json({ message: 'User already exists with this email address' });
        }

        const existingPhone = await User.findOne({ phone: normalizedPhone }).select('_id');
        if (existingPhone) {
            return res.status(400).json({ message: 'User already exists with this phone number' });
        }

        const user = new User({
            name: trimmedName,
            phone: normalizedPhone,
            email: normalizedEmail,
            password: bcrypt.hashSync(password, 10),
            role: 'Citizen'
        });
        await user.save();

        const token = jwt.sign({ id: user._id, role: user.role, departmentId: user.departmentId }, process.env.JWT_SECRET);
        res.json({ token, user: { id: user._id, name: user.name, role: user.role, departmentId: user.departmentId } });
    } catch (err) {
        console.error('Registration Error:', err.message);
        if (err.code === 11000) {
            const field = err.keyPattern ? Object.keys(err.keyPattern)[0] : 'field';
            return res.status(400).json({ message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists. Please use another or login.` });
        }
        res.status(500).json({ message: err.message || 'Server error during registration' });
    }
});

// Disabled Admin Registration Routes
router.post('/admin/register', (req, res) => {
    return res.status(403).json({ message: 'Registration is not permitted.' });
});

router.post('/admin-register', (req, res) => {
    return res.status(403).json({ message: 'Registration is not permitted.' });
});

// Officer Self-Registration (Invite-Code Gated, Role Locked to Officer)
router.post('/officer-register', async (req, res) => {
    try {
        const body = req.body || {};
        if (Object.prototype.hasOwnProperty.call(body, 'role') && body.role !== undefined && body.role !== 'Officer') {
            return res.status(403).json({ message: 'Role assignment is not permitted.' });
        }

        const { configured, valid } = verifyInviteCode(body.inviteCode);
        if (!configured) {
            return res.status(403).json({ message: 'Officer registration is currently disabled.' });
        }
        if (!valid) {
            return res.status(403).json({ message: 'Invalid invite code.' });
        }

        const { name, phone, email, password, departmentId, assignedArea, designation } = body;

        const trimmedName = typeof name === 'string' ? name.trim() : '';
        if (!trimmedName) return res.status(400).json({ message: 'Full name is required' });

        const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : '';
        if (!normalizedEmail) return res.status(400).json({ message: 'Email is required' });

        const normalizedPhone = phone !== undefined && phone !== null ? phone.toString().trim() : '';
        if (!normalizedPhone) return res.status(400).json({ message: 'Phone number is required' });

        if (typeof password !== 'string' || password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        if (!departmentId || !mongoose.isValidObjectId(departmentId)) {
            return res.status(400).json({ message: 'Valid department is required' });
        }
        const deptExists = await Department.exists({ _id: departmentId });
        if (!deptExists) {
            return res.status(400).json({ message: 'Selected department does not exist' });
        }

        const existingEmail = await User.findOne({ email: normalizedEmail }).select('_id');
        if (existingEmail) {
            return res.status(400).json({ message: 'User already exists with this email address' });
        }

        const existingPhone = await User.findOne({ phone: normalizedPhone }).select('_id');
        if (existingPhone) {
            return res.status(400).json({ message: 'User already exists with this phone number' });
        }

        const user = new User({
            name: trimmedName,
            phone: normalizedPhone,
            email: normalizedEmail,
            password: bcrypt.hashSync(password, 10),
            role: 'Officer',
            departmentId,
            assignedArea: typeof assignedArea === 'string' && assignedArea.trim() ? assignedArea.trim() : undefined,
            designation: typeof designation === 'string' && designation.trim() ? designation.trim() : 'Officer',
            status: 'Active'
        });
        await user.save();

        const token = jwt.sign({ id: user._id, role: user.role, departmentId: user.departmentId }, process.env.JWT_SECRET);
        res.json({ token, user: { id: user._id, name: user.name, role: user.role, departmentId: user.departmentId } });
    } catch (err) {
        console.error('Officer Registration Error:', err.message);
        if (err.code === 11000) {
            const field = err.keyPattern ? Object.keys(err.keyPattern)[0] : 'field';
            return res.status(400).json({ message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists. Please use another or login.` });
        }
        res.status(500).json({ message: err.message || 'Server error during officer registration' });
    }
});

// Citizen Login
router.post('/citizen/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const normalizedEmail = email.toLowerCase().trim();

        const user = await User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }
        
        if (user.role !== 'Citizen') {
            return res.status(403).json({ message: 'Access Denied: Please use the Officer portal.' });
        }

        const isMatch = bcrypt.compareSync(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign({ id: user._id, role: user.role, departmentId: user.departmentId }, process.env.JWT_SECRET);
        res.json({ token, user: { id: user._id, name: user.name, role: user.role, departmentId: user.departmentId } });
    } catch (err) {
        console.error('[CITIZEN LOGIN ERROR]:', err);
        res.status(500).json({ message: err.message });
    }
});

// Officer/Admin Login
router.post('/officer/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const normalizedEmail = email.toLowerCase().trim();

        const user = await User.findOne({ email: normalizedEmail }).populate('departmentId');
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }
        
        if (user.role !== 'Officer' && user.role !== 'Admin') {
            return res.status(403).json({ message: 'Access Denied: Please use the Citizen portal.' });
        }

        if (!isAuthorizedAdminUser(user)) {
            return res.status(403).json({ message: 'Access Denied: This admin account is not authorized.' });
        }

        const isMatch = bcrypt.compareSync(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        const deptId = user.departmentId ? user.departmentId._id : null;
        const deptName = user.departmentId ? user.departmentId.departmentName : null;

        const token = jwt.sign({ id: user._id, role: user.role, departmentId: deptId }, process.env.JWT_SECRET);
        res.json({ 
            token, 
            user: { 
                id: user._id, 
                name: user.name, 
                role: user.role, 
                departmentId: deptId,
                department: deptName 
            } 
        });
    } catch (err) {
        console.error('[OFFICER LOGIN ERROR]:', err);
        res.status(500).json({ message: err.message });
    }

});

// Create Officer (Admin Only)
router.post('/officers', auth, adminAuth, async (req, res) => {
    try {
        const body = req.body || {};
        if (Object.prototype.hasOwnProperty.call(body, 'role') && body.role !== undefined && body.role !== 'Officer') {
            return res.status(403).json({ message: 'Role assignment is not permitted.' });
        }

        const { name, phone, email, password, departmentId, assignedArea, designation, status } = body;

        const trimmedName = typeof name === 'string' ? name.trim() : '';
        if (!trimmedName) return res.status(400).json({ message: 'Full name is required' });

        const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : '';
        if (!normalizedEmail) return res.status(400).json({ message: 'Email is required' });

        const normalizedPhone = phone !== undefined && phone !== null ? phone.toString().trim() : '';
        if (!normalizedPhone) return res.status(400).json({ message: 'Phone number is required' });

        if (typeof password !== 'string' || password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        if (departmentId && !mongoose.isValidObjectId(departmentId)) {
            return res.status(400).json({ message: 'Invalid department ID' });
        }

        const existingEmail = await User.findOne({ email: normalizedEmail }).select('_id');
        if (existingEmail) {
            return res.status(400).json({ message: 'User already exists with this email address' });
        }

        const existingPhone = await User.findOne({ phone: normalizedPhone }).select('_id');
        if (existingPhone) {
            return res.status(400).json({ message: 'User already exists with this phone number' });
        }

        const safeStatus = status === 'Inactive' ? 'Inactive' : 'Active';
        const officer = new User({
            name: trimmedName,
            phone: normalizedPhone,
            email: normalizedEmail,
            password: bcrypt.hashSync(password, 10),
            role: 'Officer',
            departmentId: departmentId || undefined,
            assignedArea: typeof assignedArea === 'string' && assignedArea.trim() ? assignedArea.trim() : undefined,
            designation: typeof designation === 'string' && designation.trim() ? designation.trim() : 'Officer',
            status: safeStatus
        });
        await officer.save();

        res.status(201).json({ message: 'Officer created successfully', officer: sanitizeOfficer(officer) });
    } catch (err) {
        console.error('Create Officer Error:', err.message);
        if (err.code === 11000) {
            const field = err.keyPattern ? Object.keys(err.keyPattern)[0] : 'field';
            return res.status(400).json({ message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists. Please use another.` });
        }
        res.status(500).json({ message: err.message || 'Server error creating officer' });
    }
});

// Get all Officers (Admin Only)
router.get('/officers', auth, adminAuth, async (req, res) => {
    try {
        const officers = await User.find({ role: 'Officer' }, 'name email phone departmentId assignedArea designation status resolvedCount overdueCount escalatedCount')
            .populate('departmentId', 'departmentName');
        res.json(officers);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get Single Officer or Admin (Admin Only)
router.get('/officers/:id', auth, adminAuth, async (req, res) => {
    try {
        const officer = await User.findOne({
            _id: req.params.id,
            role: { $in: ['Officer', 'Admin'] }
        })
            .select('-password -resetToken -resetTokenExpiry -otp -otpExpiry -otpAttempts')
            .populate('departmentId', 'departmentName');
        if (!officer) return res.status(404).json({ message: 'Officer not found' });
        res.json(officer);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Update Officer (Admin Only)
router.patch('/officers/:id', auth, adminAuth, async (req, res) => {
    try {
        const body = req.body || {};
        if (Object.prototype.hasOwnProperty.call(body, 'role') && body.role !== undefined && body.role !== 'Officer') {
            return res.status(403).json({ message: 'Role assignment is not permitted.' });
        }

        const { name, email, phone, departmentId, assignedArea, designation, status } = body;
        const officer = await User.findById(req.params.id);
        if (!officer || officer.role !== 'Officer') return res.status(404).json({ message: 'Officer not found' });

        if (typeof name === 'string' && name.trim()) officer.name = name.trim();
        if (typeof email === 'string' && email.trim()) officer.email = email.toLowerCase().trim();
        if (phone !== undefined && phone !== null && phone.toString().trim()) officer.phone = phone.toString().trim();
        if (departmentId) {
            if (!mongoose.isValidObjectId(departmentId)) {
                return res.status(400).json({ message: 'Invalid department ID' });
            }
            officer.departmentId = departmentId;
        }
        if (typeof assignedArea === 'string') officer.assignedArea = assignedArea.trim();
        if (typeof designation === 'string' && designation.trim()) officer.designation = designation.trim();
        if (status !== undefined) {
            if (!['Active', 'Inactive'].includes(status)) {
                return res.status(400).json({ message: 'Invalid officer status' });
            }
            officer.status = status;
        }

        await officer.save();
        res.json({ message: 'Officer updated successfully', officer: sanitizeOfficer(officer) });
    } catch (err) {
        if (err.code === 11000) {
            const field = err.keyPattern ? Object.keys(err.keyPattern)[0] : 'field';
            return res.status(400).json({ message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists.` });
        }
        res.status(500).json({ message: err.message });
    }
});

// Delete Officer (Admin Only)
router.delete('/officers/:id', auth, adminAuth, async (req, res) => {
    try {
        const officer = await User.findById(req.params.id);
        if (!officer || officer.role !== 'Officer') return res.status(404).json({ message: 'Officer not found' });

        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'Officer deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});


// Google Sign-In
router.post('/google', async (req, res) => {
    try {
        const { credential } = req.body || {};
        if (!credential || typeof credential !== 'string') {
            return res.status(400).json({ message: 'Google credential is required' });
        }
        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });
        const { email, name, sub: googleId } = ticket.getPayload();
        const normalizedEmail = email.toLowerCase().trim();

        let user = await User.findOne({
            $or: [{ googleId }, { email: normalizedEmail }]
        });

        if (!user) {
            // Create new Citizen user (role locked to Citizen)
            user = new User({
                name,
                email: normalizedEmail,
                googleId,
                role: 'Citizen',
                phone: `G-${googleId.slice(-8)}` // Placeholder phone for Google users
            });
            await user.save();
        } else if (!user.googleId) {
            // Link Google ID to existing account
            user.googleId = googleId;
            await user.save();
        }

        if (user.role !== 'Citizen') {
            return res.status(403).json({ message: 'Access Denied: Please use the Officer portal.' });
        }

        const token = jwt.sign(
            { id: user._id, role: user.role, departmentId: user.departmentId },
            process.env.JWT_SECRET
        );

        res.json({
            token,
            user: { id: user._id, name: user.name, role: user.role, departmentId: user.departmentId }
        });
    } catch (err) {
        console.error('Google Auth Error:', err);
        res.status(500).json({ message: 'Google authentication failed' });
    }
});

// Get Notifications
router.get('/notifications', auth, async (req, res) => {
    try {
        const Notification = require('../models/Notification');
        const list = await Notification.find({ recipientId: req.user.id }).sort({ createdAt: -1 }).limit(20);
        res.json(list);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Mark All as Read
router.post('/notifications/read-all', auth, async (req, res) => {
    try {
        const notificationService = require('../services/notificationService');
        await notificationService.markAllRead(req.user.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─────────────────────────────────────────────
// Send OTP – Officer / Admin Forgot Password
// ─────────────────────────────────────────────
router.post('/send-otp', async (req, res) => {
    try {
        const rawEmail = req.body?.email;
        const normalizedEmail = typeof rawEmail === 'string' ? rawEmail.toLowerCase().trim() : '';
        const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';

        if (!checkResetRateLimit(`otp-send:ip:${clientIp}`) || (normalizedEmail && !checkResetRateLimit(`otp-send:email:${normalizedEmail}`))) {
            return res.status(429).json({ message: 'Too many OTP requests. Please try again later.' });
        }

        if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({ message: 'Please enter a valid email address.' });
        }

        const genericResponse = { message: 'If this email is registered, a verification code has been sent.' };
        const user = await User.findOne({ email: normalizedEmail });

        if (!user || !['Officer', 'Admin'].includes(user.role) || !isAuthorizedAdminUser(user)) {
            return res.json(genericResponse);
        }

        // Generate cryptographically secure 6-digit OTP; store only SHA-256 hash
        const otp = crypto.randomInt(100000, 1000000).toString();
        const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

        user.otp = otpHash;
        user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
        user.otpAttempts = 0;
        await user.save();

        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            try {
                const transporter = createTransporter();
                await transporter.sendMail({
                    from: `"Duty Desk Entry Portal" <${process.env.EMAIL_USER}>`,
                    to: user.email,
                    subject: 'Password Reset Verification Code – Duty Desk Entry Portal',
                    html: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                            <div style="background: #0D47A1; padding: 24px; text-align: center;">
                                <h2 style="color: white; margin: 0;">Duty Desk Entry Portal</h2>
                                <p style="color: #90CAF9; margin: 4px 0 0;">Government of India</p>
                            </div>
                            <div style="padding: 32px; background: #f9fafb; border: 1px solid #e5e7eb;">
                                <h3 style="color: #1e293b;">Password Reset OTP</h3>
                                <p style="color: #475569;">Hello <strong>${user.name}</strong>,</p>
                                <p style="color: #475569;">Your One-Time Password (OTP) for password reset is:</p>
                                <div style="text-align: center; margin: 24px 0;">
                                    <span style="font-size: 36px; font-weight: bold; letter-spacing: 12px; color: #0D47A1; background: #EFF6FF; padding: 16px 24px; border-radius: 8px; border: 2px dashed #93C5FD;">${otp}</span>
                                </div>
                                <p style="color: #94a3b8; font-size: 13px;">This OTP is valid for <strong>10 minutes</strong> and can be used once. Do not share it with anyone.</p>
                            </div>
                        </div>
                    `
                });
            } catch (emailErr) {
                console.error('[OTP EMAIL ERROR]:', emailErr.message);
            }
        } else {
            console.error('[SEND OTP CONFIG ERROR]: EMAIL_USER or EMAIL_PASS is not configured.');
        }

        return res.json(genericResponse);
    } catch (err) {
        console.error('[SEND OTP ERROR]:', err.message);
        res.status(500).json({ message: 'Failed to generate OTP. Please try again.' });
    }
});

// ─────────────────────────────────────────────
// Verify OTP – Officer / Admin
// ─────────────────────────────────────────────
router.post('/verify-otp', async (req, res) => {
    try {
        const rawEmail = req.body?.email;
        const rawOtp = req.body?.otp;
        const normalizedEmail = typeof rawEmail === 'string' ? rawEmail.toLowerCase().trim() : '';
        const otpInput = typeof rawOtp === 'string' || typeof rawOtp === 'number' ? String(rawOtp).trim() : '';
        const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';

        if (!checkResetRateLimit(`otp-verify:ip:${clientIp}`) || (normalizedEmail && !checkResetRateLimit(`otp-verify:email:${normalizedEmail}`))) {
            return res.status(429).json({ message: 'Too many verification attempts. Please try again later.' });
        }

        if (!normalizedEmail || !otpInput) {
            return res.status(400).json({ message: 'Email and OTP are required' });
        }

        const user = await User.findOne({ email: normalizedEmail });
        if (!user || !['Officer', 'Admin'].includes(user.role) || !isAuthorizedAdminUser(user)) {
            return res.status(400).json({ message: 'Invalid or expired OTP.' });
        }

        const MAX_OTP_ATTEMPTS = 5;
        if ((user.otpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
            user.otp = undefined;
            user.otpExpiry = undefined;
            user.otpAttempts = 0;
            await user.save();
            return res.status(429).json({ message: 'Too many attempts. Please request a new OTP.' });
        }

        if (!user.otp || !user.otpExpiry || new Date() > user.otpExpiry) {
            return res.status(400).json({ message: 'OTP has expired or is invalid. Please request a new one.' });
        }

        const candidateOtpHash = crypto.createHash('sha256').update(otpInput).digest('hex');
        if (!safeEqualHex(candidateOtpHash, user.otp)) {
            user.otpAttempts = (user.otpAttempts || 0) + 1;
            const exhausted = user.otpAttempts >= MAX_OTP_ATTEMPTS;
            if (exhausted) {
                user.otp = undefined;
                user.otpExpiry = undefined;
            }
            await user.save();
            if (exhausted) {
                return res.status(429).json({ message: 'Too many attempts. Please request a new OTP.' });
            }
            const remaining = MAX_OTP_ATTEMPTS - user.otpAttempts;
            return res.status(400).json({ message: `Incorrect OTP. ${remaining} attempt(s) remaining.` });
        }

        // OTP valid — single-use: invalidate OTP and store only hashed reset token
        const rawResetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenHash = crypto.createHash('sha256').update(rawResetToken).digest('hex');
        user.resetToken = resetTokenHash;
        user.resetTokenExpiry = new Date(Date.now() + 10 * 60 * 1000);
        user.otp = undefined;
        user.otpExpiry = undefined;
        user.otpAttempts = 0;
        await user.save();

        res.json({ message: 'OTP verified successfully.', resetToken: rawResetToken });
    } catch (err) {
        console.error('[VERIFY OTP ERROR]:', err.message);
        res.status(500).json({ message: 'Verification failed. Please try again.' });
    }
});

// ─────────────────────────────────────────────
// Forgot Password – Officer / Admin
// ─────────────────────────────────────────────
router.post('/forgot-password', async (req, res) => {
    try {
        const rawEmail = req.body?.email;
        const normalizedEmail = typeof rawEmail === 'string' ? rawEmail.toLowerCase().trim() : '';
        const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';

        if (!checkResetRateLimit(`forgot:ip:${clientIp}`) || (normalizedEmail && !checkResetRateLimit(`forgot:email:${normalizedEmail}`))) {
            return res.status(429).json({ message: 'Too many password reset requests. Please try again later.' });
        }

        if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({ message: 'Please enter a valid email address.' });
        }

        const configuredUrl = (process.env.FRONTEND_URL || process.env.CLIENT_URL || '').trim().replace(/\/+$/, '');
        if (process.env.NODE_ENV === 'production' && !configuredUrl) {
            console.error('[FORGOT PASSWORD CONFIG ERROR]: FRONTEND_URL or CLIENT_URL is not configured.');
            return res.status(500).json({ message: 'Password reset service is not configured.' });
        }
        const clientUrl = configuredUrl || 'http://localhost:3000';

        const genericResponse = { message: 'If this email is registered, a reset link has been sent.' };
        const user = await User.findOne({ email: normalizedEmail });

        if (!user || !['Officer', 'Admin'].includes(user.role) || !isAuthorizedAdminUser(user)) {
            return res.json(genericResponse);
        }

        // Generate 32-byte random token; store only its SHA-256 hash
        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

        user.resetToken = tokenHash;
        user.resetTokenExpiry = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
        await user.save();

        const resetUrl = `${clientUrl}/officer/reset-password?token=${rawToken}`;

        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            const transporter = createTransporter();
            await transporter.sendMail({
                from: `"Duty Desk Entry Portal" <${process.env.EMAIL_USER}>`,
                to: user.email,
                subject: 'Password Reset Request – Duty Desk Entry Portal',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <div style="background: #0D47A1; padding: 24px; text-align: center;">
                            <h2 style="color: white; margin: 0;">Duty Desk Entry Portal</h2>
                            <p style="color: #90CAF9; margin: 4px 0 0;">Government of India</p>
                        </div>
                        <div style="padding: 32px; background: #f9fafb; border: 1px solid #e5e7eb;">
                            <h3 style="color: #1e293b;">Password Reset Request</h3>
                            <p style="color: #475569;">Hello <strong>${user.name}</strong>,</p>
                            <p style="color: #475569;">You requested a password reset for your ${user.role} account. Click the button below to reset your password. This link is valid for <strong>30 minutes</strong>.</p>
                            <div style="text-align: center; margin: 32px 0;">
                                <a href="${resetUrl}" style="background: #0D47A1; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 15px;">Reset Password</a>
                            </div>
                            <p style="color: #94a3b8; font-size: 13px;">If you did not request this, please ignore this email. Your password will remain unchanged.</p>
                            <p style="color: #94a3b8; font-size: 12px; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 16px;">This is an automated message. Do not reply to this email.</p>
                        </div>
                    </div>
                `
            });
        } else {
            console.error('[FORGOT PASSWORD CONFIG ERROR]: EMAIL_USER or EMAIL_PASS is not configured.');
        }

        return res.json(genericResponse);
    } catch (err) {
        console.error('[FORGOT PASSWORD ERROR]:', err.message);
        res.status(500).json({ message: 'Failed to send reset email. Please try again.' });
    }
});

// ─────────────────────────────────────────────
// Forgot Password – Citizen (Secure Token Link)
// ─────────────────────────────────────────────
router.post('/citizen/forgot-password', async (req, res) => {
    try {
        const rawEmail = req.body?.email;
        const normalizedEmail = typeof rawEmail === 'string' ? rawEmail.toLowerCase().trim() : '';
        const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';

        if (!checkResetRateLimit(`forgot:ip:${clientIp}`) || (normalizedEmail && !checkResetRateLimit(`forgot:email:${normalizedEmail}`))) {
            return res.status(429).json({ message: 'Too many password reset requests. Please try again later.' });
        }

        if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({ message: 'Please enter a valid email address.' });
        }

        const frontendUrl = (process.env.FRONTEND_URL || process.env.CLIENT_URL || '').trim().replace(/\/+$/, '');
        if (!frontendUrl) {
            console.error('[CITIZEN FORGOT PASSWORD CONFIG ERROR]: FRONTEND_URL is not configured.');
            return res.status(500).json({ message: 'Password reset service is not configured.' });
        }

        const genericResponse = { message: 'If this email is registered, a reset link has been sent.' };
        const user = await User.findOne({ email: normalizedEmail });

        // Uniform response for unknown emails or non-Citizen roles
        if (!user || user.role !== 'Citizen') {
            return res.json(genericResponse);
        }

        // Google-only citizen (no password set)
        if (!user.password && user.googleId) {
            if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
                try {
                    const transporter = createTransporter();
                    await transporter.sendMail({
                        from: `"Citizen Grievance Portal" <${process.env.EMAIL_USER}>`,
                        to: user.email,
                        subject: 'Sign in with Google – Citizen Grievance Portal',
                        html: `
                            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                                <div style="background: #1E3A8A; padding: 24px; text-align: center;">
                                    <h2 style="color: white; margin: 0;">Citizen Grievance Portal</h2>
                                    <p style="color: #BFDBFE; margin: 4px 0 0;">Public Grievance Redressal System</p>
                                </div>
                                <div style="padding: 32px; background: #f8fafc; border: 1px solid #e2e8f0;">
                                    <h3 style="color: #0f172a;">Google Sign-In Account</h3>
                                    <p style="color: #475569;">Hello <strong>${user.name}</strong>,</p>
                                    <p style="color: #475569;">Your account was created using Google Sign-In and does not use a separate password. Use Sign in with Google on the Citizen Login page to access your account.</p>
                                </div>
                            </div>
                        `
                    });
                } catch (emailErr) {
                    console.error('[CITIZEN GOOGLE HINT EMAIL ERROR]:', emailErr.message);
                }
            }
            return res.json(genericResponse);
        }

        // Generate 32-byte random token; store only its SHA-256 hash
        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

        user.resetToken = tokenHash;
        user.resetTokenExpiry = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
        await user.save();

        const resetUrl = `${frontendUrl}/citizen/reset-password?token=${rawToken}`;

        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            try {
                const transporter = createTransporter();
                await transporter.sendMail({
                    from: `"Citizen Grievance Portal" <${process.env.EMAIL_USER}>`,
                    to: user.email,
                    subject: 'Password Reset Request – Citizen Grievance Portal',
                    html: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                            <div style="background: #1E3A8A; padding: 24px; text-align: center;">
                                <h2 style="color: white; margin: 0;">Citizen Grievance Portal</h2>
                                <p style="color: #BFDBFE; margin: 4px 0 0;">Public Grievance Redressal System</p>
                            </div>
                            <div style="padding: 32px; background: #f8fafc; border: 1px solid #e2e8f0;">
                                <h3 style="color: #0f172a;">Password Reset Request</h3>
                                <p style="color: #475569;">Hello <strong>${user.name}</strong>,</p>
                                <p style="color: #475569;">You requested a password reset for your Citizen account. Click the button below to choose a new password. This link is valid for <strong>30 minutes</strong> and can be used once.</p>
                                <div style="text-align: center; margin: 32px 0;">
                                    <a href="${resetUrl}" style="background: #1E3A8A; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 15px;">Reset Password</a>
                                </div>
                                <p style="color: #64748b; font-size: 13px;">If you did not request this, please ignore this email. Your password will remain unchanged.</p>
                            </div>
                        </div>
                    `
                });
            } catch (emailErr) {
                console.error('[CITIZEN FORGOT EMAIL ERROR]:', emailErr.message);
            }
        }

        return res.json(genericResponse);
    } catch (err) {
        console.error('[CITIZEN FORGOT PASSWORD ERROR]:', err.message);
        return res.status(500).json({ message: 'Failed to process password reset request. Please try again.' });
    }
});

// ─────────────────────────────────────────────
// Reset Password – Citizen / Officer / Admin
// ─────────────────────────────────────────────
router.post('/reset-password', async (req, res) => {
    try {
        const { token, newPassword } = req.body || {};
        const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
        const validTypes = typeof token === 'string' && typeof newPassword === 'string';
        const tokenHash = validTypes && token ? crypto.createHash('sha256').update(token).digest('hex') : '';

        if (!checkResetRateLimit(`reset:ip:${clientIp}`) || (tokenHash && !checkResetRateLimit(`reset:tok:${tokenHash}`))) {
            return res.status(429).json({ message: 'Too many password reset attempts. Please try again later.' });
        }

        if (!validTypes || !token || !newPassword) return res.status(400).json({ message: 'Token and new password are required' });
        if (newPassword.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

        const user = await User.findOne({
            resetToken: tokenHash,
            resetTokenExpiry: { $gt: new Date() }
        });

        if (!user || !safeEqualHex(tokenHash, user.resetToken) || !isAuthorizedAdminUser(user)) {
            return res.status(400).json({ message: 'Reset link is invalid or has expired. Please request a new one.' });
        }

        if (user.googleId && !user.password) {
            user.resetToken = undefined;
            user.resetTokenExpiry = undefined;
            user.otp = undefined;
            user.otpExpiry = undefined;
            user.otpAttempts = 0;
            await user.save();
            return res.status(400).json({ message: 'Use Sign in with Google' });
        }

        // Hash and save new password; invalidate token & OTP after single use
        const hashedPassword = await bcrypt.hash(newPassword, 12);
        user.password = hashedPassword;
        user.resetToken = undefined;
        user.resetTokenExpiry = undefined;
        user.otp = undefined;
        user.otpExpiry = undefined;
        user.otpAttempts = 0;
        await user.save();

        res.json({ message: 'Password reset successfully. You can now login with your new password.' });
    } catch (err) {
        console.error('[RESET PASSWORD ERROR]:', err.message);
        res.status(500).json({ message: 'Failed to reset password. Please try again.' });
    }
});

module.exports = router;
