// ============================================
// PUSH NOTIFICATION SERVICE — OneSignal
// ============================================

const https = require('https');

const ONESIGNAL_APP_ID = process.env.ONESIGNAL_APP_ID;
const ONESIGNAL_REST_API_KEY = process.env.ONESIGNAL_REST_API_KEY;

function isOneSignalConfigured() {
  return Boolean(ONESIGNAL_APP_ID && ONESIGNAL_REST_API_KEY);
}

/**
 * Low-level helper: send a notification via OneSignal REST API
 * Uses native https so we don't add another dependency.
 */
function sendOneSignalNotification(payload) {
  return new Promise((resolve, reject) => {
    if (!isOneSignalConfigured()) {
      return resolve({ skipped: true, reason: 'OneSignal not configured' });
    }

    const data = JSON.stringify({ app_id: ONESIGNAL_APP_ID, ...payload });

    const options = {
      hostname: 'api.onesignal.com',
      path: '/api/v1/notifications',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${ONESIGNAL_REST_API_KEY}`,
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        console.log(`[OneSignal API] Status: ${res.statusCode}, Response: ${body}`);
        try { resolve(JSON.parse(body)); }
        catch { resolve({ raw: body }); }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

// ============================================
// ANNOUNCEMENT → Everyone in the org (except admin)
// ============================================

/**
 * Send push notification for a new announcement to all
 * members and trainers in the organization.
 * Uses tag-based filtering: orgId matches AND role is NOT admin.
 *
 * @param {string} orgId
 * @param {{ title: string, content: string, priority: string }} details
 */
async function sendAnnouncementPush(orgId, { title, content, priority }) {
  try {
    const headings = priority === 'urgent'
      ? `🚨 ${title}`
      : priority === 'important'
        ? `📢 ${title}`
        : `📢 ${title}`;

    await sendOneSignalNotification({
      headings: { en: headings },
      contents: { en: content.length > 200 ? content.slice(0, 197) + '...' : content },
      filters: [
        { field: 'tag', key: 'orgId', relation: '=', value: orgId },
        { operator: 'AND' },
        { field: 'tag', key: 'role', relation: '!=', value: 'admin' }
      ],
      target_channel: 'push'
    });
  } catch (err) {
    console.error('Push notification (announcement) error:', err.message);
  }
}

// ============================================
// DIET PLAN → Specific member
// ============================================

/**
 * @param {string} memberUserId — the User._id of the member
 * @param {{ planName: string, dietType: string, trainerName: string }} details
 */
async function sendDietPlanPush(memberUserId, { planName, dietType, trainerName }) {
  try {
    const typeLabel = dietType === 'veg' ? 'Vegetarian' : 'Non-Vegetarian';
    await sendOneSignalNotification({
      headings: { en: `🍽️ New Diet Plan: ${planName}` },
      contents: { en: `${trainerName} assigned you a ${typeLabel} diet plan.` },
      include_aliases: { external_id: [String(memberUserId)] },
      target_channel: 'push'
    });
  } catch (err) {
    console.error('Push notification (diet plan) error:', err.message);
  }
}

// ============================================
// WORKOUT PLAN → Specific member
// ============================================

/**
 * @param {string} memberUserId — the User._id of the member
 * @param {{ planName: string, totalDays: number, trainerName: string }} details
 */
async function sendWorkoutPlanPush(memberUserId, { planName, totalDays, trainerName }) {
  try {
    await sendOneSignalNotification({
      headings: { en: `💪 New Workout Plan: ${planName}` },
      contents: { en: `${trainerName} assigned you a ${totalDays}-day workout plan.` },
      include_aliases: { external_id: [String(memberUserId)] },
      target_channel: 'push'
    });
  } catch (err) {
    console.error('Push notification (workout plan) error:', err.message);
  }
}

// ============================================
// PROGRESS LOG → Assigned trainer
// ============================================

/**
 * @param {string} trainerUserId — the User._id of the trainer
 * @param {{ memberName: string, weight: number }} details
 */
async function sendProgressLogPush(trainerUserId, { memberName, weight }) {
  try {
    await sendOneSignalNotification({
      headings: { en: `📊 New Progress Log` },
      contents: { en: `${memberName} logged their progress — ${weight} kg.` },
      include_aliases: { external_id: [String(trainerUserId)] },
      target_channel: 'push'
    });
  } catch (err) {
    console.error('Push notification (progress log) error:', err.message);
  }
}

/**
 * Send push notification when a trainer is assigned a new member
 */
async function sendTrainerAssignedPush(trainerUserId, { memberName }) {
  try {
    await sendOneSignalNotification({
      headings: { en: `👥 New Member Assigned` },
      contents: { en: `You have been assigned a new member: ${memberName}` },
      include_aliases: { external_id: [String(trainerUserId)] }
    });
  } catch (err) {
    console.error('Push notification (trainer assignment) error:', err.message);
  }
}

/**
 * Send push notification when a member is assigned a new trainer
 */
async function sendMemberAssignedPush(memberUserId, { trainerName }) {
  try {
    await sendOneSignalNotification({
      headings: { en: `🎯 Trainer Assigned` },
      contents: { en: `You have been assigned to Trainer ${trainerName}` },
      include_aliases: { external_id: [String(memberUserId)] }
    });
  } catch (err) {
    console.error('Push notification (member assignment) error:', err.message);
  }
}

module.exports = {
  isOneSignalConfigured,
  sendAnnouncementPush,
  sendDietPlanPush,
  sendWorkoutPlanPush,
  sendProgressLogPush,
  sendTrainerAssignedPush,
  sendMemberAssignedPush
};
