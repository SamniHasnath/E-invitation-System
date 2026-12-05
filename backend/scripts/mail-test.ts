/**
 * Sends one test email using the SMTP settings in backend/.env.
 *
 *   npm run mail:test -- you@example.com
 *
 * Use it after filling in SMTP_* to confirm real delivery works before
 * customers start registering.
 */
import 'dotenv/config';
import * as nodemailer from 'nodemailer';

async function main() {
  const to = process.argv[2];
  if (!to || !/^\S+@\S+\.\S+$/.test(to)) {
    console.error('Usage: npm run mail:test -- you@example.com');
    process.exit(1);
  }
  const env = process.env;
  if ((env.MAIL_TRANSPORT ?? 'console').toLowerCase() !== 'smtp') {
    console.error('MAIL_TRANSPORT is not "smtp" in backend/.env — set it to smtp and fill in SMTP_HOST, SMTP_USER and SMTP_PASS.');
    process.exit(1);
  }
  if (!env.SMTP_HOST) {
    console.error('SMTP_HOST is empty in backend/.env.');
    process.exit(1);
  }
  const port = Number(env.SMTP_PORT ?? 587);
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: (env.SMTP_SECURE ?? 'false').toLowerCase() === 'true',
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });

  console.log(`Connecting to ${env.SMTP_HOST}:${port} …`);
  await transporter.verify();
  console.log('✔ SMTP login OK');

  const info = await transporter.sendMail({
    from: env.MAIL_FROM ?? 'InviteAura <no-reply@inviteaura.local>',
    to,
    subject: 'InviteAura test email',
    text: 'This is a test from your InviteAura backend. If you can read this, verification emails will be delivered.',
    html: '<p style="font-family:Georgia,serif;font-size:20px">InviteAura</p><p>This is a test from your InviteAura backend. If you can read this, <strong>verification emails will be delivered</strong>.</p>',
  });
  console.log(`✔ Sent (message id ${info.messageId}). Check the inbox and the spam folder of ${to}.`);
}

main().catch((err: Error) => {
  console.error(`✖ Email failed: ${err.message}`);
  if (/Invalid login|Username and Password not accepted|535/i.test(err.message)) {
    console.error('  → The username or password was rejected. For Gmail, use an App Password (not your normal password).');
  }
  process.exit(1);
});
