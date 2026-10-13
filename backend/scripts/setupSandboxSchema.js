// Creates the `sandbox` schema (demo/test data) inside the main database by
// cloning the current structure of the `public` schema. Safe to run repeatedly:
// if the sandbox schema already exists it does nothing.
//
// It never reads or modifies data in `public`, apart from reading table
// definitions and the list of applied migrations.
//
// Usage (from backend/):
//   node scripts/setupSandboxSchema.js                    create schema only
//   node scripts/setupSandboxSchema.js --seed-if-created  also fill it with demo data when newly created
//
// Order matters: run `node-pg-migrate up` (public) BEFORE this, and
// `node-pg-migrate up --schema sandbox` AFTER it. `npm run migrate:up` does all three.

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const path = require('path');
const { spawnSync } = require('child_process');
const { prodPool, SANDBOX_SCHEMA } = require('../db');

// Tables that only exist in public (the login accounts and public's own migration log).
const PUBLIC_ONLY_TABLES = ['users', 'pgmigrations'];

const q = (name) => `"${name.replace(/"/g, '""')}"`;

async function columnsOf(client, schema, tables) {
  const result = await client.query(
    `SELECT table_name, column_name, data_type, is_nullable,
            character_maximum_length, numeric_precision, numeric_scale,
            regexp_replace(COALESCE(column_default, ''), 'nextval\\(.*\\)', 'nextval(seq)') AS column_default
     FROM information_schema.columns
     WHERE table_schema = $1 AND table_name = ANY($2)
     ORDER BY table_name, ordinal_position`,
    [schema, tables]
  );
  return JSON.stringify(result.rows.map(r => ({ ...r })));
}

async function main() {
  const seedIfCreated = process.argv.includes('--seed-if-created');
  const client = await prodPool.connect();
  let created = false;

  try {
    const exists = await client.query('SELECT to_regclass($1) AS t', [`${SANDBOX_SCHEMA}.loans`]);
    if (exists.rows[0].t) {
      console.log(`Schema "${SANDBOX_SCHEMA}" already set up — nothing to do.`);
      return;
    }

    const tablesResult = await client.query(
      `SELECT tablename FROM pg_tables
       WHERE schemaname = 'public' AND NOT (tablename = ANY($1))
       ORDER BY tablename`,
      [PUBLIC_ONLY_TABLES]
    );
    const tables = tablesResult.rows.map(r => r.tablename);
    if (!tables.includes('loans') || !tables.includes('customers')) {
      throw new Error('public schema has no loans/customers tables — run `npx node-pg-migrate up` first');
    }

    // Foreign keys between the cloned tables, read while search_path is the default
    // (so definitions come out unqualified, e.g. "REFERENCES customers(id)").
    const fkResult = await client.query(
      `SELECT c.conrelid::regclass::text AS table_name, c.conname, pg_get_constraintdef(c.oid) AS def,
              c.confrelid::regclass::text AS referenced_table
       FROM pg_constraint c
       WHERE c.contype = 'f' AND c.connamespace = 'public'::regnamespace`
    );
    const foreignKeys = fkResult.rows.filter(
      fk => tables.includes(fk.table_name) && tables.includes(fk.referenced_table)
    );

    await client.query('BEGIN');
    await client.query(`CREATE SCHEMA ${q(SANDBOX_SCHEMA)}`);

    for (const t of tables) {
      // Copies columns, NOT NULL/CHECK constraints, defaults, primary keys and indexes.
      await client.query(`CREATE TABLE ${q(SANDBOX_SCHEMA)}.${q(t)} (LIKE public.${q(t)} INCLUDING ALL)`);
    }

    // LIKE copies serial defaults that still point at public's sequences —
    // give every sandbox table its own sequence instead.
    const serialCols = await client.query(
      `SELECT table_name, column_name FROM information_schema.columns
       WHERE table_schema = $1 AND column_default LIKE 'nextval(%'`,
      [SANDBOX_SCHEMA]
    );
    for (const { table_name, column_name } of serialCols.rows) {
      const seq = `${table_name}_${column_name}_seq`;
      await client.query(
        `CREATE SEQUENCE ${q(SANDBOX_SCHEMA)}.${q(seq)} OWNED BY ${q(SANDBOX_SCHEMA)}.${q(table_name)}.${q(column_name)}`
      );
      await client.query(
        `ALTER TABLE ${q(SANDBOX_SCHEMA)}.${q(table_name)} ALTER COLUMN ${q(column_name)}
         SET DEFAULT nextval('${SANDBOX_SCHEMA}.${seq}'::regclass)`
      );
    }

    await client.query(`SET LOCAL search_path TO ${q(SANDBOX_SCHEMA)}`);
    for (const fk of foreignKeys) {
      await client.query(`ALTER TABLE ${q(fk.table_name)} ADD CONSTRAINT ${q(fk.conname)} ${fk.def}`);
    }

    // The sandbox now matches every migration already applied to public, so record
    // them as applied for the sandbox too (node-pg-migrate --schema sandbox reads this).
    await client.query(
      `CREATE TABLE pgmigrations (
         id serial PRIMARY KEY,
         name varchar(255) NOT NULL,
         run_on timestamp NOT NULL
       )`
    );
    await client.query(
      `INSERT INTO pgmigrations (name, run_on) SELECT name, run_on FROM public.pgmigrations ORDER BY id`
    );

    // Safety check: column-for-column identical to public, or nothing is committed.
    const [pub, sbx] = [await columnsOf(client, 'public', tables), await columnsOf(client, SANDBOX_SCHEMA, tables)];
    if (pub !== sbx) {
      throw new Error('sandbox structure does not match public after cloning — rolled back');
    }

    await client.query('COMMIT');
    created = true;
    console.log(`Created schema "${SANDBOX_SCHEMA}" with tables: ${tables.join(', ')} (${foreignKeys.length} foreign keys).`);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Sandbox schema setup failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await prodPool.end();
  }

  if (created && seedIfCreated) {
    console.log('Seeding sandbox with demo data...');
    const result = spawnSync(process.execPath, [path.join(__dirname, '..', 'seedSandbox.js')], {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
    });
    if (result.status !== 0) process.exitCode = 1;
  }
}

main();
