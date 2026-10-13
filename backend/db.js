require('dotenv').config();
const { Pool, types } = require('pg');

types.setTypeParser(1082, (val) => val);

// One database, two schemas:
//   public  -> real shop data (and the users table)
//   sandbox -> demo/test data, same tables, used by accounts with db_target = 'sandbox'
// All app queries use unqualified table names, so the schema is chosen purely by
// each pool's search_path.
const connection = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
};

const SANDBOX_SCHEMA = 'sandbox';

const prodPool = new Pool(connection);

const sandboxPool = new Pool({
  ...connection,
  options: `-c search_path=${SANDBOX_SCHEMA}`,
});

module.exports = {
  prodPool,
  sandboxPool,
  SANDBOX_SCHEMA,
  getPool: (target) => (target === 'sandbox' ? sandboxPool : prodPool),
};
