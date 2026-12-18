import { appendFile } from 'node:fs/promises';
import nodemailer from 'nodemailer';

const isProduction = process.env.NODE_ENV === 'production';

// Outside production every email is also written to Backend/dev-emails.log:
// the tests read their codes from it, and you can find a code there too
const DEV_LOG = new URL('../../dev-emails.log', import.meta.url);

let mailer; // { transport, from }: made on the first email, then reused

// With SMTP_* settings in .env, emails really go out (e.g. from Gmail with an App Password).
// Without them, outside production, they go to Ethereal: a free fake inbox, nothing is delivered.
const createMailer = async () => {
  if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT || 465);
    const auth = { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS };
    // Port 465 uses TLS from the start; other ports (like 587) switch to TLS after connecting
    const transport = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth });
    return { transport, from: auth.user };
  }
  if (isProduction) throw new Error('Emails are not set up: add SMTP_HOST, SMTP_USER and SMTP_PASS to .env');

  const account = await nodemailer.createTestAccount(); // a new test inbox each time the server starts
  console.log('No SMTP settings in .env: emails go to a test inbox at ethereal.email (a link is printed for each one)');
  const transport = nodemailer.createTransport({ ...account.smtp, auth: { user: account.user, pass: account.pass } });
  return { transport, from: account.user };
};

export const sendEmail = async ({ to, subject, text }) => {
  if (!isProduction) await appendFile(DEV_LOG, `${JSON.stringify({ to, subject, text })}\n`);

  // example.com is reserved for examples and tests (our tests use it): it can't receive email
  if (to.endsWith('@example.com')) return;

  mailer ??= await createMailer();
  const info = await mailer.transport.sendMail({ from: `Chat App <${mailer.from}>`, to, subject, text });
  const link = nodemailer.getTestMessageUrl(info); // false unless it went to Ethereal
  if (link) console.log(`Email to ${to}: ${link}`);
};
