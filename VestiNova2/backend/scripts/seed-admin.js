import mongoose from 'mongoose';
import User from '../models/User.js';
import dotenv from 'dotenv';

dotenv.config();

const seedAdmin = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/VestiNova');

    console.log('Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ role: 'admin' });

    if (existingAdmin) {
      console.log('⚠️  Admin already exists. Deleting and recreating...');
      await User.deleteOne({ role: 'admin' });
    }

    // Create default admin user
    const adminEmail = 'admin@vestinova.com';
    const adminPassword = 'Admin@123456';
    // Don't hash here - let the pre-save hook handle it

    const admin = new User({
      name: 'Admin',
      email: adminEmail,
      password: adminPassword, // Plain text - will be hashed by pre-save hook
      phone: '+923001234567',
      location: 'Karachi, Pakistan',
      role: 'admin',
      canBuy: true,
      canSell: true,
      isEmailVerified: true,
    });

    await admin.save();

    console.log('\n✓ Default admin user created successfully');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Admin Login Credentials:');
    console.log(`  Email:    ${adminEmail}`);
    console.log(`  Password: ${adminPassword}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    await mongoose.connection.close();
    console.log('✓ Database connection closed\n');
  } catch (error) {
    console.error('❌ Error seeding admin:', error.message);
    process.exit(1);
  }
};

seedAdmin();
