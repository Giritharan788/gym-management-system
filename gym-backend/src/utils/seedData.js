// ============================================
// SEED DATA SCRIPT
// ============================================

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const Organization = require('../models/Organization');
const User = require('../models/User');
const Member = require('../models/Member');
const Trainer = require('../models/Trainer');

/**
 * Seed database with demo data
 * Run: node src/utils/seedData.js
 */
const seedData = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Organization.deleteMany({});
    await User.deleteMany({});
    await Member.deleteMany({});
    await Trainer.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Hash password
    const hashedPassword = await bcrypt.hash('demo123456', 10);

    // Create organization
    const org = await Organization.create({
      gymName: 'Demo Fitness Center',
      ownerName: 'John Doe',
      email: 'owner@demogym.com',
      phone: '+1-555-0100',
      address: {
        street: '123 Fitness Ave',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
        country: 'USA'
      },
      settings: {
        businessHours: {
          monday: { open: '06:00', close: '22:00' },
          tuesday: { open: '06:00', close: '22:00' },
          wednesday: { open: '06:00', close: '22:00' },
          thursday: { open: '06:00', close: '22:00' },
          friday: { open: '06:00', close: '22:00' },
          saturday: { open: '08:00', close: '20:00' },
          sunday: { open: '08:00', close: '18:00' }
        }
      }
    });

    console.log('🏢 Created organization:', org.gymName);

    // Create admin user
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@demogym.com',
      password: hashedPassword,
      role: 'admin',
      orgId: org._id,
      isDemo: true
    });

    console.log('👤 Created admin:', admin.email);

    // Create trainer
    const trainerUser = await User.create({
      name: 'Sarah Trainer',
      email: 'trainer@demogym.com',
      password: hashedPassword,
      role: 'trainer',
      orgId: org._id,
      isDemo: true
    });

    const trainer = await Trainer.create({
      userId: trainerUser._id,
      orgId: org._id,
      specialization: ['Strength Training', 'Weight Loss'],
      certifications: ['ACE', 'NASM'],
      experience: 5,
      bio: 'Certified personal trainer with 5 years of experience',
      employmentType: 'full-time',
      maxMembers: 20
    });

    console.log('👨‍🏫 Created trainer:', trainerUser.name);

    // Create members
    const memberNames = ['John Member', 'Jane Smith', 'Mike Johnson'];
    
    for (let i = 0; i < memberNames.length; i++) {
      const memberUser = await User.create({
        name: memberNames[i],
        email: `member${i + 1}@demogym.com`,
        password: hashedPassword,
        role: 'member',
        orgId: org._id,
        isDemo: true
      });

      const subscriptionEnd = new Date();
      subscriptionEnd.setMonth(subscriptionEnd.getMonth() + 3);

      await Member.create({
        userId: memberUser._id,
        orgId: org._id,
        membershipType: 'quarterly',
        subscriptionEnd,
        assignedTrainerId: trainerUser._id,
        height: 170 + i * 5,
        initialWeight: 70 + i * 5,
        bloodGroup: ['A+', 'B+', 'O+'][i],
        memberCode: 1000 + i
      });

      console.log('👥 Created member:', memberUser.name);
    }

    // Update counts
    await org.updateMemberCount(3);
    await org.updateTrainerCount(1);

    console.log('');
    console.log('✅ Seed data created successfully!');
    console.log('');
    console.log('📋 Login credentials:');
    console.log('   Admin:   admin@demogym.com / demo123456');
    console.log('   Trainer: trainer@demogym.com / demo123456');
    console.log('   Member:  member1@demogym.com / demo123456');
    console.log('');
    console.log('🏢 Organization ID:', org._id.toString());
    console.log('');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
};

// Run if called directly
if (require.main === module) {
  seedData();
}

module.exports = seedData;