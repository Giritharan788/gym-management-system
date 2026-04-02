// ============================================
// EMAIL SERVICE — Nodemailer (SMTP)
// ============================================

const nodemailer = require('nodemailer');

/**
 * Gmail app passwords are 16 characters; Google shows them with spaces.
 * SMTP auth must use the password without spaces.
 */
function normalizeSmtpPassword(pass) {
  if (!pass) return '';
  return pass.replace(/\s+/g, '');
}

function getSmtpCredentials() {
  const user = process.env.EMAIL_USER?.trim();
  const pass = normalizeSmtpPassword(process.env.EMAIL_PASS?.trim());
  return { user, pass };
}

function createTransporter() {
  const { user, pass } = getSmtpCredentials();
  if (!user || !pass) {
    return null;
  }

  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').toLowerCase();
  const useGmailService =
    host === 'smtp.gmail.com' &&
    /^[^\s@]+@(gmail|googlemail)\.com$/i.test(user);

  if (useGmailService) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass }
    });
  }

  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user, pass }
  });
}

/**
 * @param {string} email
 * @param {string} otp
 */
async function sendOtpEmail(email, otp) {
  const transporter = createTransporter();
  if (!transporter) {
    const err = new Error(
      'SMTP is not configured. Add EMAIL_USER and EMAIL_PASS to gym-backend/.env and restart the server.'
    );
    err.code = 'SMTP_NOT_CONFIGURED';
    throw err;
  }

  const { user } = getSmtpCredentials();

  await transporter.sendMail({
    from: `"Gym Registration" <${user}>`,
    to: email,
    subject: 'Verify your Gym Registration',
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #1e1b4b;">Verify your gym registration</h2>
        <p style="color: #52525b; font-size: 15px;">Use this code to complete your registration. It expires in 10 minutes.</p>
        <p style="font-size: 28px; font-weight: 700; letter-spacing: 0.3em; color: #4f46e5; margin: 24px 0;">${otp}</p>
        <p style="color: #a1a1aa; font-size: 12px;">If you did not request this, you can ignore this email.</p>
      </div>
    `
  });
}

function isSmtpConfigured() {
  const { user, pass } = getSmtpCredentials();
  return Boolean(user && pass);
}

module.exports = { sendOtpEmail, isSmtpConfigured };
