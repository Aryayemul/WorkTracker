const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const pool = require('./db/pool');
const { ensureBootstrapSuperadmin } = require('./db/bootstrapSuperadmin');

const app = express();

app.use(cors());
app.use(express.json());

// ─── ROUTES ──────────────────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tasks', require('./routes/task'));
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/notifications',require('./routes/notifications'));
app.use('/api/reports',require('./routes/reports'));

// ─── HEALTH CHECK ────────────────────────────────────────
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT NOW()');
    res.json({ status: 'iMocha server running', db: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'DB connection failed', error: err.message });
  }
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET?.trim()) {
      throw new Error('JWT_SECRET is not configured');
    }

    const bootstrap = await ensureBootstrapSuperadmin();

    if (bootstrap.created) {
      console.log(`Created bootstrap superadmin: ${bootstrap.user.email}`);
    } else if (bootstrap.updated) {
      console.log(`Updated bootstrap superadmin: ${bootstrap.user.email}`);
    } else if (bootstrap.reason === 'not-configured') {
      console.warn(
        'Bootstrap superadmin is not configured; the database may have no login account.'
      );
    }

    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (error) {
    console.error(`Server startup failed: ${error.message}`);
    await pool.end();
    process.exitCode = 1;
  }
};

startServer();
