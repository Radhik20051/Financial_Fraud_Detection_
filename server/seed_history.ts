import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './src/models/User';
import Transaction from './src/models/Transaction';

dotenv.config();

const NORMAL_USERS = [
  { username: 'john_smith', full_name: 'John Smith', gender: 'male' },
  { username: 'sarah_jones', full_name: 'Sarah Jones', gender: 'female' },
  { username: 'mike_wilson', full_name: 'Mike Wilson', gender: 'male' },
  { username: 'emma_brown', full_name: 'Emma Brown', gender: 'female' },
  { username: 'david_lee', full_name: 'David Lee', gender: 'male' },
  { username: 'lisa_davis', full_name: 'Lisa Davis', gender: 'female' },
  { username: 'james_miller', full_name: 'James Miller', gender: 'male' },
  { username: 'anna_garcia', full_name: 'Anna Garcia', gender: 'female' },
  { username: 'robert_martinez', full_name: 'Robert Martinez', gender: 'male' },
  { username: 'jennifer_rodriguez', full_name: 'Jennifer Rodriguez', gender: 'female' },
];

const MPIN = '123123';

async function seedTransactionsForUser(user: any, allUsers: any[], startDaysAgo: number = 30) {
  const transactions = [];
  const now = new Date();
  
  for (let i = 0; i < 12; i++) {
    const daysAgo = Math.floor(Math.random() * startDaysAgo) + 1;
    const txDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    
    // Skip transactions that are too close together (less than 1 hour apart)
    const hourOffset = Math.floor(Math.random() * 12) + 8; // Between 8am and 8pm
    txDate.setHours(hourOffset, Math.floor(Math.random() * 60), 0, 0);
    
    // Random recipient (not self)
    const recipient = allUsers[Math.floor(Math.random() * allUsers.length)];
    if (recipient._id.toString() === user._id.toString()) continue;
    
    // Normal transaction amounts
    const amounts = [500, 1000, 1500, 2000, 2500, 3000, 5000, 7500, 10000, 15000, 20000];
    const amount = amounts[Math.floor(Math.random() * amounts.length)];
    
    // Check balance
    if (user.balance < amount) continue;
    
    user.balance -= amount;
    
    const isWeekend = txDate.getDay() === 0 || txDate.getDay() === 6;
    const isNight = txDate.getHours() >= 22 || txDate.getHours() < 6;
    const transactionHour = txDate.getHours();
    
    const senderTx = new Transaction({
      user: user._id,
      counterparty: recipient._id,
      transaction_amount: amount,
      transaction_type: 'DEBIT',
      description: `Transfer to ${recipient.username}`,
      status: 'SUCCESS',
      account_balance: user.balance,
      ip_address: '192.168.1.' + Math.floor(Math.random() * 255),
      ip_address_flag: false,
      previous_fraudulent_activity: 0,
      daily_transaction_count: 1,
      avg_transaction_amount_7d: amount,
      failed_transaction_count_7d: 0,
      account_age: daysAgo,
      timestamp: txDate,
      transaction_hour: transactionHour,
      is_weekend: isWeekend,
      is_night: isNight,
      time_since_last_transaction: Math.floor(Math.random() * 120) + 10,
      transaction_to_balance_ratio: amount / (user.balance + amount),
      sender_lat: null,
      sender_long: null,
      distance_avg_transaction_7d: Math.random() * 50,
      is_fraud: false,
      ml_probability: Math.random() * 0.3, // Low probability for normal users
      fraud_type: null,
      anomaly_score: Math.random() * -0.3,
      fraud_reason: null,
    });
    
    // Update recipient balance
    recipient.balance += amount;
    
    const receiverTx = new Transaction({
      user: recipient._id,
      counterparty: user._id,
      transaction_amount: amount,
      transaction_type: 'CREDIT',
      description: `Received from ${user.username}`,
      status: 'SUCCESS',
      account_balance: recipient.balance,
      ip_address: '192.168.1.' + Math.floor(Math.random() * 255),
      timestamp: txDate,
      transaction_hour: transactionHour,
      is_weekend: isWeekend,
      is_night: isNight,
      is_fraud: false,
    });
    
    transactions.push(senderTx, receiverTx);
  }
  
  return { transactions, user };
}

async function seed() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set in .env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('[MongoDB] Connected');

  const hashedMpin = await bcrypt.hash(MPIN, 10);
  
  // Create or update normal users
  const createdUsers = [];
  
  for (const userData of NORMAL_USERS) {
    let user = await User.findOne({ username: userData.username });
    
    if (user) {
      console.log(`[Seed] Updating user: ${userData.username}`);
      user.mpin = hashedMpin;
      user.balance = 100000; // Reset balance
      user.isAdmin = false;
      await user.save();
    } else {
      console.log(`[Seed] Creating user: ${userData.username}`);
      user = await User.create({
        username: userData.username,
        full_name: userData.full_name,
        gender: userData.gender,
        mpin: hashedMpin,
        isAdmin: false,
        balance: 100000,
      });
    }
    
    createdUsers.push(user);
  }
  
  // Clear existing transactions for these users to start fresh
  const userIds = createdUsers.map(u => u._id);
  await Transaction.deleteMany({ user: { $in: userIds } });
  console.log('[Seed] Cleared existing transactions');
  
  // Create transaction history for each user
  console.log('[Seed] Creating transaction history...');
  
  for (const user of createdUsers) {
    // Reset balance before creating transactions
    user.balance = 100000;
    await user.save();
    
    const result = await seedTransactionsForUser(user, createdUsers, 30);
    
    // Save all transactions
    for (const tx of result.transactions) {
      await tx.save();
    }
    
    // Save updated user balance
    await user.save();
    
    console.log(`[Seed] Created ${result.transactions.length / 2} transactions for ${user.username}`);
  }
  
  // Update recipient balances
  for (const user of createdUsers) {
    await user.save();
  }
  
  console.log('\n[Seed] Summary:');
  console.log(`- Created ${createdUsers.length} users`);
  console.log('- Each user has ~12 transaction pairs (24 transactions)');
  console.log('- Total ~144 transactions in history');
  console.log('\nTest users:');
  console.log('Username / MPIN:');
  for (const u of createdUsers) {
    console.log(`  ${u.username} / ${MPIN}`);
  }
  
  await mongoose.disconnect();
  console.log('\n[MongoDB] Disconnected');
}

seed().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
