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

// ============================================
// NOTIFICATION EMAIL HELPERS
// ============================================

const BRAND_COLOR = '#4f46e5';
const BG_COLOR = '#f4f4f5';

function emailWrapper(bodyHtml) {
  return `
    <div style="background:${BG_COLOR}; padding:32px 0; font-family: system-ui, -apple-system, sans-serif;">
      <div style="max-width:560px; margin:0 auto; background:#fff; border-radius:12px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.06);">
        <div style="background:${BRAND_COLOR}; padding:20px 28px;">
          <h1 style="margin:0; color:#fff; font-size:22px; font-weight:700;">🏋️ GymPro</h1>
        </div>
        <div style="padding:28px;">${bodyHtml}</div>
        <div style="padding:16px 28px; border-top:1px solid #e4e4e7; text-align:center;">
          <p style="margin:0; color:#a1a1aa; font-size:12px;">You received this because you are a member of this gym. Do not reply to this email.</p>
        </div>
      </div>
    </div>
  `;
}

/**
 * Send announcement notification email to a list of recipients
 * @param {string[]} emails - array of recipient emails
 * @param {{ title: string, content: string, priority: string, gymName: string }} details
 */
async function sendAnnouncementEmail(emails, { title, content, priority, gymName }) {
  const transporter = createTransporter();
  if (!transporter || emails.length === 0) return;

  const { user } = getSmtpCredentials();

  const priorityBadge = priority === 'urgent'
    ? '<span style="display:inline-block;background:#ef4444;color:#fff;font-size:11px;font-weight:600;padding:2px 8px;border-radius:4px;margin-left:8px;">URGENT</span>'
    : priority === 'important'
      ? '<span style="display:inline-block;background:#f59e0b;color:#fff;font-size:11px;font-weight:600;padding:2px 8px;border-radius:4px;margin-left:8px;">IMPORTANT</span>'
      : '';

  const html = emailWrapper(`
    <p style="color:#71717a; font-size:13px; margin:0 0 4px;">New announcement from <strong>${gymName}</strong></p>
    <h2 style="color:#1e1b4b; margin:8px 0 16px; font-size:20px;">${title}${priorityBadge}</h2>
    <div style="color:#3f3f46; font-size:15px; line-height:1.6; white-space:pre-line;">${content}</div>
  `);

  // Send to all recipients using BCC for privacy
  try {
    await transporter.sendMail({
      from: `"${gymName}" <${user}>`,
      to: user,          // send to self
      bcc: emails,       // actual recipients
      subject: `📢 ${title}`,
      html
    });
  } catch (err) {
    console.error('Failed to send announcement email:', err.message);
  }
}

/**
 * Send diet plan notification email to a member
 * @param {string} email - member email
 * @param {{ memberName: string, planName: string, dietType: string, trainerName: string, gymName: string }} details
 */
async function sendDietPlanEmail(email, { memberName, planName, dietType, trainerName, gymName }) {
  const transporter = createTransporter();
  if (!transporter) return;

  const { user } = getSmtpCredentials();

  const typeLabel = dietType === 'veg' ? '🥬 Vegetarian' : '🍗 Non-Vegetarian';

  const html = emailWrapper(`
    <p style="color:#71717a; font-size:13px; margin:0 0 4px;">${gymName}</p>
    <h2 style="color:#1e1b4b; margin:8px 0 16px; font-size:20px;">New Diet Plan Assigned 🍽️</h2>
    <p style="color:#3f3f46; font-size:15px; line-height:1.6;">
      Hi <strong>${memberName}</strong>,
    </p>
    <p style="color:#3f3f46; font-size:15px; line-height:1.6;">
      Your trainer <strong>${trainerName}</strong> has assigned you a new diet plan.
    </p>
    <table style="width:100%; border-collapse:collapse; margin:16px 0;">
      <tr>
        <td style="padding:8px 12px; background:#f4f4f5; border-radius:6px 0 0 0; color:#71717a; font-size:13px; font-weight:600;">Plan Name</td>
        <td style="padding:8px 12px; background:#f4f4f5; border-radius:0 6px 0 0; color:#1e1b4b; font-size:14px;">${planName}</td>
      </tr>
      <tr>
        <td style="padding:8px 12px; color:#71717a; font-size:13px; font-weight:600;">Type</td>
        <td style="padding:8px 12px; color:#1e1b4b; font-size:14px;">${typeLabel}</td>
      </tr>
    </table>
    <p style="color:#71717a; font-size:13px;">Log in to your dashboard to view the full plan details.</p>
  `);

  try {
    await transporter.sendMail({
      from: `"${gymName}" <${user}>`,
      to: email,
      subject: `🍽️ New Diet Plan: ${planName}`,
      html
    });
  } catch (err) {
    console.error('Failed to send diet plan email:', err.message);
  }
}

/**
 * Send workout plan notification email to a member
 * @param {string} email - member email
 * @param {{ memberName: string, planName: string, totalDays: number, trainerName: string, gymName: string }} details
 */
async function sendWorkoutPlanEmail(email, { memberName, planName, totalDays, trainerName, gymName }) {
  const transporter = createTransporter();
  if (!transporter) return;

  const { user } = getSmtpCredentials();

  const html = emailWrapper(`
    <p style="color:#71717a; font-size:13px; margin:0 0 4px;">${gymName}</p>
    <h2 style="color:#1e1b4b; margin:8px 0 16px; font-size:20px;">New Workout Plan Assigned 💪</h2>
    <p style="color:#3f3f46; font-size:15px; line-height:1.6;">
      Hi <strong>${memberName}</strong>,
    </p>
    <p style="color:#3f3f46; font-size:15px; line-height:1.6;">
      Your trainer <strong>${trainerName}</strong> has assigned you a new workout plan.
    </p>
    <table style="width:100%; border-collapse:collapse; margin:16px 0;">
      <tr>
        <td style="padding:8px 12px; background:#f4f4f5; border-radius:6px 0 0 0; color:#71717a; font-size:13px; font-weight:600;">Plan Name</td>
        <td style="padding:8px 12px; background:#f4f4f5; border-radius:0 6px 0 0; color:#1e1b4b; font-size:14px;">${planName}</td>
      </tr>
      <tr>
        <td style="padding:8px 12px; color:#71717a; font-size:13px; font-weight:600;">Duration</td>
        <td style="padding:8px 12px; color:#1e1b4b; font-size:14px;">${totalDays} day${totalDays !== 1 ? 's' : ''}</td>
      </tr>
    </table>
    <p style="color:#71717a; font-size:13px;">Log in to your dashboard to view the full plan details.</p>
  `);

  try {
    await transporter.sendMail({
      from: `"${gymName}" <${user}>`,
      to: email,
      subject: `💪 New Workout Plan: ${planName}`,
      html
    });
  } catch (err) {
    console.error('Failed to send workout plan email:', err.message);
  }
}

/**
 * Send progress log notification email to a trainer
 * @param {string} email - trainer email
 * @param {{ trainerName: string, memberName: string, weight: number, date: string, gymName: string }} details
 */
async function sendProgressLogEmail(email, { trainerName, memberName, weight, date, gymName }) {
  const transporter = createTransporter();
  if (!transporter) return;

  const { user } = getSmtpCredentials();

  const formattedDate = new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });

  const html = emailWrapper(`
    <p style="color:#71717a; font-size:13px; margin:0 0 4px;">${gymName}</p>
    <h2 style="color:#1e1b4b; margin:8px 0 16px; font-size:20px;">New Progress Log 📊</h2>
    <p style="color:#3f3f46; font-size:15px; line-height:1.6;">
      Hi <strong>${trainerName}</strong>,
    </p>
    <p style="color:#3f3f46; font-size:15px; line-height:1.6;">
      Your member <strong>${memberName}</strong> has logged new progress.
    </p>
    <table style="width:100%; border-collapse:collapse; margin:16px 0;">
      <tr>
        <td style="padding:8px 12px; background:#f4f4f5; border-radius:6px 0 0 0; color:#71717a; font-size:13px; font-weight:600;">Weight</td>
        <td style="padding:8px 12px; background:#f4f4f5; border-radius:0 6px 0 0; color:#1e1b4b; font-size:14px;">${weight} kg</td>
      </tr>
      <tr>
        <td style="padding:8px 12px; color:#71717a; font-size:13px; font-weight:600;">Date</td>
        <td style="padding:8px 12px; color:#1e1b4b; font-size:14px;">${formattedDate}</td>
      </tr>
    </table>
    <p style="color:#71717a; font-size:13px;">Log in to your dashboard to view the full progress details.</p>
  `);

  try {
    await transporter.sendMail({
      from: `"${gymName}" <${user}>`,
      to: email,
      subject: `📊 ${memberName} logged new progress`,
      html
    });
  } catch (err) {
    console.error('Failed to send progress log email:', err.message);
  }
}

// ============================================
// ASSIGNMENT NOTIFICATIONS
// ============================================
async function sendTrainerAssignmentEmail(email, { trainerName, memberName, gymName }) {
  const transporter = createTransporter();
  if (!transporter) return;
  const { user } = getSmtpCredentials();
  const title = "New Member Assigned";
  const html = emailWrapper(`
    <h2 style="color:#1e1b4b; margin:8px 0 16px; font-size:20px;">${title}</h2>
    <p style="color:#3f3f46; font-size:15px; line-height:1.6;">Hello <strong>${trainerName}</strong>,</p>
    <p style="color:#3f3f46; font-size:15px; line-height:1.6;">A new member, <strong>${memberName}</strong>, has been assigned to you by the administrator.</p>
    <p style="color:#3f3f46; font-size:15px; line-height:1.6;">Please review their profile and prepare an initial assessment.</p>
    <br/>
    <p style="color:#71717a; font-size:13px;">Best regards,<br/>The ${gymName} Administrative Team</p>
  `);
  
  try {
    await transporter.sendMail({
      from: `"${gymName}" <${user}>`,
      to: email,
      subject: `👥 ${title}`,
      html
    });
  } catch (err) {
    console.error('Failed to send trainer assignment email:', err.message);
  }
}

async function sendMemberAssignmentEmail(email, { memberName, trainerName, gymName }) {
  const transporter = createTransporter();
  if (!transporter) return;
  const { user } = getSmtpCredentials();
  const title = "Trainer Assigned";
  const html = emailWrapper(`
    <h2 style="color:#1e1b4b; margin:8px 0 16px; font-size:20px;">${title}</h2>
    <p style="color:#3f3f46; font-size:15px; line-height:1.6;">Hello <strong>${memberName}</strong>,</p>
    <p style="color:#3f3f46; font-size:15px; line-height:1.6;">We have assigned a personal trainer to you: <strong>${trainerName}</strong>.</p>
    <p style="color:#3f3f46; font-size:15px; line-height:1.6;">Your trainer will be reaching out soon to help you build your workout and diet plans!</p>
    <br/>
    <p style="color:#71717a; font-size:13px;">Get ready to achieve your goals,<br/>The ${gymName} Team</p>
  `);
  
  try {
    await transporter.sendMail({
      from: `"${gymName}" <${user}>`,
      to: email,
      subject: `🎯 ${title}`,
      html
    });
  } catch (err) {
    console.error('Failed to send member assignment email:', err.message);
  }
}

module.exports = {
  sendOtpEmail,
  isSmtpConfigured,
  sendAnnouncementEmail,
  sendDietPlanEmail,
  sendWorkoutPlanEmail,
  sendProgressLogEmail,
  sendTrainerAssignmentEmail,
  sendMemberAssignmentEmail
};
