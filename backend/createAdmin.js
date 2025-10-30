// createAdmin.js
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User'); // adjust path if necessary

async function run() {
  await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  const hash = await bcrypt.hash('AdminPass123', 10); // change password
  const u = await User.create({
    name: 'Admin User',
    email: 'admin@example.com',
    phone: '+1234567890',
    password: hash,
    isVerified: true,
    role: 'admin'
  });
  console.log('Created admin:', u._id);
  await mongoose.disconnect();
}
run().catch(err => { console.error(err); process.exit(1); });