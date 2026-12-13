const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'server', '.env'), quiet: true });
const { sendMail, getMailProvider } = require('./server/services/mailService');

function parseRecipientArg(argv) {
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === '--to' && argv[i + 1]) return argv[i + 1];
        if (argv[i].startsWith('--to=')) return argv[i].slice('--to='.length);
    }
    return null;
}

async function main() {
    const provider = getMailProvider();
    console.log('BREVO_API_KEY :', process.env.BREVO_API_KEY ? 'Set' : 'NOT SET');
    console.log('EMAIL_FROM    :', process.env.EMAIL_FROM ? 'Set' : 'NOT SET');
    console.log('SMTP Fallback :', process.env.EMAIL_USER && process.env.EMAIL_PASS ? 'Set' : 'NOT SET');
    console.log('Active Driver :', provider || 'NONE');

    const recipient = parseRecipientArg(process.argv.slice(2)) || process.env.TEST_EMAIL_TO || process.env.EMAIL_FROM || process.env.EMAIL_USER;
    if (!recipient) {
        console.error('No recipient configured. Pass --to <email> or set TEST_EMAIL_TO / EMAIL_FROM.');
        process.exit(1);
    }

    const result = await sendMail({
        to: recipient,
        subject: 'PGRS Email Test',
        text: 'Email is working correctly via mailService!'
    });

    if (!result.ok) {
        console.error(`Send failed (${result.provider || 'none'}): ${result.error}`);
        process.exit(1);
    }

    console.log(`Email sent successfully via ${result.provider}${result.messageId ? ` (messageId: ${result.messageId})` : ''}.`);
}

main();
