// ============================================
// SEED SCRIPT — Full Database Population
// Run: node src/seed.js
// ============================================

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const Organization = require('./models/Organization');
const User = require('./models/User');
const Member = require('./models/Member');
const Trainer = require('./models/Trainer');
const Attendance = require('./models/Attendance');
const TrainerAttendance = require('./models/TrainerAttendance');
const ProgressLog = require('./models/ProgressLog');
const WorkoutPlan = require('./models/WorkoutPlan');
const DietPlan = require('./models/DietPlan');
const Announcement = require('./models/Announcement');
const SuperAdmin = require('./models/SuperAdmin');

// ── Config ──────────────────────────────────
const PASSWORD = 'Password@123';
const TOTAL_MEMBERS = 50;
const TOTAL_TRAINERS = 5;
const MEMBERS_PER_TRAINER = TOTAL_MEMBERS / TOTAL_TRAINERS; // 10

// ── Helpers ─────────────────────────────────
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = arr => arr[rand(0, arr.length - 1)];
const round1 = n => Math.round(n * 10) / 10;

const INDIAN_FIRST_NAMES = [
  'Aarav','Vivaan','Aditya','Vihaan','Arjun','Sai','Reyansh','Ayaan','Krishna','Ishaan',
  'Ananya','Diya','Saanvi','Aanya','Aadhya','Isha','Navya','Rhea','Kavya','Meera',
  'Rohan','Karan','Nikhil','Amit','Rahul','Suresh','Vikash','Deepak','Manish','Ravi',
  'Priya','Neha','Pooja','Sneha','Divya','Shruti','Anjali','Rashmi','Nisha','Swati',
  'Gaurav','Harsh','Kunal','Mohit','Sahil','Tushar','Varun','Yash','Akash','Tarun'
];

const INDIAN_LAST_NAMES = [
  'Patel','Sharma','Singh','Kumar','Gupta','Reddy','Nair','Joshi','Verma','Malhotra',
  'Kapoor','Bhat','Iyer','Rao','Mehta','Chauhan','Thakur','Mishra','Pandey','Desai'
];

const TRAINER_PROFILES = [
  { name: 'Vikram Singh',   email: 'trainer1@ironfitness.com', spec: ['Weight Training', 'Powerlifting'],   exp: 8,  bio: 'Former national-level powerlifter with 8 years coaching experience.' },
  { name: 'Priya Sharma',   email: 'trainer2@ironfitness.com', spec: ['Yoga', 'Flexibility'],              exp: 6,  bio: 'Certified yoga instructor specializing in Hatha and Ashtanga yoga.' },
  { name: 'Arjun Reddy',    email: 'trainer3@ironfitness.com', spec: ['CrossFit', 'HIIT'],                 exp: 5,  bio: 'CrossFit L2 trainer passionate about high-intensity functional fitness.' },
  { name: 'Sneha Kapoor',   email: 'trainer4@ironfitness.com', spec: ['Cardio', 'Weight Loss'],            exp: 4,  bio: 'Specializes in fat loss programs with a mix of cardio and nutrition.' },
  { name: 'Deepak Verma',   email: 'trainer5@ironfitness.com', spec: ['Bodybuilding', 'Strength Training'], exp: 10, bio: 'Competitive bodybuilder and certified strength & conditioning specialist.' },
];

const WORKOUT_TEMPLATES = [
  // Template 0 — Weight Training / Powerlifting (Trainer: Vikram Singh)
  [
    { dayName: 'Monday', workout: 'Chest & Triceps\n• Flat Barbell Bench Press: 4×8\n• Incline Dumbbell Press: 3×10\n• Cable Flyes: 3×12\n• Tricep Dips (weighted): 3×10\n• Overhead Tricep Extension: 3×12\n• Tricep Rope Pushdown: 3×15' },
    { dayName: 'Tuesday', workout: 'Back & Biceps\n• Conventional Deadlifts: 4×6\n• Barbell Bent-Over Rows: 4×8\n• Lat Pulldown (wide grip): 3×10\n• Seated Cable Rows: 3×10\n• Face Pulls: 3×15\n• Barbell Curls: 3×10\n• Hammer Curls: 3×12' },
    { dayName: 'Wednesday', workout: 'Legs & Core\n• Barbell Back Squats: 4×8\n• Leg Press: 3×12\n• Romanian Deadlifts: 3×10\n• Walking Lunges: 3×12 each leg\n• Leg Curls: 3×12\n• Hanging Leg Raises: 3×15\n• Plank Hold: 3×60s' },
    { dayName: 'Thursday', workout: 'Shoulders & Arms\n• Overhead Barbell Press: 4×8\n• Dumbbell Lateral Raises: 4×12\n• Rear Delt Flyes: 3×15\n• Barbell Curls: 3×10\n• Skull Crushers: 3×10\n• Cable Hammer Curls: 3×12' },
    { dayName: 'Friday', workout: 'Full Body Power\n• Power Cleans: 4×5\n• Weighted Pull-ups: 4×6\n• Dumbbell Lunges: 3×10 each\n• Floor Press: 3×10\n• Farmer Walks: 3×40m\n• Ab Wheel Rollouts: 3×12' },
    { dayName: 'Saturday', workout: 'Cardio & Active Recovery\n• Incline Treadmill Walk: 25 min\n• Foam Rolling: 15 min\n• Dynamic Stretching: 10 min\n• Light Mobility Work: 10 min' },
    { dayName: 'Sunday', workout: 'Rest Day\n• Complete rest\n• Stay hydrated (3-4L water)\n• Focus on sleep (7-8 hours)\n• Prepare meals for the week' },
  ],
  // Template 1 — Yoga / Flexibility (Trainer: Priya Sharma)
  [
    { dayName: 'Monday', workout: 'Sun Salutations Flow\n• Surya Namaskar A: 5 rounds\n• Surya Namaskar B: 3 rounds\n• Warrior I, II, III sequences\n• Triangle Pose: 1 min each side\n• Cool-down Savasana: 10 min' },
    { dayName: 'Tuesday', workout: 'Hip Opening & Core\n• Pigeon Pose: 3 min each side\n• Frog Pose: 5 min\n• Boat Pose: 3×30s\n• Plank Variations: 3×45s\n• Butterfly Stretch: 3 min\n• Low Lunge Twist: 2 min each' },
    { dayName: 'Wednesday', workout: 'Backbends & Shoulders\n• Cobra Pose: 5 reps\n• Camel Pose: 3×30s\n• Bridge Pose: 3×45s\n• Shoulder Stand: 3 min\n• Fish Pose: 2 min\n• Puppy Pose: 3 min' },
    { dayName: 'Thursday', workout: 'Balance & Inversions\n• Tree Pose: 2 min each side\n• Eagle Pose: 1 min each side\n• Headstand Practice: 5 min\n• Crow Pose Attempts: 5 min\n• Standing Half Moon: 1 min each\n• Meditation: 15 min' },
    { dayName: 'Friday', workout: 'Power Yoga & Cardio\n• Chair Pose Flows: 3 rounds\n• Warrior Sequence Vinyasa: 4 rounds\n• Chaturanga Push-ups: 3×10\n• Jump-back Transitions: 10 reps\n• Standing Balance Series\n• Deep Stretch Cooldown: 10 min' },
    { dayName: 'Saturday', workout: 'Restorative Yoga\n• Supported Child Pose: 5 min\n• Legs Up the Wall: 10 min\n• Supported Fish Pose: 5 min\n• Reclined Twist: 3 min each side\n• Yoga Nidra: 20 min' },
    { dayName: 'Sunday', workout: 'Pranayama & Meditation (Rest)\n• Kapalbhati: 3 rounds\n• Anulom Vilom: 10 min\n• Bhramari: 5 min\n• Guided Meditation: 20 min\n• Gentle walking: 15 min' },
  ],
  // Template 2 — CrossFit / HIIT (Trainer: Arjun Reddy)
  [
    { dayName: 'Monday', workout: 'WOD: Fran\n• 21-15-9 reps of:\n  — Thrusters (40kg)\n  — Pull-ups\n• Time Cap: 10 min\n• Cash-out: 50 Sit-ups\n• Cool-down stretch: 5 min' },
    { dayName: 'Tuesday', workout: 'Strength Day\n• Back Squat: 5×5 (heavy)\n• Strict Press: 5×5\n• Pendlay Rows: 4×8\n• Weighted Dips: 3×8\n• Accessory Work: 15 min' },
    { dayName: 'Wednesday', workout: 'WOD: Cindy\n• 20 min AMRAP:\n  — 5 Pull-ups\n  — 10 Push-ups\n  — 15 Air Squats\n• Record total rounds\n• Mobility cool-down: 10 min' },
    { dayName: 'Thursday', workout: 'Olympic Lifting\n• Snatch: 5×3\n• Clean & Jerk: 5×2\n• Front Squat: 4×5\n• Handstand Walk Practice: 10 min\n• Core Work: 10 min' },
    { dayName: 'Friday', workout: 'WOD: Fight Gone Bad\n• 3 rounds, 1 min each station:\n  — Wall Balls (9kg)\n  — Sumo Deadlift High Pull\n  — Box Jumps (20")\n  — Push Press (30kg)\n  — Row (calories)\n• 1 min rest between rounds' },
    { dayName: 'Saturday', workout: 'Cardio & Conditioning\n• 400m Run x 4 (rest 90s between)\n• 30 Burpees for time\n• 2km Row at moderate pace\n• Foam rolling: 10 min' },
    { dayName: 'Sunday', workout: 'Rest & Mobility\n• Lacrosse Ball Work: 15 min\n• Banded Stretching: 15 min\n• Light Walk or Swim: 20 min\n• Focus on nutrition and sleep' },
  ],
  // Template 3 — Cardio / Weight Loss (Trainer: Sneha Kapoor)
  [
    { dayName: 'Monday', workout: 'HIIT Cardio Circuit\n• Jump Rope: 3×3 min\n• Burpees: 4×15\n• Mountain Climbers: 4×30s\n• High Knees: 4×30s\n• Box Jumps: 3×12\n• Battle Ropes: 3×30s\n• Cool-down walk: 5 min' },
    { dayName: 'Tuesday', workout: 'Full Body Fat Burn\n• Goblet Squats: 3×15\n• Dumbbell Deadlifts: 3×12\n• Push-ups: 3×15\n• Bent-Over Rows (light): 3×12\n• Plank: 3×45s\n• Jumping Jacks: 3×40\n• Treadmill Walk: 15 min' },
    { dayName: 'Wednesday', workout: 'Steady-State Cardio\n• Treadmill Incline Walk: 30 min (6% incline, 6 km/h)\n• Cycling: 20 min (moderate)\n• Stretching & Cool-down: 10 min' },
    { dayName: 'Thursday', workout: 'Circuit Training\n• Kettlebell Swings: 4×20\n• TRX Rows: 3×12\n• Step-ups: 3×12 each\n• Medicine Ball Slams: 3×15\n• Bicycle Crunches: 3×20\n• Sprint Intervals on Bike: 10×30s on/30s off' },
    { dayName: 'Friday', workout: 'Lower Body & Cardio\n• Walking Lunges: 3×15 each\n• Leg Press (moderate): 3×15\n• Calf Raises: 3×20\n• Stair Climber: 15 min\n• Treadmill Jog: 15 min\n• Stretching: 10 min' },
    { dayName: 'Saturday', workout: 'Active Recovery & Light Cardio\n• Brisk Walking Outdoors: 30 min\n• Yoga Sun Salutations: 10 min\n• Foam Rolling: 15 min\n• Light Stretching: 10 min' },
    { dayName: 'Sunday', workout: 'Rest Day\n• Complete rest\n• Light walking if desired\n• Stay hydrated\n• Meal prep for the week' },
  ],
  // Template 4 — Bodybuilding / Strength Training (Trainer: Deepak Verma)
  [
    { dayName: 'Monday', workout: 'Chest Day\n• Flat Barbell Bench Press: 4×10\n• Incline Dumbbell Press: 4×10\n• Decline Bench Press: 3×10\n• Dumbbell Flyes: 3×12\n• Cable Crossovers: 3×15\n• Push-ups to Failure: 2 sets' },
    { dayName: 'Tuesday', workout: 'Back Day\n• Barbell Rows: 4×10\n• Wide-Grip Lat Pulldowns: 4×10\n• Seated Cable Row (close grip): 3×12\n• T-Bar Row: 3×10\n• Straight-Arm Pulldown: 3×12\n• Hyperextensions: 3×15' },
    { dayName: 'Wednesday', workout: 'Legs Day\n• Barbell Squats: 4×10\n• Leg Press: 4×12\n• Hack Squats: 3×10\n• Leg Extensions: 3×15\n• Lying Leg Curls: 3×12\n• Standing Calf Raises: 4×15\n• Seated Calf Raises: 3×20' },
    { dayName: 'Thursday', workout: 'Shoulders & Traps\n• Seated Dumbbell Press: 4×10\n• Lateral Raises: 4×12\n• Front Raises: 3×12\n• Rear Delt Machine: 3×15\n• Barbell Shrugs: 4×12\n• Face Pulls: 3×15' },
    { dayName: 'Friday', workout: 'Arms Day\n• Barbell Curls: 4×10\n• Preacher Curls: 3×10\n• Incline Dumbbell Curls: 3×12\n• Close-Grip Bench Press: 4×10\n• Overhead Tricep Extension: 3×12\n• Tricep Rope Pushdown: 3×15\n• Wrist Curls: 3×15' },
    { dayName: 'Saturday', workout: 'Cardio & Abs\n• Treadmill Walk (incline): 20 min\n• Cycling: 15 min\n• Hanging Leg Raises: 4×15\n• Cable Crunches: 3×20\n• Russian Twists: 3×20\n• Plank Hold: 3×60s' },
    { dayName: 'Sunday', workout: 'Rest Day\n• Complete rest — muscles grow during recovery\n• Aim for 8 hours sleep\n• High protein meals\n• Light stretching if sore' },
  ],
];

const VEG_MEALS = {
  breakfast: ['Idli with sambar and chutney', 'Poha with peanuts and lemon', 'Oats upma with vegetables', 'Besan chilla with mint chutney', 'Ragi dosa with coconut chutney', 'Moong dal cheela with curd', 'Whole wheat toast with peanut butter and banana'],
  midMorning: ['Handful of almonds and a fruit', 'Buttermilk with roasted chana', 'Sprouts chaat', 'Banana smoothie with oats', 'Mixed fruit bowl with seeds', 'Green tea with dry fruits', 'Makhana (fox nuts) roasted'],
  lunch: ['Brown rice, dal, sabzi, salad, curd', 'Roti, paneer bhurji, raita, salad', 'Khichdi with vegetables and ghee', 'Jeera rice, rajma, cucumber raita', 'Roti, chole, onion salad, buttermilk', 'Vegetable pulao, dal fry, papad', 'Roti, palak paneer, salad, dal'],
  evening: ['Green tea with roasted makhana', 'Peanut chaat with onion and lime', 'Sweet potato chaat', 'Fruit smoothie with flaxseeds', 'Sprouted moong sundal', 'Coconut water with dry fruits', 'Roasted chana and jaggery'],
  dinner: ['Multigrain roti, lauki sabzi, dal', 'Vegetable soup with whole wheat bread', 'Moong dal khichdi with ghee', 'Roti, methi sabzi, curd', 'Oats with milk and nuts', 'Roti, bhindi sabzi, dal', 'Light vegetable stew with appam'],
};

const NON_VEG_MEALS = {
  breakfast: ['Egg white omelette with whole wheat toast', 'Boiled eggs (3) with multigrain bread', 'Egg bhurji with paratha', 'Chicken sandwich with greens', 'Protein pancakes with honey', 'Masala egg dosa', 'Omelette wrap with veggies'],
  midMorning: ['Boiled eggs (2) with almonds', 'Protein shake with banana', 'Chicken tikka pieces (4-5)', 'Greek yogurt with nuts', 'Tuna sandwich on wheat bread', 'Mixed nuts and a fruit', 'Egg whites with sprouts'],
  lunch: ['Chicken curry, brown rice, salad', 'Fish curry, roti, sabzi, curd', 'Egg biryani with raita', 'Grilled chicken breast, rice, dal', 'Tandoori chicken, roti, salad', 'Fish tikka, jeera rice, dal', 'Chicken keema, roti, salad'],
  evening: ['Boiled egg whites with black pepper', 'Chicken soup', 'Grilled fish fingers', 'Protein shake with oats', 'Egg salad with olive oil', 'Chicken tikka (3 pieces)', 'Tuna with crackers'],
  dinner: ['Grilled fish, roti, sabzi', 'Chicken soup with bread', 'Egg curry with multigrain roti', 'Steamed chicken with veggies', 'Fish stew with appam', 'Chicken stir fry with rice', 'Tandoori fish, salad, curd'],
};

const ANNOUNCEMENTS = [
  { title: 'Gym Timings Updated', content: 'Starting next week, the gym will open at 5:30 AM instead of 6:00 AM. Evening hours remain unchanged (closes at 10 PM).', priority: 'medium' },
  { title: 'New Equipment Arrived!', content: 'We have added new cable machines, adjustable benches, and a full set of competition-grade bumper plates. Come try them out!', priority: 'low' },
  { title: 'Annual Maintenance Closure', content: 'The gym will be closed on April 15th for annual deep cleaning and equipment maintenance. We apologize for the inconvenience.', priority: 'high' },
  { title: 'Yoga Workshop This Saturday', content: 'Free yoga workshop this Saturday at 7 AM conducted by trainer Priya Sharma. All members are welcome. Bring your own mat.', priority: 'low' },
  { title: 'Monthly Fitness Challenge', content: 'March challenge: Complete 5000 push-ups by month end! Track daily on the notice board. Top 3 winners get a free month extension.', priority: 'medium' },
];

// ── Main Seed Function ─────────────────────
async function seed() {
  try {
    console.log('🔗 Connecting to database...');
    await mongoose.connect(process.env.MONGO_URI, { autoIndex: true });
    console.log('✅ Connected.\n');

    // ── Step 1: Wipe everything ──────────────
    console.log('🗑️  Clearing all collections...');
    await Promise.all([
      Organization.deleteMany({}),
      User.deleteMany({}),
      Member.deleteMany({}),
      Trainer.deleteMany({}),
      Attendance.deleteMany({}),
      TrainerAttendance.deleteMany({}),
      ProgressLog.deleteMany({}),
      WorkoutPlan.deleteMany({}),
      DietPlan.deleteMany({}),
      Announcement.deleteMany({}),
      SuperAdmin.deleteMany({}),
      mongoose.connection.collection('messages').deleteMany({}).catch(() => {}),
    ]);
    console.log('✅ All collections cleared.\n');

    // ── Step 1b: Create Super Admin ──────────
    console.log('🛡️  Creating platform super admin...');
    const superAdminPw = await bcrypt.hash(PASSWORD, 12);
    const superAdmin = await SuperAdmin.create({
      name: 'Platform Admin',
      email: 'superadmin@gymmanager.com',
      password: superAdminPw,
    });
    console.log(`✅ Super Admin: ${superAdmin.email}\n`);

    // ── Step 2: Create Organization ──────────
    console.log('🏢 Creating organization...');
    const org = await Organization.create({
      gymName: 'Iron Fitness Gym',
      slug: 'iron-fitness-gym',
      ownerName: 'Rajesh Kumar',
      email: 'admin@ironfitness.com',
      phone: '+91 98765 43210',
      address: {
        street: '45 MG Road, Koramangala',
        city: 'Bangalore',
        state: 'Karnataka',
        zipCode: '560034',
        country: 'India'
      },
      totalMembers: TOTAL_MEMBERS,
      totalTrainers: TOTAL_TRAINERS,
      isDemo: true,
    });
    console.log(`✅ Organization created: ${org.gymName} (${org._id})\n`);

    // ── Step 3: Create Admin ─────────────────
    console.log('👑 Creating admin user...');
    const hashedPw = await bcrypt.hash(PASSWORD, 12);
    const adminUser = await User.create({
      name: 'Rajesh Kumar',
      email: 'admin@ironfitness.com',
      password: hashedPw,
      role: 'admin',
      orgId: org._id,
      isDemo: true,
    });
    console.log(`✅ Admin: ${adminUser.email}\n`);

    // ── Step 4: Create Trainers ──────────────
    console.log('🏋️ Creating trainers...');
    const trainerUsers = [];
    const trainerProfiles = [];
    for (let i = 0; i < TOTAL_TRAINERS; i++) {
      const t = TRAINER_PROFILES[i];
      const user = await User.create({
        name: t.name,
        email: t.email,
        password: hashedPw,
        role: 'trainer',
        orgId: org._id,
        isDemo: true,
      });
      const profile = await Trainer.create({
        userId: user._id,
        orgId: org._id,
        specialization: t.spec,
        certifications: ['CPT', 'First Aid'],
        experience: t.exp,
        bio: t.bio,
        employmentType: 'full-time',
        maxMembers: 15,
        currentMembers: MEMBERS_PER_TRAINER,
        trainerCode: 1001 + i,
        isSeeded: true,
      });
      trainerUsers.push(user);
      trainerProfiles.push(profile);
      console.log(`   ✅ Trainer ${i + 1}: ${t.name} (${t.email})`);
    }
    console.log('');

    // ── Step 5: Create Members ───────────────
    console.log('👥 Creating 50 members...');
    const memberUsers = [];
    const memberProfiles = [];
    const usedNames = new Set();

    for (let i = 0; i < TOTAL_MEMBERS; i++) {
      // Generate unique name
      let firstName, lastName, fullName;
      do {
        firstName = INDIAN_FIRST_NAMES[i % INDIAN_FIRST_NAMES.length];
        lastName = INDIAN_LAST_NAMES[rand(0, INDIAN_LAST_NAMES.length - 1)];
        fullName = `${firstName} ${lastName}`;
      } while (usedNames.has(fullName));
      usedNames.add(fullName);

      const email = `member${i + 1}@ironfitness.com`;
      const trainerIdx = Math.floor(i / MEMBERS_PER_TRAINER);
      const membershipTypes = ['monthly', 'quarterly', 'yearly'];
      const subStart = new Date();
      subStart.setDate(subStart.getDate() - rand(10, 60));
      const subEnd = new Date(subStart);
      const mType = membershipTypes[i % 3];
      if (mType === 'monthly') subEnd.setMonth(subEnd.getMonth() + 1);
      else if (mType === 'quarterly') subEnd.setMonth(subEnd.getMonth() + 3);
      else subEnd.setFullYear(subEnd.getFullYear() + 1);

      const user = await User.create({
        name: fullName,
        email,
        password: hashedPw,
        role: 'member',
        orgId: org._id,
        isDemo: true,
      });

      const initialWeight = round1(rand(550, 950) / 10); // 55-95 kg
      const member = await Member.create({
        userId: user._id,
        orgId: org._id,
        membershipStatus: 'active',
        membershipType: mType,
        subscriptionStart: subStart,
        subscriptionEnd: subEnd,
        assignedTrainerId: trainerUsers[trainerIdx]._id,
        height: rand(155, 190),
        initialWeight,
        bloodGroup: pick(['A+', 'B+', 'O+', 'AB+', 'A-', 'B-', 'O-']),
        medicalConditions: i % 7 === 0 ? ['Mild asthma'] : [],
        emergencyContact: { name: `Parent of ${firstName}`, phone: `+91 ${rand(70000, 99999)} ${rand(10000, 99999)}` },
        memberCode: 1001 + i,
        isSeeded: true,
      });

      memberUsers.push(user);
      memberProfiles.push(member);
      if ((i + 1) % 10 === 0) console.log(`   ✅ ${i + 1} members created...`);
    }
    console.log('');

    // ── Step 6: 30 Days Attendance ───────────
    console.log('📅 Generating 30 days of attendance...');
    const attendanceDocs = [];
    const today = new Date();

    for (let m = 0; m < TOTAL_MEMBERS; m++) {
      // 70% of members are consistent gym-goers, 20% moderate, 10% rare
      let attendProb;
      if (m < 35) attendProb = 0.75 + Math.random() * 0.15;   // 75-90% → ~22-27 days (consistent)
      else if (m < 45) attendProb = 0.45 + Math.random() * 0.1; // 45-55% → ~13-16 days (moderate)
      else attendProb = 0.15 + Math.random() * 0.1;             // 15-25% → ~4-7 days (rare)

      for (let d = 0; d < 30; d++) {
        if (Math.random() > attendProb) continue; // Skip this day

        const date = new Date(today);
        date.setDate(date.getDate() - (29 - d));
        const dateStr = date.toISOString().split('T')[0];

        const checkInHour = rand(5, 9);
        const checkInMin = rand(0, 59);
        const durationMin = rand(45, 120);
        const checkOutDate = new Date(date);
        checkOutDate.setHours(checkInHour, checkInMin + durationMin);

        attendanceDocs.push({
          memberId: memberProfiles[m]._id,
          orgId: org._id,
          date: dateStr,
          checkInTime: `${String(checkInHour).padStart(2, '0')}:${String(checkInMin).padStart(2, '0')}:00`,
          checkOutTime: `${String(checkOutDate.getHours()).padStart(2, '0')}:${String(checkOutDate.getMinutes()).padStart(2, '0')}:00`,
          markedBy: adminUser._id,
          status: 'present',
        });
      }
    }
    await Attendance.insertMany(attendanceDocs);
    console.log(`✅ ${attendanceDocs.length} member attendance records created.\n`);

    // ── Step 6b: 30 Days Trainer Attendance ──
    console.log('📅 Generating 30 days of trainer attendance...');
    const trainerAttendanceDocs = [];

    for (let t = 0; t < TOTAL_TRAINERS; t++) {
      // Trainers are very consistent — 85-95% attendance
      const attendProb = 0.85 + Math.random() * 0.10;

      for (let d = 0; d < 30; d++) {
        // Skip Sundays for trainers
        const date = new Date(today);
        date.setDate(date.getDate() - (29 - d));
        if (date.getDay() === 0) continue; // Sunday off

        if (Math.random() > attendProb) continue;

        const dateStr = date.toISOString().split('T')[0];

        // Trainers arrive early (6-8 AM) and stay long (6-10 hours)
        const checkInHour = rand(6, 8);
        const checkInMin = rand(0, 30);
        const durationMin = rand(360, 600); // 6-10 hours
        const checkOutDate = new Date(date);
        checkOutDate.setHours(checkInHour, checkInMin + durationMin);

        trainerAttendanceDocs.push({
          trainerId: trainerProfiles[t]._id,
          orgId: org._id,
          date: dateStr,
          checkInTime: `${String(checkInHour).padStart(2, '0')}:${String(checkInMin).padStart(2, '0')}:00`,
          checkOutTime: `${String(checkOutDate.getHours()).padStart(2, '0')}:${String(checkOutDate.getMinutes()).padStart(2, '0')}:00`,
          markedBy: adminUser._id,
        });
      }
    }
    await TrainerAttendance.insertMany(trainerAttendanceDocs);
    console.log(`✅ ${trainerAttendanceDocs.length} trainer attendance records created.\n`);

    // ── Step 7: 30 Days Progress Logs ────────
    console.log('📊 Generating 30 days of progress logs...');
    const progressDocs = [];

    for (let m = 0; m < TOTAL_MEMBERS; m++) {
      let weight = memberProfiles[m].initialWeight;
      // Trend: some losing, some gaining, some stable
      let trend;
      if (m < 20) trend = -0.15;      // Losing weight
      else if (m < 35) trend = 0.1;   // Gaining weight
      else trend = 0;                  // Stable

      const logFrequency = m < 15 ? 3 : (m < 35 ? 5 : 8); // every N days

      for (let d = 0; d < 30; d++) {
        if (d % logFrequency !== 0) continue;

        const date = new Date(today);
        date.setDate(date.getDate() - (29 - d));

        weight = round1(weight + trend + (Math.random() - 0.5) * 0.6);
        if (weight < 40) weight = 40;
        if (weight > 130) weight = 130;

        const hasMeasurements = d % (logFrequency * 2) === 0;

        progressDocs.push({
          memberId: memberProfiles[m]._id,
          orgId: org._id,
          trainerId: null,
          date,
          weight,
          measurements: hasMeasurements ? {
            chest: round1(rand(80, 110) + Math.random()),
            waist: round1(rand(65, 95) + Math.random()),
            hips: round1(rand(85, 105) + Math.random()),
            biceps: round1(rand(28, 42) + Math.random()),
            thighs: round1(rand(48, 65) + Math.random()),
            calves: round1(rand(32, 42) + Math.random()),
          } : {},
          memberNotes: d === 0 ? 'Starting my fitness journey!' : (d % 9 === 0 ? 'Feeling stronger this week!' : ''),
          trainerNotes: d % 12 === 0 ? 'Good progress, keep it up! Increase protein intake.' : '',
          isSeeded: true,
        });
      }
    }
    await ProgressLog.insertMany(progressDocs);
    console.log(`✅ ${progressDocs.length} progress logs created.\n`);

    // ── Step 8: Workout Plans ────────────────
    console.log('💪 Creating workout plans for all members...');
    const workoutDocs = [];

    for (let m = 0; m < TOTAL_MEMBERS; m++) {
      const trainerIdx = Math.floor(m / MEMBERS_PER_TRAINER);
      const template = WORKOUT_TEMPLATES[trainerIdx % WORKOUT_TEMPLATES.length];

      workoutDocs.push({
        memberId: memberProfiles[m]._id,
        trainerId: trainerUsers[trainerIdx]._id,
        orgId: org._id,
        planName: `${TRAINER_PROFILES[trainerIdx].spec[0]} Plan`,
        days: template.map((day, idx) => ({
          dayNumber: idx + 1,
          dayName: day.dayName,
          workout: day.workout,
        })),
        generalNotes: `Customized plan by ${TRAINER_PROFILES[trainerIdx].name}. Focus on proper form and progressive overload.`,
        isActive: true,
        isSeeded: true,
      });
    }
    await WorkoutPlan.insertMany(workoutDocs);
    console.log(`✅ ${workoutDocs.length} workout plans created.\n`);

    // ── Step 9: Diet Plans (Veg + Non-Veg per member) ──
    console.log('🥗 Creating diet plans for all members...');
    const dietDocs = [];
    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    for (let m = 0; m < TOTAL_MEMBERS; m++) {
      const trainerIdx = Math.floor(m / MEMBERS_PER_TRAINER);

      // Create VEG plan
      const vegDays = dayNames.map((name, idx) => ({
        dayNumber: idx + 1,
        dayName: name,
        meals: {
          breakfast: VEG_MEALS.breakfast[idx % VEG_MEALS.breakfast.length],
          midMorning: VEG_MEALS.midMorning[idx % VEG_MEALS.midMorning.length],
          lunch: VEG_MEALS.lunch[idx % VEG_MEALS.lunch.length],
          evening: VEG_MEALS.evening[idx % VEG_MEALS.evening.length],
          dinner: VEG_MEALS.dinner[idx % VEG_MEALS.dinner.length],
        }
      }));

      dietDocs.push({
        memberId: memberProfiles[m]._id,
        trainerId: trainerUsers[trainerIdx]._id,
        orgId: org._id,
        planName: 'Vegetarian Indian Plan',
        dietType: 'veg',
        days: vegDays,
        generalNotes: 'Pure vegetarian diet. Drink 3-4 liters water daily. Avoid processed sugar.',
        isActive: true,
        isSeeded: true,
      });

      // Create NON-VEG plan
      const nonvegDays = dayNames.map((name, idx) => ({
        dayNumber: idx + 1,
        dayName: name,
        meals: {
          breakfast: NON_VEG_MEALS.breakfast[idx % NON_VEG_MEALS.breakfast.length],
          midMorning: NON_VEG_MEALS.midMorning[idx % NON_VEG_MEALS.midMorning.length],
          lunch: NON_VEG_MEALS.lunch[idx % NON_VEG_MEALS.lunch.length],
          evening: NON_VEG_MEALS.evening[idx % NON_VEG_MEALS.evening.length],
          dinner: NON_VEG_MEALS.dinner[idx % NON_VEG_MEALS.dinner.length],
        }
      }));

      dietDocs.push({
        memberId: memberProfiles[m]._id,
        trainerId: trainerUsers[trainerIdx]._id,
        orgId: org._id,
        planName: 'High-Protein Non-Veg Plan',
        dietType: 'nonveg',
        days: nonvegDays,
        generalNotes: 'High protein diet with lean meats. Drink 3-4 liters water daily. Limit oil usage.',
        isActive: true,
        isSeeded: true,
      });
    }
    await DietPlan.insertMany(dietDocs);
    console.log(`✅ ${dietDocs.length} diet plans created (${TOTAL_MEMBERS} veg + ${TOTAL_MEMBERS} nonveg).\n`);

    // ── Step 10: Announcements ───────────────
    console.log('📢 Creating announcements...');
    for (const a of ANNOUNCEMENTS) {
      await Announcement.create({
        ...a,
        orgId: org._id,
        createdBy: adminUser._id,
        isSeeded: true,
      });
    }
    console.log(`✅ ${ANNOUNCEMENTS.length} announcements created.\n`);

    // ── Step 11: Print Credentials ───────────
    console.log('='.repeat(70));
    console.log('  📋 ALL USER CREDENTIALS');
    console.log('  Password for ALL accounts: ' + PASSWORD);
    console.log('  Gym Slug (login ID): ' + org.slug);
    console.log('  Organization ID: ' + org._id);
    console.log('='.repeat(70));
    console.log('');

    console.log('  🛡️  SUPER ADMIN (Platform)');
    console.log(`     Email: ${superAdmin.email}`);
    console.log(`     Login at: /platform/login`);
    console.log('');

    console.log('  👑 ADMIN');
    console.log(`     Email: admin@ironfitness.com`);
    console.log('');

    console.log('  🏋️ TRAINERS');
    for (let i = 0; i < TOTAL_TRAINERS; i++) {
      console.log(`     ${i + 1}. ${TRAINER_PROFILES[i].name} — ${TRAINER_PROFILES[i].email}`);
    }
    console.log('');

    console.log('  👥 MEMBERS (showing first 10, pattern: member{N}@ironfitness.com)');
    for (let i = 0; i < 10; i++) {
      const trainerIdx = Math.floor(i / MEMBERS_PER_TRAINER);
      console.log(`     ${i + 1}. ${memberUsers[i].name} — ${memberUsers[i].email} (Trainer: ${TRAINER_PROFILES[trainerIdx].name})`);
    }
    console.log(`     ... and ${TOTAL_MEMBERS - 10} more (member11@ironfitness.com to member50@ironfitness.com)`);
    console.log('');
    console.log('='.repeat(70));
    console.log('');

    console.log('🎉 Seed completed successfully!');
    console.log(`   📊 Summary:`);
    console.log(`   • 1 Super Admin (platform)`);
    console.log(`   • 1 Organization (isDemo: true)`);
    console.log(`   • 1 Admin (isDemo: true)`);
    console.log(`   • ${TOTAL_TRAINERS} Trainers (isDemo: true)`);
    console.log(`   • ${TOTAL_MEMBERS} Members (isDemo: true)`);
    console.log(`   • ${attendanceDocs.length} Member attendance records`);
    console.log(`   • ${trainerAttendanceDocs.length} Trainer attendance records`);
    console.log(`   • ${progressDocs.length} Progress logs`);
    console.log(`   • ${workoutDocs.length} Workout plans`);
    console.log(`   • ${dietDocs.length} Diet plans`);
    console.log(`   • ${ANNOUNCEMENTS.length} Announcements`);

  } catch (error) {
    console.error('❌ Seed failed:', error.message);
    console.error(error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Database disconnected.');
    process.exit(0);
  }
}

seed();
