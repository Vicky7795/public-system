const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../server/models/User');

dotenv.config({ path: path.join(__dirname, '..', 'server', '.env'), quiet: true });

function sanitizeMessage(msg) {
    return String(msg || 'Unknown error').replace(/(mongodb(?:\+srv)?:\/\/)([^@\s]+@)/gi, '$1***@');
}

async function main() {
    const args = process.argv.slice(2);
    const allowedFlags = new Set(['--confirm']);
    const unknownFlags = args.filter((arg) => !allowedFlags.has(arg));
    if (unknownFlags.length > 0) {
        console.error(`Error: Unknown argument(s): ${unknownFlags.join(', ')}`);
        console.error('Usage: node scripts/ensure-single-admin.js [--confirm]');
        process.exit(1);
    }

    const isConfirm = args.includes('--confirm');
    const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
    if (!uri) {
        console.error('Error: MONGODB_URI is not defined in server/.env or environment.');
        process.exit(1);
    }

    let connected = false;
    try {
        await mongoose.connect(uri, {
            autoIndex: false,
            serverSelectionTimeoutMS: 10000
        });
        connected = true;

        const admins = await User.find({ role: 'Admin' }).select('email').lean();
        console.log(`Mode        : ${isConfirm ? 'CONFIRMED (will create partial unique index)' : 'DRY RUN (read-only)'}`);
        console.log(`Admin count : ${admins.length}`);
        if (admins.length > 0) {
            console.log('Admin emails:');
            admins.forEach((a) => console.log(`  - ${a.email}`));
        }

        if (admins.length > 1) {
            console.error(
                `\nRefusing to create single-Admin unique index: found ${admins.length} Admin accounts. Reduce to 1 Admin first using keep:one-admin.`
            );
            process.exitCode = 1;
            return;
        }

        if (!isConfirm) {
            console.log('\n[DRY RUN] No index was created. Re-run with --confirm to create the partial unique index.');
            return;
        }

        const indexName = await User.collection.createIndex(
            { role: 1 },
            { unique: true, partialFilterExpression: { role: 'Admin' } }
        );
        console.log(`\nPartial unique index ensured: ${indexName}`);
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
