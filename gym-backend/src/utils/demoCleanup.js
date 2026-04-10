// ============================================
// DEMO CLEANUP - AUTOMATIC DATA JANITOR
// ============================================
// Runs every hour via node-cron.
// Deletes visitor-created records (isSeeded: false)
// that are older than 24 hours, keeping the database
// clean from accumulated demo/test data.
//
// EDGE CASES HANDLED:
// 1. Trainer currentMembers count is decremented
//    when a stale member assigned to them is deleted.
// 2. Members assigned to a stale trainer get their
//    assignedTrainerId cleared (set to null).
// 3. Orphaned workout plans, diet plans, and progress
//    logs for deleted members are also cleaned up.
// ============================================

const cron = require('node-cron');
const Member = require('../models/Member');
const Trainer = require('../models/Trainer');
const Attendance = require('../models/Attendance');
const TrainerAttendance = require('../models/TrainerAttendance');
const WorkoutPlan = require('../models/WorkoutPlan');
const DietPlan = require('../models/DietPlan');
const ProgressLog = require('../models/ProgressLog');
const Announcement = require('../models/Announcement');
const User = require('../models/User');

/**
 * The filter that identifies "junk" demo data:
 * 1. isSeeded: false  → Created by a visitor, NOT by the seed file
 * 2. createdAt < 24h ago → Old enough to be considered stale
 */
function getCleanupFilter() {
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return {
    isSeeded: false,
    createdAt: { $lt: twentyFourHoursAgo }
  };
}

/**
 * Core cleanup function.
 * Scans 6 collections for stale visitor-created records,
 * handles relational edge cases, then deletes everything.
 */
async function runDemoCleanup() {
  const filter = getCleanupFilter();
  const summary = {};

  try {
    console.log('🧹 [Demo Cleanup] Starting hourly cleanup...');

    // ------------------------------------------
    // Step 1: Handle MEMBER edge cases before deletion
    // ------------------------------------------
    const staleMembers = await Member.find(filter).select('userId assignedTrainerId _id').lean();
    const staleMemberIds = staleMembers.map(m => m._id);

    // Edge Case 1: Decrement trainer's currentMembers count
    // for each stale member that was assigned to a trainer
    for (const member of staleMembers) {
      if (member.assignedTrainerId) {
        await Trainer.findOneAndUpdate(
          { userId: member.assignedTrainerId, currentMembers: { $gt: 0 } },
          { $inc: { currentMembers: -1 } }
        );
      }
    }

    // Edge Case 3: Delete orphaned child records for these members
    // (even if the child records are not yet 24h old — their parent is gone)
    if (staleMemberIds.length > 0) {
      const orphanWorkout = await WorkoutPlan.deleteMany({ memberId: { $in: staleMemberIds }, isSeeded: false });
      const orphanDiet = await DietPlan.deleteMany({ memberId: { $in: staleMemberIds }, isSeeded: false });
      const orphanProgress = await ProgressLog.deleteMany({ memberId: { $in: staleMemberIds }, isSeeded: false });

      summary.orphanedWorkoutPlans = orphanWorkout.deletedCount;
      summary.orphanedDietPlans = orphanDiet.deletedCount;
      summary.orphanedProgressLogs = orphanProgress.deletedCount;
    }

    // ------------------------------------------
    // Step 2: Handle TRAINER edge cases before deletion
    // ------------------------------------------
    const staleTrainers = await Trainer.find(filter).select('userId _id').lean();
    const staleTrainerUserIds = staleTrainers.map(t => t.userId).filter(Boolean);

    // Edge Case 2: Unset assignedTrainerId on any members
    // that were assigned to a trainer we're about to delete
    if (staleTrainerUserIds.length > 0) {
      const unassignResult = await Member.updateMany(
        { assignedTrainerId: { $in: staleTrainerUserIds } },
        { $set: { assignedTrainerId: null } }
      );
      summary.membersUnassigned = unassignResult.modifiedCount;
    }

    // ------------------------------------------
    // Step 3: Collect User IDs for account cleanup
    // ------------------------------------------
    const userIdsToDelete = [
      ...staleMembers.map(m => m.userId),
      ...staleTrainers.map(t => t.userId)
    ].filter(Boolean);

    // ------------------------------------------
    // Step 4: Delete stale records from all 6 collections
    // ------------------------------------------
    const memberResult = await Member.deleteMany(filter);
    summary.members = memberResult.deletedCount;

    const trainerResult = await Trainer.deleteMany(filter);
    summary.trainers = trainerResult.deletedCount;

    // For these 3, we use the age-based filter (some may have
    // already been caught as orphans in Step 1, that's fine)
    const workoutResult = await WorkoutPlan.deleteMany(filter);
    summary.workoutPlans = workoutResult.deletedCount;

    const dietResult = await DietPlan.deleteMany(filter);
    summary.dietPlans = dietResult.deletedCount;

    const progressResult = await ProgressLog.deleteMany(filter);
    summary.progressLogs = progressResult.deletedCount;

    const announcementResult = await Announcement.deleteMany(filter);
    summary.announcements = announcementResult.deletedCount;

    // Attendance records don't have isSeeded, so clean up
    // any non-seeded attendance older than 24h by createdAt
    const attendanceCleanupFilter = { createdAt: { $lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } };
    // Only delete attendance for members/trainers that were also stale
    if (staleMemberIds.length > 0) {
      const orphanAttendance = await Attendance.deleteMany({ memberId: { $in: staleMemberIds } });
      summary.orphanedAttendance = orphanAttendance.deletedCount;
    }
    const staleTrainerIds = staleTrainers.map(t => t._id).filter(Boolean);
    if (staleTrainerIds.length > 0) {
      const orphanTrainerAttendance = await TrainerAttendance.deleteMany({ trainerId: { $in: staleTrainerIds } });
      summary.orphanedTrainerAttendance = orphanTrainerAttendance.deletedCount;
    }

    // ------------------------------------------
    // Step 5: Delete associated User accounts
    // ------------------------------------------
    let usersDeleted = 0;
    if (userIdsToDelete.length > 0) {
      const userResult = await User.deleteMany({
        _id: { $in: userIdsToDelete }
      });
      usersDeleted = userResult.deletedCount;
    }
    summary.users = usersDeleted;

    // ------------------------------------------
    // Step 6: Log results
    // ------------------------------------------
    const totalDeleted = summary.members + summary.trainers + summary.workoutPlans +
      summary.dietPlans + summary.progressLogs + summary.announcements + summary.users +
      (summary.orphanedWorkoutPlans || 0) + (summary.orphanedDietPlans || 0) +
      (summary.orphanedProgressLogs || 0);

    if (totalDeleted > 0) {
      console.log(`🧹 [Demo Cleanup] Removed ${totalDeleted} stale records:`);
      console.log(`   Members: ${summary.members}, Trainers: ${summary.trainers}`);
      console.log(`   Workout Plans: ${summary.workoutPlans} (+${summary.orphanedWorkoutPlans || 0} orphaned)`);
      console.log(`   Diet Plans: ${summary.dietPlans} (+${summary.orphanedDietPlans || 0} orphaned)`);
      console.log(`   Progress Logs: ${summary.progressLogs} (+${summary.orphanedProgressLogs || 0} orphaned)`);
      console.log(`   Announcements: ${summary.announcements}`);
      if (summary.orphanedAttendance) {
        console.log(`   Orphaned member attendance: ${summary.orphanedAttendance}`);
      }
      if (summary.orphanedTrainerAttendance) {
        console.log(`   Orphaned trainer attendance: ${summary.orphanedTrainerAttendance}`);
      }
      console.log(`   User accounts: ${summary.users}`);
      if (summary.membersUnassigned) {
        console.log(`   Members unassigned from deleted trainers: ${summary.membersUnassigned}`);
      }
    } else {
      console.log('🧹 [Demo Cleanup] No stale demo data found. Database is clean.');
    }

    return summary;
  } catch (error) {
    console.error('❌ [Demo Cleanup] Error during cleanup:', error.message);
  }
}

/**
 * Start the cron job.
 * Schedule: '0 * * * *' = at minute 0 of every hour (once per hour).
 */
function startDemoCleanup() {
  console.log('🧹 [Demo Cleanup] Scheduler initialized — runs every hour');

  cron.schedule('0 * * * *', () => {
    runDemoCleanup();
  });

  // Run once immediately on server start to clean anything that piled up
  runDemoCleanup();
}

module.exports = { startDemoCleanup, runDemoCleanup };
