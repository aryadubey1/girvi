// Run manually to create a login account.
// Usage: node createUser.js <username> <password> [prod|sandbox]
//   prod (default) = real shop data, sandbox = demo data for testing

require('dotenv').config();
const bcrypt = require('bcrypt');
const { prodPool } = require('./db');

async function createUser(username, password, dbTarget = 'prod') {
  if (!username || !password || !['prod', 'sandbox'].includes(dbTarget)) {
    console.error('Usage: node createUser.js <username> <password> [prod|sandbox]');
    process.exit(1);
  }

  const password_hash = await bcrypt.hash(password, 10);

  try {
    const result = await prodPool.query(
      'INSERT INTO users (username, password_hash, db_target) VALUES ($1, $2, $3) RETURNING id, username, db_target',
      [username, password_hash, dbTarget]
    );
    console.log('Created user:', result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      console.error(`Username "${username}" already exists.`);
    } else {
      console.error('Failed to create user:', err.message);
    }
  } finally {
    await prodPool.end();
  }
}

const [, , username, password, dbTarget] = process.argv;
createUser(username, password, dbTarget);