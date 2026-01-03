import { Pool } from 'pg';

// Create a connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

export async function query<T = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(text, params);
    return result.rows as T[];
  } finally {
    client.release();
  }
}

export async function executeStatements(statements: string[]): Promise<{
  success: boolean;
  results?: Record<string, unknown>[];
  rowCount?: number;
  error?: string;
}> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let lastResult: Record<string, unknown>[] = [];
    let totalRowCount = 0;

    for (const statement of statements) {
      if (statement.trim()) {
        const result = await client.query(statement);
        lastResult = result.rows;
        totalRowCount += result.rowCount || 0;
      }
    }

    await client.query('COMMIT');

    return {
      success: true,
      results: lastResult,
      rowCount: totalRowCount,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  } finally {
    client.release();
  }
}

export async function setupEadvTable(): Promise<void> {
  // Drop and recreate table with NUMERIC val column
  // This ensures numeric comparisons (val < 90) work correctly
  await query(`DROP TABLE IF EXISTS eadv CASCADE`);

  await query(`
    CREATE TABLE eadv (
      id SERIAL PRIMARY KEY,
      eid VARCHAR(50) NOT NULL,
      att VARCHAR(100) NOT NULL,
      dt DATE,
      val NUMERIC
    )
  `);

  await query(`CREATE INDEX IF NOT EXISTS idx_eadv_eid ON eadv(eid)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_eadv_att ON eadv(att)`);
}

export async function truncateEadv(): Promise<void> {
  await query('TRUNCATE TABLE eadv');
}

export async function insertEadvRows(
  rows: { eid: string; att: string; dt: string | null; val: string | number | null }[]
): Promise<void> {
  if (rows.length === 0) return;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const row of rows) {
      // Convert val to number for NUMERIC column
      let numericVal: number | null = null;
      if (row.val !== null && row.val !== undefined) {
        const parsed = typeof row.val === 'number' ? row.val : parseFloat(row.val);
        if (!isNaN(parsed)) {
          numericVal = parsed;
        }
      }

      await client.query(
        'INSERT INTO eadv (eid, att, dt, val) VALUES ($1, $2, $3, $4)',
        [row.eid, row.att, row.dt, numericVal]
      );
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function getTableRows(tableName: string, limit = 100): Promise<Record<string, unknown>[]> {
  // Sanitize table name to prevent SQL injection
  const sanitizedName = tableName.replace(/[^a-zA-Z0-9_]/g, '');
  return query(`SELECT * FROM ${sanitizedName} LIMIT ${limit}`);
}

export async function dropTableIfExists(tableName: string): Promise<void> {
  // Sanitize table name to prevent SQL injection
  const sanitizedName = tableName.replace(/[^a-zA-Z0-9_]/g, '');
  await query(`DROP TABLE IF EXISTS ${sanitizedName} CASCADE`);
}

// ============================================
// App Schema Setup (users, workspaces, rules)
// ============================================

export async function setupAppSchema(): Promise<void> {
  // Create users table
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      username VARCHAR(100) UNIQUE NOT NULL,
      email VARCHAR(255),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `);

  // Create workspaces table
  await query(`
    CREATE TABLE IF NOT EXISTS workspaces (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `);

  // Create rules table
  await query(`
    CREATE TABLE IF NOT EXISTS rules (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name VARCHAR(255) NOT NULL,
      code TEXT NOT NULL DEFAULT '',
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `);

  // Create indexes
  await query(`CREATE INDEX IF NOT EXISTS idx_workspaces_user_id ON workspaces(user_id)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_rules_workspace_id ON rules(workspace_id)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_rules_user_id ON rules(user_id)`);
}

// ============================================
// User CRUD
// ============================================

export interface DbUser {
  id: string;
  username: string;
  email: string | null;
  created_at: Date;
  updated_at: Date;
}

export async function getOrCreateUser(username: string, email?: string): Promise<DbUser> {
  // Try to find existing user
  const existing = await query<DbUser>(
    'SELECT * FROM users WHERE username = $1',
    [username]
  );

  if (existing.length > 0) {
    return existing[0];
  }

  // Create new user
  const created = await query<DbUser>(
    'INSERT INTO users (username, email) VALUES ($1, $2) RETURNING *',
    [username, email || null]
  );

  return created[0];
}

export async function getUserByUsername(username: string): Promise<DbUser | null> {
  const rows = await query<DbUser>(
    'SELECT * FROM users WHERE username = $1',
    [username]
  );
  return rows[0] || null;
}

// ============================================
// Workspace CRUD
// ============================================

export interface DbWorkspace {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}

export async function getWorkspacesByUserId(userId: string): Promise<DbWorkspace[]> {
  return query<DbWorkspace>(
    'SELECT * FROM workspaces WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
}

export async function getWorkspaceById(id: string, userId: string): Promise<DbWorkspace | null> {
  const rows = await query<DbWorkspace>(
    'SELECT * FROM workspaces WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
  return rows[0] || null;
}

export async function createWorkspace(
  userId: string,
  name: string,
  description?: string
): Promise<DbWorkspace> {
  const rows = await query<DbWorkspace>(
    'INSERT INTO workspaces (user_id, name, description) VALUES ($1, $2, $3) RETURNING *',
    [userId, name, description || null]
  );
  return rows[0];
}

export async function updateWorkspace(
  id: string,
  userId: string,
  updates: { name?: string; description?: string }
): Promise<DbWorkspace | null> {
  const setClauses: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (updates.name !== undefined) {
    setClauses.push(`name = $${paramIndex++}`);
    values.push(updates.name);
  }
  if (updates.description !== undefined) {
    setClauses.push(`description = $${paramIndex++}`);
    values.push(updates.description);
  }

  if (setClauses.length === 0) {
    return getWorkspaceById(id, userId);
  }

  setClauses.push(`updated_at = NOW()`);
  values.push(id, userId);

  const rows = await query<DbWorkspace>(
    `UPDATE workspaces SET ${setClauses.join(', ')} WHERE id = $${paramIndex++} AND user_id = $${paramIndex} RETURNING *`,
    values
  );
  return rows[0] || null;
}

export async function deleteWorkspace(id: string, userId: string): Promise<boolean> {
  const rows = await query(
    'DELETE FROM workspaces WHERE id = $1 AND user_id = $2 RETURNING id',
    [id, userId]
  );
  return rows.length > 0;
}

// ============================================
// Rule CRUD
// ============================================

export interface DbRule {
  id: string;
  workspace_id: string;
  user_id: string;
  name: string;
  code: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export async function getRulesByWorkspaceId(workspaceId: string, userId: string): Promise<DbRule[]> {
  return query<DbRule>(
    'SELECT * FROM rules WHERE workspace_id = $1 AND user_id = $2 ORDER BY created_at ASC',
    [workspaceId, userId]
  );
}

export async function getRulesByUserId(userId: string): Promise<DbRule[]> {
  return query<DbRule>(
    'SELECT * FROM rules WHERE user_id = $1 ORDER BY created_at ASC',
    [userId]
  );
}

export async function getRuleById(id: string, userId: string): Promise<DbRule | null> {
  const rows = await query<DbRule>(
    'SELECT * FROM rules WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
  return rows[0] || null;
}

export async function createRule(
  workspaceId: string,
  userId: string,
  name: string,
  code: string = '',
  isActive: boolean = true
): Promise<DbRule> {
  const rows = await query<DbRule>(
    'INSERT INTO rules (workspace_id, user_id, name, code, is_active) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [workspaceId, userId, name, code, isActive]
  );
  return rows[0];
}

export async function updateRule(
  id: string,
  userId: string,
  updates: { name?: string; code?: string; is_active?: boolean }
): Promise<DbRule | null> {
  const setClauses: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (updates.name !== undefined) {
    setClauses.push(`name = $${paramIndex++}`);
    values.push(updates.name);
  }
  if (updates.code !== undefined) {
    setClauses.push(`code = $${paramIndex++}`);
    values.push(updates.code);
  }
  if (updates.is_active !== undefined) {
    setClauses.push(`is_active = $${paramIndex++}`);
    values.push(updates.is_active);
  }

  if (setClauses.length === 0) {
    return getRuleById(id, userId);
  }

  setClauses.push(`updated_at = NOW()`);
  values.push(id, userId);

  const rows = await query<DbRule>(
    `UPDATE rules SET ${setClauses.join(', ')} WHERE id = $${paramIndex++} AND user_id = $${paramIndex} RETURNING *`,
    values
  );
  return rows[0] || null;
}

export async function deleteRule(id: string, userId: string): Promise<boolean> {
  const rows = await query(
    'DELETE FROM rules WHERE id = $1 AND user_id = $2 RETURNING id',
    [id, userId]
  );
  return rows.length > 0;
}

export default pool;
