require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('./models/Doctor');
const doctorsData = require('./data');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medibook';

async function seedDatabase() {
  try {
    await mongoose.connect(MONGO_URI);
    await Doctor.deleteMany({});
    const inserted = await Doctor.insertMany(doctorsData);
    console.log(`Seeded ${inserted.length} doctors successfully.`);
  } catch (err) {
    console.error('Error seeding database:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seedDatabase();