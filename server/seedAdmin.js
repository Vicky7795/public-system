const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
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
        await mongoose.connect(uri);
        console.log('Connected to MongoDB');

        const existing = await User.findOne({ email: normalizedEmail });
        if (existing) {
            console.log('Admin already exists. Updating password...');
            existing.password = bcrypt.hashSync(adminPassword, 10);
            await existing.save();
        } else {
            const admin = new User({
                name: 'System Administrator',
                email: normalizedEmail,
                password: bcrypt.hashSync(adminPassword, 10),
                role: 'Admin',
                phone: '0000000000'
            });
            await admin.save();
            console.log('Admin created successfully!');
        }

        console.log(`Admin configured for: ${normalizedEmail}`);
    } catch (err) {
        console.error('Error seeding admin:', err);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

seedAdmin();
