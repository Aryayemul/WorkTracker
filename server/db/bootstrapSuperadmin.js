const bcrypt = require('bcryptjs');
const pool = require('./pool');

const getBootstrapConfig = () => {
  const name = process.env.BOOTSTRAP_SUPERADMIN_NAME?.trim();
  const email = process.env.BOOTSTRAP_SUPERADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_SUPERADMIN_PASSWORD;
  const configuredValues = [name, email, password].filter(Boolean).length;

  if (configuredValues === 0) {
    return null;
  }

  if (configuredValues !== 3) {
    throw new Error(
      'BOOTSTRAP_SUPERADMIN_NAME, BOOTSTRAP_SUPERADMIN_EMAIL and ' +
      'BOOTSTRAP_SUPERADMIN_PASSWORD must all be set'
    );
  }

  if (!email.includes('@')) {
    throw new Error('BOOTSTRAP_SUPERADMIN_EMAIL must be a valid email address');
  }

  if (password.length < 8) {
    throw new Error('BOOTSTRAP_SUPERADMIN_PASSWORD must be at least 8 characters');
  }

  return { name, email, password };
};

const ensureBootstrapSuperadmin = async () => {
  const config = getBootstrapConfig();

  if (!config) {
    return { created: false, reason: 'not-configured' };
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query('LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE');

    const countResult = await client.query(
      'SELECT COUNT(*)::int AS count FROM users'
    );

    if (countResult.rows[0].count > 0) {
      await client.query('COMMIT');
      return { created: false, reason: 'users-exist' };
    }

    const passwordHash = await bcrypt.hash(config.password, 10);
    const result = await client.query(
      `INSERT INTO users (name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, 'superadmin', TRUE)
       RETURNING id, name, email, role, is_active`,
      [config.name, config.email, passwordHash]
    );

    await client.query('COMMIT');
    return { created: true, user: result.rows[0] };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

module.exports = { ensureBootstrapSuperadmin };
