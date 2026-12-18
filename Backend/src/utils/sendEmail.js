import { appendFile } from 'node:fs/promises';
import nodemailer from 'nodemailer';

const isProduction = process.env.NODE_ENV === 'production';

const DEV_LOG = new URL('../../dev-emails.log', import.meta.url);

let mailer;

const createMailer = async () => {
  if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT || 465);
    const auth = { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS };
    const transport = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth });
    return { transport, from: auth.user };
  }
  if (isProduction) throw new Error('Emails are not set up: add SMTP_HOST, SMTP_USER and SMTP_PASS to .env');

  const account = await nodemailer.createTestAccount();
  console.log('No SMTP settings in .env: emails go to a test inbox at ethereal.email (a link is printed for each one)');
  const transport = nodemailer.createTransport({ ...account.smtp, auth: { user: account.user, pass: account.pass } });
  return { transport, from: account.user };
};

export const sendEmail = async ({ to, subject, text }) => {
  if (!isProduction) await appendFile(DEV_LOG, `${JSON.stringify({ to, subject, text })}\n`);

  if (to.endsWith('@example.com')) return;

  mailer ??= await createMailer();
  const info = await mailer.transport.sendMail({ from: `Chat App <${mailer.from}>`, to, subject, text });
  const link = nodemailer.getTestMessageUrl(info);
  if (link) console.log(`Email to ${to}: ${link}`);
};
