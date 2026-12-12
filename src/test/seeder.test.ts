import { Pool } from 'pg';
import { seedDatabase } from '../seeder';
import { SEED_DATA, TABLES } from '../schema';

// In-memory mock pool that records queries and returns sensible results
class MockPool {
  queries: Array<{ text: string; params: any[] }> = [];

  async connect() {
    return new MockClient(this);
  }

  async end() {
    // no-op
  }
}

class MockClient {
  private pool: MockPool;

  constructor(pool: MockPool) {
    this.pool = pool;
  }

  async query(text: string, params?: any[]) {
    this.pool.queries.push({ text, params: params ?? [] });
    return { rows: [], rowCount: 0 };
  }

  async release() {
    // no-op
  }

  async COMMIT() {
    // no-op
  }

  async ROLLBACK() {
    // no-op
  }
}

describe('Database Seeder', () => {
  let mockPool: MockPool;

  beforeEach(() => {
    mockPool = new MockPool();
  });

  it('should seed users for 1 admin, 2 managers, and 5 employees', async () => {
    await seedDatabase(mockPool as unknown as Pool);

    const userInserts = mockPool.queries.filter(
      (q) => q.text.includes(`INTO ${TABLES.USERS}`)
    );
    expect(userInserts.length).toBe(SEED_DATA.users.length);

    // Verify roles: 1 admin, 2 managers, 5 employees
    const adminInserts = userInserts.filter((q) => q.params[3] === 'ADMIN');
    const managerInserts = userInserts.filter((q) => q.params[3] === 'MANAGER');
    const employeeInserts = userInserts.filter((q) => q.params[3] === 'EMPLOYEE');

    expect(adminInserts).toHaveLength(1);
    expect(managerInserts).toHaveLength(2);
    expect(employeeInserts).toHaveLength(5);
  });

  it('should seed employees with correct relationships', async () => {
    await seedDatabase(mockPool as unknown as Pool);

    const employeeInserts = mockPool.queries.filter(
      (q) => q.text.includes(`INTO ${TABLES.EMPLOYEES}`)
    );
    expect(employeeInserts.length).toBe(SEED_DATA.employees.length);

    // Admin (id=1) should have no manager
    const adminInsert = employeeInserts.find((q) => q.params[0] === 1);
    expect(adminInsert).toBeDefined();
    expect(adminInsert && adminInsert.params[7]).toBeNull(); // manager_id is null (params index 7)

    // Managers (id=2,3) should report to admin (id=1)
    const manager2Insert = employeeInserts.find((q) => q.params[0] === 2);
    const manager3Insert = employeeInserts.find((q) => q.params[0] === 3);
    expect(manager2Insert).toBeDefined();
    expect(manager3Insert).toBeDefined();
    expect(manager2Insert && manager2Insert.params[7]).toBe(1);
    expect(manager3Insert && manager3Insert.params[7]).toBe(1);

    // Employees (id=4-8) should report to managers
    const emp4Insert = employeeInserts.find((q) => q.params[0] === 4);
    const emp5Insert = employeeInserts.find((q) => q.params[0] === 5);
    const emp8Insert = employeeInserts.find((q) => q.params[0] === 8);
    expect(emp4Insert).toBeDefined();
    expect(emp5Insert).toBeDefined();
    expect(emp8Insert).toBeDefined();
    expect(emp4Insert && emp4Insert.params[7]).toBe(2); // reports to manager 1
    expect(emp5Insert && emp5Insert.params[7]).toBe(2);
    expect(emp8Insert && emp8Insert.params[7]).toBe(2);

    const emp6Insert = employeeInserts.find((q) => q.params[0] === 6);
    const emp7Insert = employeeInserts.find((q) => q.params[0] === 7);
    expect(emp6Insert).toBeDefined();
    expect(emp7Insert).toBeDefined();
    expect(emp6Insert && emp6Insert.params[7]).toBe(3); // reports to manager 2
    expect(emp7Insert && emp7Insert.params[7]).toBe(3);
  });

  it('should seed leave balances for all employees except admin', async () => {
    await seedDatabase(mockPool as unknown as Pool);

    const balanceInserts = mockPool.queries.filter(
      (q) => q.text.includes(`INTO ${TABLES.LEAVE_BALANCES}`)
    );
    expect(balanceInserts.length).toBe(SEED_DATA.leaveBalances.length);

    // Admin (id=1) should not have leave balances
    const adminBalances = balanceInserts.filter((q) => q.params[0] === 1);
    expect(adminBalances).toHaveLength(0);

    // Each of the 7 non-admin employees should have 3 leave balance types
    for (const empId of [2, 3, 4, 5, 6, 7, 8]) {
      const empBalances = balanceInserts.filter((q) => q.params[0] === empId);
      expect(empBalances).toHaveLength(3);
      const types = empBalances.map((q) => q.params[1]);
      expect(types).toContain('CASUAL');
      expect(types).toContain('SICK');
      expect(types).toContain('EARNED');
    }
  });

  it('should use correct leave balance totals', async () => {
    await seedDatabase(mockPool as unknown as Pool);

    const balanceInserts = mockPool.queries.filter(
      (q) => q.text.includes(`INTO ${TABLES.LEAVE_BALANCES}`)
    );

    // CASUAL: total 12, SICK: total 10, EARNED: total 15
    for (const insert of balanceInserts) {
      const type = insert.params[1];
      const total = insert.params[2];
      const used = insert.params[3];
      const remaining = insert.params[4];

      if (type === 'CASUAL') {
        expect(total).toBe(12);
      } else if (type === 'SICK') {
        expect(total).toBe(10);
      } else if (type === 'EARNED') {
        expect(total).toBe(15);
      }
      expect(used).toBe(0);
      expect(remaining).toBe(total);
    }
  });

  it('should wrap all inserts in a transaction', async () => {
    await seedDatabase(mockPool as unknown as Pool);

    const beginQuery = mockPool.queries.find((q) => q.text.trim() === 'BEGIN');
    const commitQuery = mockPool.queries.find((q) => q.text.trim() === 'COMMIT');

    expect(beginQuery).toBeDefined();
    expect(commitQuery).toBeDefined();
    // BEGIN should come before all inserts
    const firstInsertIndex = mockPool.queries.findIndex((q) =>
      q.text.includes('INSERT INTO')
    );
    expect(mockPool.queries.indexOf(beginQuery!)).toBeLessThan(firstInsertIndex);
    // COMMIT should come after all inserts
    const lastInsertIndex = mockPool.queries
      .map((q, i) => (q.text.includes('INSERT INTO') ? i : -1))
      .filter((i) => i >= 0)
      .pop();
    expect(mockPool.queries.indexOf(commitQuery!)).toBeGreaterThan(lastInsertIndex!);
  });

  it('should hash passwords for all users', async () => {
    // We can't easily mock bcrypt here, but we can verify that password_hash
    // is passed as a parameter (not plain text)
    await seedDatabase(mockPool as unknown as Pool);

    const userInserts = mockPool.queries.filter(
      (q) => q.text.includes(`INTO ${TABLES.USERS}`)
    );
    for (const insert of userInserts) {
      const passwordHash = insert.params[2];
      expect(passwordHash).toBeDefined();
      expect(typeof passwordHash).toBe('string');
      expect(passwordHash.length).toBeGreaterThan(0);
      // bcrypt hashes start with $2b$ or $2a$
      expect(passwordHash.startsWith('$2')).toBe(true);
    }
  });
});
