const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');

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

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' })
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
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

    const token = jwt.sign(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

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
