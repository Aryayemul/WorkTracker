const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');
const sendEmail = require('../config/sendEmail');
const { passwordReset } = require('../config/emailTemplates');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;

const createAuthToken = (user) => jwt.sign(
  {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  },
  process.env.JWT_SECRET,
  { expiresIn: '7d' }
);

// Including the current password hash makes reset links single-use without
// storing raw reset tokens in the database. Changing the password immediately
// invalidates every previously issued reset link.
const getPasswordResetSecret = (user) => (
  `${process.env.JWT_SECRET}:${user.password_hash}`
);

// ─── REGISTER ───────────────────────────────────────────
router.post('/register', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  const { name, email, password, role } = req.body

  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !name.trim() ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({ error: 'Name, email and password are required' })
  }

  const normalizedName = name.trim()
  const normalizedEmail = email.trim().toLowerCase()
  const requestedRole = role || 'member'

  const creatableRoles = ['admin', 'member']
  if (!creatableRoles.includes(requestedRole)) {
    return res.status(400).json({ error: 'Invalid role' })
  }

  if (req.user.role === 'admin' && requestedRole !== 'member') {
    return res.status(403).json({ error: 'Admins can only create member accounts' })
  }

  if (password.length < PASSWORD_MIN_LENGTH) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' })
  }

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Enter a valid email address' })
  }

  try {
    const existing = await pool.query(
      'SELECT id FROM users WHERE LOWER(email) = $1', [normalizedEmail]
    )
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' })
    }

    const hash = await bcrypt.hash(password, 10)

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at`,
      [normalizedName, normalizedEmail, hash, requestedRole]
    )

    res.status(201).json({
      message: 'User registered successfully',
      user: result.rows[0]
    })

  } catch (err) {
    res.status(500).json({ error: err.message })
  }
});

// ─── LOGIN ───────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const result = await pool.query(
      'SELECT * FROM users WHERE LOWER(email) = $1', [normalizedEmail]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({ error: 'Account is deactivated' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const token = createAuthToken(user);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET CURRENT USER (protected) ───────────────────────
router.get('/me', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, role, is_active, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update the signed-in user's basic profile details.
router.patch('/profile', verifyToken, async (req, res) => {
  const { name, email } = req.body;

  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    !name.trim() ||
    !email.trim()
  ) {
    return res.status(400).json({ error: 'Name and email are required' });
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (normalizedName.length > 100) {
    return res.status(400).json({ error: 'Name must be 100 characters or fewer' });
  }

  if (normalizedEmail.length > 150 || !EMAIL_PATTERN.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Enter a valid email address' });
  }

  try {
    const existing = await pool.query(
      'SELECT id FROM users WHERE LOWER(email) = $1 AND id <> $2',
      [normalizedEmail, req.user.id]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const result = await pool.query(
      `UPDATE users
       SET name = $1, email = $2
       WHERE id = $3
       RETURNING id, name, email, role, is_active, created_at`,
      [normalizedName, normalizedEmail, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];
    res.json({
      message: 'Profile updated successfully',
      token: createAuthToken(user),
      user
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Change password while signed in. The current password is always required.
router.patch('/password', verifyToken, async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (
    typeof currentPassword !== 'string' ||
    typeof newPassword !== 'string' ||
    !currentPassword ||
    !newPassword
  ) {
    return res.status(400).json({ error: 'Current and new password are required' });
  }

  if (newPassword.length < PASSWORD_MIN_LENGTH) {
    return res.status(400).json({ error: 'New password must be at least 8 characters' });
  }

  try {
    const result = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const passwordMatches = await bcrypt.compare(
      currentPassword,
      result.rows[0].password_hash
    );

    if (!passwordMatches) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const isSamePassword = await bcrypt.compare(
      newPassword,
      result.rows[0].password_hash
    );

    if (isSamePassword) {
      return res.status(400).json({ error: 'New password must be different from your current password' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [passwordHash, req.user.id]
    );

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Request a time-limited reset link. The response intentionally does not reveal
// whether an account exists for the supplied email address.
router.post('/forgot-password', async (req, res) => {
  const email = typeof req.body.email === 'string'
    ? req.body.email.trim().toLowerCase()
    : '';
  const genericMessage = 'If an active account exists for that email, a reset link has been sent.';

  if (!email || !EMAIL_PATTERN.test(email)) {
    return res.status(400).json({ error: 'Enter a valid email address' });
  }

  try {
    const result = await pool.query(
      `SELECT id, name, email, password_hash
       FROM users
       WHERE LOWER(email) = $1 AND is_active = TRUE`,
      [email]
    );

    if (result.rows.length > 0) {
      const user = result.rows[0];
      const token = jwt.sign(
        { id: user.id, purpose: 'password-reset' },
        getPasswordResetSecret(user),
        { expiresIn: '30m' }
      );
      const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
      const resetUrl = `${clientUrl}/reset-password?token=${encodeURIComponent(token)}`;
      const template = passwordReset(user.name, resetUrl);

      await sendEmail(user.email, template.subject, template.html);
    }

    res.json({ message: genericMessage });
  } catch (err) {
    console.error(`Password reset request failed: ${err.message}`);
    // Use the same response to avoid leaking account or infrastructure details.
    res.json({ message: genericMessage });
  }
});

router.post('/reset-password', async (req, res) => {
  const { token, password } = req.body;

  if (typeof token !== 'string' || !token.trim()) {
    return res.status(400).json({ error: 'Reset link is missing or invalid' });
  }

  if (typeof password !== 'string' || password.length < PASSWORD_MIN_LENGTH) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  try {
    const unverified = jwt.decode(token);
    const userId = Number(unverified?.id);

    if (!Number.isInteger(userId) || userId < 1) {
      return res.status(400).json({ error: 'Reset link is invalid or has expired' });
    }

    const result = await pool.query(
      `SELECT id, password_hash
       FROM users
       WHERE id = $1 AND is_active = TRUE`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Reset link is invalid or has expired' });
    }

    const user = result.rows[0];
    const decoded = jwt.verify(token, getPasswordResetSecret(user));

    if (decoded.purpose !== 'password-reset' || Number(decoded.id) !== user.id) {
      return res.status(400).json({ error: 'Reset link is invalid or has expired' });
    }

    const isSamePassword = await bcrypt.compare(password, user.password_hash);
    if (isSamePassword) {
      return res.status(400).json({ error: 'Choose a password you have not just used' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [passwordHash, user.id]
    );

    res.json({ message: 'Password reset successfully. You can now sign in.' });
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(400).json({ error: 'Reset link is invalid or has expired' });
    }
    res.status(500).json({ error: 'Unable to reset password' });
  }
});


// ─── GET /api/auth/users — Get all users (admin can manage their own) ──
router.get('/users', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  try {
    let query = `SELECT id, name, email, role, is_active, created_at FROM users`
    const params = []

    // Admin sees only members they manage (and themselves)
    // Superadmin sees everyone
    if (req.user.role === 'admin') {
      query += ` WHERE role = 'member' OR id = $1`
      params.push(req.user.id)
    }

    query += ` ORDER BY created_at DESC`

    const result = await pool.query(query, params)
    res.json({ users: result.rows })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
});

// ─── PATCH /api/auth/users/:id/toggle — Toggle active status ──
router.patch('/users/:id/toggle', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  try {
    const userId = Number(req.params.id)
    if (!Number.isInteger(userId) || userId < 1) {
      return res.status(400).json({ error: 'Invalid user ID' })
    }

    const check = await pool.query(
      'SELECT id, role FROM users WHERE id = $1',
      [userId]
    )
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' })
    }

    const targetUser = check.rows[0]
    if (targetUser.id === req.user.id) {
      return res.status(403).json({ error: 'You cannot change your own account status' })
    }

    if (targetUser.role === 'superadmin') {
      return res.status(403).json({ error: 'Superadmin accounts are protected' })
    }

    if (req.user.role === 'admin' && targetUser.role !== 'member') {
      return res.status(403).json({ error: 'Admins can only manage member accounts' })
    }

    const result = await pool.query(
      `UPDATE users SET is_active = NOT is_active
       WHERE id = $1 RETURNING id, name, email, role, is_active`,
      [userId]
    )
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' })
    }
    res.json({ message: 'User status updated', user: result.rows[0] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
});

module.exports = router;
