const { Pool } = require('pg');
const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const databaseUrl = process.env.DATABASE_URL?.trim();
const dbHost = process.env.DB_HOST?.trim();
const legacyConnectionUrl = /^postgres(?:ql)?:\/\//i.test(dbHost || '')
  ? dbHost
  : null;
const connectionString = databaseUrl || legacyConnectionUrl;

const hasSeparateConnectionFields = [
  dbHost,
  process.env.DB_PORT,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  process.env.DB_NAME,
].every(Boolean);

if (!connectionString && !hasSeparateConnectionFields) {
  throw new Error(
    'Set DATABASE_URL, or set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME'
  );
}

const connectionConfig = connectionString
  ? { connectionString }
  : {
      host: dbHost,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    };
const pool = new Pool({
  ...connectionConfig,
  ssl: {
    rejectUnauthorized: false,
  },
  max: 10,
  connectionTimeoutMillis: 10000,
});

module.exports = pool;
