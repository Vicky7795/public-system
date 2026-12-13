const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });
const User = require('./models/User');

async function seedAdmin() {
    try {
        const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
        if (!uri) throw new Error('MONGODB_URI is not defined');

        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPassword = process.env.ADMIN_PASSWORD;
        if (!adminEmail || !adminPassword) {
            throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in environment variables');
        }

        const normalizedEmail = adminEmail.toLowerCase().trim();
        await mongoose.connect(uri, { autoIndex: false });
        console.log('Connected to MongoDB');

        const existingAdmin = await User.findOne({ role: 'Admin' }).select('email');
        if (existingAdmin) {
            if (existingAdmin.email !== normalizedEmail) {
                console.warn(
                    `Refusing to create a second Admin: an Admin already exists (${existingAdmin.email}), which differs from ADMIN_EMAIL (${normalizedEmail}).`
                );
            } else {
                console.log(`Single Admin already exists (${existingAdmin.email}). No changes made. Use "npm run admin:set-password" to update the Admin password.`);
            }
            return;
        }

        const admin = new User({
            name: 'System Administrator',
            email: normalizedEmail,
            password: bcrypt.hashSync(adminPassword, 10),
            role: 'Admin',
            phone: '0000000000'
        });
        await admin.save();
        console.log(`Admin created successfully for: ${normalizedEmail}`);
    } catch (err) {
        console.error('Error seeding admin:', err.message || 'Unknown error');
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

seedAdmin();
