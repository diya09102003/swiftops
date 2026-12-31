import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';
import bcrypt from 'bcryptjs';

// DATABASE_URL uses a PostgreSQL server; without it, PGlite (embedded Postgres) stores data locally
export async function createDb(dir = './pgdata') {
  const client = process.env.DATABASE_URL ? new pg.Pool({ connectionString: process.env.DATABASE_URL }) : new PGlite(dir);
  const query = async (sql, params) => (await client.query(sql, params)).rows;
  for (const sql of [
    'CREATE TABLE IF NOT EXISTS hubs (id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL)',
    `CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('CITY_MANAGER', 'POD_SUPERVISOR')), hub_id INT REFERENCES hubs(id))`,
    'CREATE TABLE IF NOT EXISTS riders (id SERIAL PRIMARY KEY, name TEXT NOT NULL, hub_id INT NOT NULL REFERENCES hubs(id))',
    `CREATE TABLE IF NOT EXISTS orders (id SERIAL PRIMARY KEY, hub_id INT NOT NULL REFERENCES hubs(id), rider_id INT REFERENCES riders(id),
      restaurant TEXT NOT NULL, amount INT NOT NULL CHECK (amount > 0), created_at TIMESTAMPTZ NOT NULL DEFAULT now(), delivered_at TIMESTAMPTZ)`,
    // The database itself stops a rider from holding two active orders
    'CREATE UNIQUE INDEX IF NOT EXISTS one_active_order ON orders (rider_id) WHERE delivered_at IS NULL',
    'ALTER TABLE hubs ADD COLUMN IF NOT EXISTS surge REAL NOT NULL DEFAULT 1',
    'ALTER TABLE riders ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION, ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION, ADD COLUMN IF NOT EXISTS seen_at TIMESTAMPTZ',
    'ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_hash TEXT, ADD COLUMN IF NOT EXISTS reset_expires TIMESTAMPTZ',
    'ALTER TABLE orders ADD COLUMN IF NOT EXISTS picked_at TIMESTAMPTZ',
    'ALTER TABLE riders ADD COLUMN IF NOT EXISTS link_version INT NOT NULL DEFAULT 0',
    // Each account has its own workspace; org 0 is the shared demo
    'ALTER TABLE hubs ADD COLUMN IF NOT EXISTS org_id INT NOT NULL DEFAULT 0',
    'ALTER TABLE users ADD COLUMN IF NOT EXISTS org_id INT NOT NULL DEFAULT 0',
    'ALTER TABLE hubs DROP CONSTRAINT IF EXISTS hubs_name_key',
    'CREATE UNIQUE INDEX IF NOT EXISTS hubs_org_name ON hubs (org_id, name)',
    "UPDATE users SET org_id = id, role = 'CITY_MANAGER', hub_id = NULL WHERE org_id = 0 AND email NOT LIKE '%.demo@example.com'",
    'ALTER TABLE riders ADD COLUMN IF NOT EXISTS online BOOLEAN NOT NULL DEFAULT true',
    "ALTER TABLE orders ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS rejected_by INT[] NOT NULL DEFAULT '{}'",
  ]) await query(sql);

  if (!(await query('SELECT 1 FROM hubs LIMIT 1')).length) {
    await query(`INSERT INTO hubs (name, lat, lng) VALUES ('Malviya Nagar', 26.853, 75.815), ('Vaishali Nagar', 26.9115, 75.743), ('C-Scheme', 26.9124, 75.8), ('Tonk Road', 26.87, 75.795)`);
    await query(`INSERT INTO riders (name, hub_id) SELECT 'Rider ' || i, (i - 1) % 4 + 1 FROM generate_series(1, 14) i`);
    await query(`INSERT INTO orders (hub_id, rider_id, restaurant, amount, created_at)
      SELECT (i - 1) % 4 + 1, CASE WHEN i <= 9 THEN i END, (ARRAY['Spice Hub', 'Pizza Point', 'Biryani House'])[i % 3 + 1], 150 + (i * 37) % 400,
      now() - ((i * 7) % 48) * interval '1 minute' FROM generate_series(1, 20) i`);
    const hash = await bcrypt.hash(crypto.randomUUID(), 10);
    await query(`INSERT INTO users (name, email, password_hash, role, hub_id) VALUES
      ('Demo Manager', 'manager.demo@example.com', $1, 'CITY_MANAGER', NULL), ('Demo Supervisor', 'hub.demo@example.com', $1, 'POD_SUPERVISOR', 1)`, [hash]);
  }
  // Keeps the public demo realistic: open sample orders get recent times on each restart
  if (process.env.DEMO_LOGIN !== 'false') await query("UPDATE orders SET created_at = now() - ((id * 7) % 45) * interval '1 minute' WHERE delivered_at IS NULL");
  return query;
}
