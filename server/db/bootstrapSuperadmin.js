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

    const existingResult = await client.query(
      `SELECT id, name, email, password_hash, role, is_active
       FROM users
       WHERE LOWER(email) = $1`,
      [config.email]
    );

    if (existingResult.rows.length > 0) {
      const existingUser = existingResult.rows[0];

      if (existingUser.role !== 'superadmin') {
        throw new Error(
          'BOOTSTRAP_SUPERADMIN_EMAIL belongs to an account that is not a superadmin'
        );
      }

      const passwordMatches = await bcrypt.compare(
        config.password,
        existingUser.password_hash
      );
      const needsUpdate =
        existingUser.name !== config.name ||
        existingUser.email !== config.email ||
        !existingUser.is_active ||
        !passwordMatches;

      if (!needsUpdate) {
        await client.query('COMMIT');
        return { created: false, updated: false, reason: 'already-configured' };
      }

      const passwordHash = passwordMatches
        ? existingUser.password_hash
        : await bcrypt.hash(config.password, 10);
      const result = await client.query(
        `UPDATE users
         SET name = $1, email = $2, password_hash = $3, is_active = TRUE
         WHERE id = $4
         RETURNING id, name, email, role, is_active`,
        [config.name, config.email, passwordHash, existingUser.id]
      );

      await client.query('COMMIT');
      return { created: false, updated: true, user: result.rows[0] };
    }

    const passwordHash = await bcrypt.hash(config.password, 10);
    const result = await client.query(
      `INSERT INTO users (name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, 'superadmin', TRUE)
       RETURNING id, name, email, role, is_active`,
      [config.name, config.email, passwordHash]
    );

    await client.query('COMMIT');
    return { created: true, updated: false, user: result.rows[0] };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

module.exports = { ensureBootstrapSuperadmin };
