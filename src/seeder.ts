import { Pool } from 'pg';
import { SEED_DATA, TABLES } from './schema';
import { hashPassword } from './auth';

// Database seeder: populates 1 admin, 2 managers, and 5 employees
// with appropriate relationships and leave balances.
// Safe to run multiple times (uses ON CONFLICT DO NOTHING / upsert).

export async function seedDatabase(pool: Pool): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Seed users (idempotent: ON CONFLICT on id DO NOTHING)
    for (const user of SEED_DATA.users) {
      // Generate a real bcrypt hash for each user's password
      const passwordHash = await hashPassword('password123');
      await client.query(
        `INSERT INTO ${TABLES.USERS} (id, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING`,
        [user.id, user.email, passwordHash, user.role]
      );
    }

    // Seed employees (idempotent: ON CONFLICT on id DO NOTHING)
    for (const emp of SEED_DATA.employees) {
      await client.query(
        `INSERT INTO ${TABLES.EMPLOYEES} (id, full_name, email, phone, department, designation, date_of_joining, manager_id, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [
          emp.id,
          emp.fullName,
          emp.email,
          emp.phone,
          emp.department,
          emp.designation,
          emp.dateOfJoining,
          emp.managerId,
          emp.status,
        ]
      );
    }

    // Seed leave balances (idempotent: ON CONFLICT DO NOTHING)
    for (const bal of SEED_DATA.leaveBalances) {
      await client.query(
        `INSERT INTO ${TABLES.LEAVE_BALANCES} (employee_id, type, total, used, remaining)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT DO NOTHING`,
        [bal.employeeId, bal.type, bal.total, bal.used, bal.remaining]
      );
    }

    await client.query('COMMIT');
    console.log('Database seeded successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Database seeding error:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Run the seeder directly when executed as a script
if (require.main === module) {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  seedDatabase(pool)
    .then(() => {
      pool.end();
      process.exit(0);
    })
    .catch((error) => {
      console.error(error);
      pool.end();
      process.exit(1);
    });
}

export { seedDatabase };
