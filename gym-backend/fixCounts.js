require('dotenv').config()
const mongoose = require('mongoose')
const Trainer = require('./src/models/Trainer')
const Member = require('./src/models/Member')

async function fix() {
  await mongoose.connect(process.env.MONGO_URI)
  console.log('Connected to DB')

  const trainers = await Trainer.find({ isActive: true })
  for (const trainer of trainers) {
    const count = await Member.countDocuments({
      assignedTrainerId: trainer.userId,
      isActive: true
    })
    trainer.currentMembers = count
    await trainer.save()
    console.log(`✅ ${trainer.userId} → ${count} members`)
  }

  console.log('All counts fixed')
  await mongoose.disconnect()
}

fix()