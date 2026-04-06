/**
 * createAdmin.js — Run ONCE to create the initial admin user.
 * Usage: node scripts/createAdmin.js
 * 
 * Make sure .env is populated before running this script.
 */
import 'dotenv/config';
import bcrypt from 'bcrypt';
import { createClient } from '@supabase/supabase-js';
import readline from 'readline';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise(resolve => rl.question(q, resolve));

async function main() {
  console.log('\n🔐 ProxyBase — Create Admin User\n');

  const name = await ask('Admin full name: ');
  const username = await ask('Admin username: ');
  const password = await ask('Admin password (min 8 chars): ');

  if (password.length < 8) {
    console.error('❌ Password too short. Exiting.');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 12);

  const { data, error } = await supabase
    .from('users')
    .insert({ name, username: username.toLowerCase(), password_hash: hash, role: 'admin' })
    .select('id, name, username, role')
    .single();

  if (error) {
    console.error('❌ Failed to create admin:', error.message);
    process.exit(1);
  }

  console.log('\n✅ Admin created successfully!');
  console.table(data);
  console.log('\n⚠️  Keep this password safe — it will not be shown again.\n');

  rl.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
