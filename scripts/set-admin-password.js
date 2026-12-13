const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../server/models/User');

dotenv.config({ path: path.join(__dirname, '..', 'server', '.env'), quiet: true });

function sanitizeMessage(msg) {
    return String(msg || 'Unknown error').replace(/(mongodb(?:\+srv)?:\/\/)([^@\s]+@)/gi, '$1***@');
}

async function main() {
    const adminEmail = process.env.ADMIN_EMAIL;
    const newPassword = process.env.NEW_ADMIN_PASSWORD;

    if (!adminEmail || typeof adminEmail !== 'string' || !adminEmail.trim()) {
        console.error('Error: ADMIN_EMAIL environment variable is required.');
        process.exit(1);
    }

    if (typeof newPassword !== 'string' || newPassword.length < 12) {
        console.error('Error: NEW_ADMIN_PASSWORD must be at least 12 characters.');
        process.exit(1);
    }

    const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
    if (!uri) {
        console.error('Error: MONGODB_URI is not defined in server/.env or environment.');
        process.exit(1);
    }

    const normalizedEmail = adminEmail.toLowerCase().trim();
    let connected = false;
    try {
        await mongoose.connect(uri, {
            autoIndex: false,
            serverSelectionTimeoutMS: 10000
        });
        connected = true;

        const admins = await User.find({ role: 'Admin' });
        if (admins.length === 0) {
            console.error('Error: No Admin account exists in the database.');
            process.exitCode = 1;
            return;
        }
        if (admins.length > 1) {
            console.error(`Error: Found ${admins.length} Admin accounts. Enforce a single Admin first before resetting password.`);
            process.exitCode = 1;
            return;
        }

        const admin = admins[0];
        if (admin.email !== normalizedEmail) {
            console.error('Error: Single Admin email does not match ADMIN_EMAIL.');
            process.exitCode = 1;
            return;
        }

        admin.password = bcrypt.hashSync(newPassword, 10);
        admin.resetToken = undefined;
        admin.resetTokenExpiry = undefined;
        admin.otp = undefined;
        admin.otpExpiry = undefined;
        admin.otpAttempts = 0;
        await admin.save();

        console.log('done');
    } catch (err) {
        console.error(`Error: ${sanitizeMessage(err.message)}`);
        process.exitCode = 1;
    } finally {
        if (connected) {
            await mongoose.disconnect();
        }
    }

    if (process.exitCode && process.exitCode !== 0) {
        process.exit(process.exitCode);
    }
}

main();
