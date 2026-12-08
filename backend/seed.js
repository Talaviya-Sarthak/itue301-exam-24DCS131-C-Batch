require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const doctorsSeed = [
  {
    name: 'Dr. Ananya Patel',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Mehta',
    specialization: 'Orthopedics',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Rajesh Desai',
    specialization: 'Neurology',
    consultationFee: 1200,
    isAvailable: false,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    await Doctor.deleteMany({});
    const insertedDoctors = await Doctor.insertMany(doctorsSeed);
    console.log(`[SEED] Inserted ${insertedDoctors.length} doctors (1 unavailable)`);

    const doctorEmail = 'doctor@medislot.in';
    const existingDoctorUser = await User.findOne({ email: doctorEmail });
    if (!existingDoctorUser) {
      const hashedDoctorPassword = await bcrypt.hash('Doctor@123', 10);
      await User.create({
        name: 'Dr. Ananya Patel',
        email: doctorEmail,
        password: hashedDoctorPassword,
        phone: '9876543210',
        role: 'doctor',
      });
      console.log('[SEED] Created doctor account: doctor@medislot.in / Doctor@123');
    }

    const patientEmail = 'patient@medislot.in';
    const existingPatientUser = await User.findOne({ email: patientEmail });
    if (!existingPatientUser) {
      const hashedPatientPassword = await bcrypt.hash('Patient@123', 10);
      await User.create({
        name: 'Aarav Shah',
        email: patientEmail,
        password: hashedPatientPassword,
        phone: '9123456789',
        role: 'patient',
      });
      console.log('[SEED] Created patient account: patient@medislot.in / Patient@123');
    }

    await mongoose.connection.close();
    console.log('[SEED] Completed successfully');
    process.exit(0);
  } catch (err) {
    console.error('[SEED] Failed:', err.message);
    process.exit(1);
  }
};

seedDatabase();
