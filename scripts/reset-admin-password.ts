import { config } from 'dotenv';
import { resolve } from 'path';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User';

config({ path: resolve(process.cwd(), '.env.local') });

const email = process.env.ADMIN_EMAIL || 'admin@patinova.vet';
const password = process.env.ADMIN_PASSWORD || 'password123';
const name = process.env.ADMIN_NAME || 'Yonetici Kullanici';

async function resetAdminPassword() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI is required');
  }

  await mongoose.connect(uri, { bufferCommands: false });

  const hashedPassword = await bcrypt.hash(password, 12);

  await User.findOneAndUpdate(
    { email: email.toLowerCase().trim() },
    {
      email: email.toLowerCase().trim(),
      name,
      password: hashedPassword,
      role: 'admin',
    },
    {
      upsert: true,
      runValidators: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
    }
  );

  const savedUser = await User.findOne({ email: email.toLowerCase().trim() }).lean();

  console.log('Admin user is ready:');
  console.log(`Email: ${savedUser?.email}`);
  console.log(`Password: ${password}`);
}

resetAdminPassword()
  .catch((error) => {
    console.error('Failed to reset admin password:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
