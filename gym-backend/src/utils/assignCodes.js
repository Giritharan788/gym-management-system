// ============================================
// ONE-TIME MIGRATION SCRIPT
// Assigns memberCode to existing members that have memberCode: null
// Run once with: node src/utils/assignCodes.js
// ============================================

// Load .env so we can get MONGO_URI
require('dotenv').config()

const mongoose = require('mongoose')
const Member = require('../models/Member')

const run = async () => {
  try {
    // 1. Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI)
    console.log('✅ Connected to MongoDB')

    // 2. Find all members with no memberCode, sorted oldest first
    // We sort by createdAt so codes are assigned in the order members joined
    const members = await Member.find({ memberCode: null }).sort({ createdAt: 1 })

    console.log(`📋 Found ${members.length} members without a code`)

    if (members.length === 0) {
      console.log('Nothing to do. All members already have codes.')
      process.exit(0)
    }

    // 3. Find the highest existing memberCode in the database
    // This way we don't accidentally assign a duplicate code
    // if some members already have codes
    const lastMember = await Member.findOne({ memberCode: { $ne: null } })
      .sort({ memberCode: -1 })

    // Start from 1000 if no codes exist yet, otherwise continue from the last one
    let nextCode = lastMember ? lastMember.memberCode + 1 : 1000

    // 4. Loop through each member and assign the next code
    for (const member of members) {
      member.memberCode = nextCode
      await member.save()
      console.log(`✅ Assigned code ${nextCode} to member ${member._id}`)
      nextCode++
    }

    console.log('🎉 All done! Member codes assigned successfully.')
    process.exit(0)

  } catch (error) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

run()