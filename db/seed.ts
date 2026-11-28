
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';

// Load .env.local manually for standalone script execution
const envPath = path.resolve(process.cwd(), '.env.local');

if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf-8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const TEST_USERS = [
  {
    username: 'creator1',
    email: 'creator1@mcaffeine.com',
    fullName: 'Aarav Sharma (Ops)',
    password: 'Creator01@2026!',
    isCreator: true,
    isApprover: false,
  },
  {
    username: 'creator2',
    email: 'creator2@mcaffeine.com',
    fullName: 'Priya Nair (Ops)',
    password: 'Creator02@2026!',
    isCreator: true,
    isApprover: false,
  },
  {
    username: 'approver1',
    email: 'approver1@mcaffeine.com',
    fullName: 'Rohan Mehta (Finance)',
    password: 'Approver1@2026!',
    isCreator: false,
    isApprover: true,
  },
  {
    username: 'lead1',
    email: 'lead1@mcaffeine.com',
    fullName: 'Ananya Verma (Leadership)',
    password: 'Lead1@2026!',
    isCreator: true,
    isApprover: true,
  },
];

async function seed() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing in .env.local');
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes('localhost')
      ? false
      : { rejectUnauthorized: false },
  });

  try {
    for (const u of TEST_USERS) {
      const hash = await bcrypt.hash(u.password, 12);

      await pool.query(
        `INSERT INTO users (username, email, full_name, password_hash, is_creator, is_approver)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (username) DO UPDATE SET
           email = EXCLUDED.email,
           full_name = EXCLUDED.full_name,
           password_hash = EXCLUDED.password_hash,
           is_creator = EXCLUDED.is_creator,
           is_approver = EXCLUDED.is_approver`,
        [u.username, u.email, u.fullName, hash, u.isCreator, u.isApprover]
      );

      console.log(`Seeded user: ${u.username}`);
    }

    console.log('All 4 test users seeded successfully.');
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
