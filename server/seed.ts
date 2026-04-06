import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './src/models/User';

dotenv.config();

async function seed() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set in .env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('[MongoDB] Connected');

  const username = 'jamdadeabhishek039';
  const password = '123123';
  const hashedMpin = await bcrypt.hash(password, 10);

  const existing = await User.findOne({ username });
  if (existing) {
    existing.mpin = hashedMpin;
    existing.isAdmin = true;
    await existing.save();
    console.log(`[Seed] Updated admin user: ${username}`);
  } else {
    await User.create({
      username,
      mpin: hashedMpin,
      full_name: 'Abhishek Jamdade',
      isAdmin: true,
      balance: 100000,
    });
    console.log(`[Seed] Created admin user: ${username}`);
  }

  await mongoose.disconnect();
  console.log('[MongoDB] Disconnected');
}

seed().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
