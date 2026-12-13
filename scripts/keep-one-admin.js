const fs = require('fs');
const path = require('path');
const readline = require('readline/promises');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

const User = require('../server/models/User');
const Complaint = require('../server/models/Complaint');
const Notification = require('../server/models/Notification');

dotenv.config({ path: path.join(__dirname, '..', 'server', '.env'), quiet: true });

function sanitizeMessage(msg) {
    return String(msg || 'Unknown error').replace(/(mongodb(?:\+srv)?:\/\/)([^@\s]+@)/gi, '$1***@');
}

function parseArgs(argv) {
    let keepEmail = null;
    let isConfirm = false;
    let hasProdAck = false;

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--confirm') {
            isConfirm = true;
        } else if (arg === '--i-know-this-is-production') {
            hasProdAck = true;
        } else if (arg === '--keep') {
            if (i + 1 >= argv.length) {
                throw new Error('Missing email after --keep');
            }
            keepEmail = argv[++i];
        } else if (arg.startsWith('--keep=')) {
            keepEmail = arg.slice('--keep='.length);
        } else {
            throw new Error(`Unknown argument: ${arg}`);
        }
    }

    return { keepEmail, isConfirm, hasProdAck };
}

function buildBackupFilename() {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    return `admins-${stamp}.json`;
}

async function promptForDatabaseName(expectedDbName) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    try {
        const answer = await rl.question(
            `\nTo confirm PERMANENT deletion of non-kept Admin accounts, type the exact database name "${expectedDbName}": `
        );
        return answer.trim() === expectedDbName;
    } finally {
        rl.close();
    }
}

async function main() {
    let parsed;
    try {
        parsed = parseArgs(process.argv.slice(2));
    } catch (err) {
        console.error(`Error: ${err.message}`);
        console.error('Usage: node scripts/keep-one-admin.js --keep <email> [--confirm] [--i-know-this-is-production]');
        process.exit(1);
    }

    const { keepEmail, isConfirm, hasProdAck } = parsed;
    if (!keepEmail || !keepEmail.trim()) {
        console.error('Error: --keep <email> is required.');
        console.error('Usage: node scripts/keep-one-admin.js --keep <email> [--confirm] [--i-know-this-is-production]');
        process.exit(1);
    }

    const normalizedKeep = keepEmail.toLowerCase().trim();

    if (isConfirm && process.env.NODE_ENV === 'production' && !hasProdAck) {
        console.error('Refusing to run: NODE_ENV is "production" without --i-know-this-is-production.');
        process.exit(1);
    }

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

        const dbName = mongoose.connection.name || mongoose.connection.db?.databaseName || '';
        const admins = await User.find({ role: 'Admin' }).select('_id email').lean();

        const keepTarget = admins.find((a) => a.email === normalizedKeep);
        if (!keepTarget) {
            console.error(`Refusing to proceed: "${normalizedKeep}" is not an existing Admin account.`);
            if (admins.length > 0) {
                console.error('Existing Admin emails:');
                admins.forEach((a) => console.error(`  - ${a.email}`));
            }
            process.exitCode = 1;
            return;
        }

        const toDelete = admins.filter((a) => String(a._id) !== String(keepTarget._id));

        console.log(`Mode       : ${isConfirm ? 'CONFIRMED DELETION' : 'DRY RUN (read-only)'}`);
        console.log(`Database   : ${dbName || '(unknown)'}`);
        console.log(`Keep Admin : ${keepTarget.email}`);
        console.log(`Delete (${toDelete.length}) :`);
        if (toDelete.length === 0) {
            console.log('  (none — only one Admin exists)');
            return;
        }
        toDelete.forEach((a) => console.log(`  - ${a.email}`));

        if (!isConfirm) {
            console.log('\n[DRY RUN] Nothing was backed up or deleted. Re-run with --confirm to execute.');
            return;
        }

        if (!dbName) {
            console.error('Error: Could not determine database name for confirmation.');
            process.exitCode = 1;
            return;
        }

        const matched = await promptForDatabaseName(dbName);
        if (!matched) {
            console.error('Database name did not match. Aborting without modifying any data.');
            process.exitCode = 1;
            return;
        }

        const deleteIds = toDelete.map((a) => a._id);
        const backupsDir = path.join(__dirname, '..', 'backups');
        fs.mkdirSync(backupsDir, { recursive: true });
        const backupFile = buildBackupFilename();
        const backupPath = path.join(backupsDir, backupFile);

        const [deletedUsersBackup, deletedNotificationsBackup, affectedComplaints] = await Promise.all([
            User.find({ _id: { $in: deleteIds } }).lean(),
            Notification.find({ recipientId: { $in: deleteIds } }).lean(),
            Complaint.find({
                $or: [
                    { userId: { $in: deleteIds } },
                    { assignedOfficerId: { $in: deleteIds } }
                ]
            }).lean()
        ]);

        const backupPayload = {
            metadata: {
                exportedAt: new Date().toISOString(),
                database: dbName,
                keptAdminEmail: keepTarget.email,
                deletedAdminEmails: toDelete.map((a) => a.email)
            },
            deletedAdmins: deletedUsersBackup,
            deletedNotifications: deletedNotificationsBackup,
            affectedComplaintsSnapshot: affectedComplaints
        };

        fs.writeFileSync(backupPath, JSON.stringify(backupPayload, null, 2), 'utf8');
        console.log(`\nBackup written to backups/${backupFile}`);

        const [userRes, notifRes] = await Promise.all([
            User.deleteMany({ _id: { $in: deleteIds }, role: 'Admin' }),
            Notification.deleteMany({ recipientId: { $in: deleteIds } })
        ]);

        const remainingAdmins = await User.find({ role: 'Admin' }).select('email').lean();
        console.log(`Deleted Admin accounts : ${userRes.deletedCount}`);
        console.log(`Deleted Notifications  : ${notifRes.deletedCount}`);
        console.log(`Remaining Admin (${remainingAdmins.length})  : ${remainingAdmins.map((a) => a.email).join(', ')}`);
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
