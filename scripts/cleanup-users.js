const fs = require('fs');
const path = require('path');
const readline = require('readline/promises');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

const User = require('../server/models/User');
const Complaint = require('../server/models/Complaint');
const Notification = require('../server/models/Notification');

dotenv.config({ path: path.join(__dirname, '..', 'server', '.env') });

const TARGET_ROLES = ['Citizen', 'Admin'];
const KEEP_ROLES = ['Officer'];
const ALLOWED_FLAGS = new Set(['--confirm', '--i-know-this-is-production']);

function sanitizeMessage(msg) {
    return String(msg || 'Unknown error').replace(/(mongodb(?:\+srv)?:\/\/)([^@\s]+@)/gi, '$1***@');
}

function buildBackupFilename() {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    return `users-${stamp}.json`;
}

async function promptForDatabaseName(expectedDbName) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    try {
        const answer = await rl.question(
            `\nTo confirm PERMANENT deletion, type the exact database name "${expectedDbName}": `
        );
        return answer.trim() === expectedDbName;
    } finally {
        rl.close();
    }
}

async function main() {
    const args = process.argv.slice(2);
    const unknownFlags = args.filter((arg) => !ALLOWED_FLAGS.has(arg));
    if (unknownFlags.length > 0) {
        console.error(`Error: Unknown argument(s): ${unknownFlags.join(', ')}`);
        console.error('Usage: node scripts/cleanup-users.js [--confirm] [--i-know-this-is-production]');
        process.exit(1);
    }

    const isConfirm = args.includes('--confirm');
    const hasProdAck = args.includes('--i-know-this-is-production');

    if (process.env.NODE_ENV === 'production' && !hasProdAck) {
        console.error(
            'Refusing to run: NODE_ENV is "production" without --i-know-this-is-production.'
        );
        console.error(
            'Pass --i-know-this-is-production explicitly if you intend to target the production database.'
        );
        process.exit(1);
    }

    const uri = process.env.MONGODB_URI;
    if (!uri) {
        console.error('Error: MONGODB_URI is not set in environment or server/.env.');
        process.exit(1);
    }

    let connected = false;
    try {
        await mongoose.connect(uri, {
            autoIndex: false,
            serverSelectionTimeoutMS: 10000
        });
        connected = true;
    } catch (err) {
        console.error(`Database connection failed: ${sanitizeMessage(err.message)}`);
        process.exit(1);
    }

    try {
        const dbName = mongoose.connection.name || mongoose.connection.db?.databaseName || '';
        const host = mongoose.connection.host || 'unknown-host';

        console.log('=== Database Target ===');
        console.log(`Mode      : ${isConfirm ? 'CONFIRMED DELETION' : 'DRY RUN (read-only)'}`);
        console.log(`Database  : ${dbName || '(unknown)'}`);
        console.log(`Host      : ${host}`);
        console.log(`NODE_ENV  : ${process.env.NODE_ENV || '(unset)'}`);

        const [
            citizenUsers,
            adminUsers,
            officerCount,
            otherRoleCount,
            totalComplaints
        ] = await Promise.all([
            User.find({ role: 'Citizen' }).select('_id resetToken otp').lean(),
            User.find({ role: 'Admin' }).select('_id resetToken otp').lean(),
            User.countDocuments({ role: 'Officer' }),
            User.countDocuments({ role: { $nin: ['Citizen', 'Admin', 'Officer'] } }),
            Complaint.countDocuments({})
        ]);

        const targetUsersMeta = [...citizenUsers, ...adminUsers];
        const deletedUserIds = targetUsersMeta.map((u) => u._id);

        const usersWithResetToken = targetUsersMeta.filter((u) => Boolean(u.resetToken)).length;
        const usersWithOtp = targetUsersMeta.filter((u) => Boolean(u.otp)).length;

        const [
            complaintsByTargetUsers,
            complaintsAssignedToTargetUsers,
            notificationsToDelete
        ] = deletedUserIds.length > 0
            ? await Promise.all([
                Complaint.countDocuments({ userId: { $in: deletedUserIds } }),
                Complaint.countDocuments({ assignedOfficerId: { $in: deletedUserIds } }),
                Notification.countDocuments({ recipientId: { $in: deletedUserIds } })
            ])
            : [0, 0, 0];

        console.log('\n=== Planned Impact Summary ===');
        console.log(`Users to DELETE (role="Citizen") : ${citizenUsers.length}`);
        console.log(`Users to DELETE (role="Admin")   : ${adminUsers.length}`);
        console.log(`Users to KEEP   (role="Officer") : ${officerCount}`);
        if (otherRoleCount > 0) {
            console.log(`Users with unexpected role (KEPT): ${otherRoleCount}`);
        }
        console.log(`Embedded reset tokens on target users (deleted with user): ${usersWithResetToken}`);
        console.log(`Embedded OTPs on target users (deleted with user)        : ${usersWithOtp}`);
        console.log(`Notifications to DELETE (recipientId in target users)    : ${notificationsToDelete}`);
        console.log(`Complaints referencing target users via userId (KEPT)    : ${complaintsByTargetUsers}`);
        if (complaintsAssignedToTargetUsers > 0) {
            console.log(`Complaints assigned to target users (KEPT)               : ${complaintsAssignedToTargetUsers}`);
        }
        console.log(`Total complaints in database (all KEPT)                  : ${totalComplaints}`);

        if (!isConfirm) {
            console.log('\n[DRY RUN] Nothing was deleted or backed up.');
            console.log('Re-run with --confirm to export a JSON backup and execute deletion.');
            return;
        }

        if (!dbName) {
            console.error('Error: Could not determine database name for interactive confirmation.');
            process.exitCode = 1;
            return;
        }

        const matched = await promptForDatabaseName(dbName);
        if (!matched) {
            console.error('Database name did not match. Aborting without modifying any data.');
            process.exitCode = 1;
            return;
        }

        if (deletedUserIds.length === 0) {
            console.log('\nNo Citizen or Admin users found to back up or delete. Exiting cleanly.');
            return;
        }

        const backupsDir = path.join(__dirname, '..', 'backups');
        fs.mkdirSync(backupsDir, { recursive: true });
        const backupFile = buildBackupFilename();
        const backupPath = path.join(backupsDir, backupFile);
        const relativeBackupPath = path.join('backups', backupFile);

        const [fullUsersBackup, fullNotificationsBackup, affectedComplaintsSnapshot] = await Promise.all([
            User.find({ role: { $in: TARGET_ROLES } }).lean(),
            Notification.find({ recipientId: { $in: deletedUserIds } }).lean(),
            Complaint.find({
                $or: [
                    { userId: { $in: deletedUserIds } },
                    { assignedOfficerId: { $in: deletedUserIds } }
                ]
            }).lean()
        ]);

        const backupData = {
            metadata: {
                exportedAt: new Date().toISOString(),
                database: dbName,
                host,
                deletedRoles: TARGET_ROLES,
                keptRoles: KEEP_ROLES,
                complaintsPolicy: 'KEEP',
                counts: {
                    citizens: citizenUsers.length,
                    admins: adminUsers.length,
                    notifications: fullNotificationsBackup.length,
                    affectedComplaints: affectedComplaintsSnapshot.length
                }
            },
            users: fullUsersBackup,
            notifications: fullNotificationsBackup,
            affectedComplaintsSnapshot
        };

        fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2), 'utf8');
        console.log(`\nBackup created: ${relativeBackupPath}`);
        console.warn(
            'WARNING: This backup file contains personal data (names, emails, phone numbers, password hashes). NEVER commit it to git.'
        );

        const [citizenDeleteRes, adminDeleteRes, notifDeleteRes] = await Promise.all([
            User.deleteMany({ role: 'Citizen' }),
            User.deleteMany({ role: 'Admin' }),
            Notification.deleteMany({ recipientId: { $in: deletedUserIds } })
        ]);

        const [remainingCitizens, remainingAdmins, remainingOfficers, remainingComplaints] = await Promise.all([
            User.countDocuments({ role: 'Citizen' }),
            User.countDocuments({ role: 'Admin' }),
            User.countDocuments({ role: 'Officer' }),
            Complaint.countDocuments({})
        ]);

        console.log('\n=== Deletion Complete ===');
        console.log(`Deleted Citizens     : ${citizenDeleteRes.deletedCount}`);
        console.log(`Deleted Admins       : ${adminDeleteRes.deletedCount}`);
        console.log(`Deleted Notifications: ${notifDeleteRes.deletedCount}`);
        console.log(`Complaints affected (KEPT): ${complaintsByTargetUsers}`);
        console.log('\n=== Remaining Records ===');
        console.log(`Remaining Citizens   : ${remainingCitizens}`);
        console.log(`Remaining Admins     : ${remainingAdmins}`);
        console.log(`Remaining Officers   : ${remainingOfficers}`);
        console.log(`Remaining Complaints : ${remainingComplaints}`);
    } catch (err) {
        console.error(`Cleanup error: ${sanitizeMessage(err.message)}`);
        process.exitCode = 1;
    } finally {
        if (connected) {
            await mongoose.disconnect();
        }
    }

    if (process.exitCode && process.exitCode !== 0) {
        process.exit(process.exitCode);
    }
    process.exit(0);
}

main();
