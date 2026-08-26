const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

// ─── REGISTER ───────────────────────────────────────────
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body
  const authHeader = req.headers['authorization']

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required' })
  }

  const allowedRoles = ['superadmin', 'admin', 'member']
  if (role && !allowedRoles.includes(role)) {
    return res.status(400).json({ error: 'Invalid role' })
  }

  // If a token is provided, check if it's an admin trying to create a non-member
  if (authHeader) {
    try {
      const jwt = require('jsonwebtoken')
      const token = authHeader.split(' ')[1]
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      if (decoded.role === 'admin' && role && role !== 'member') {
        return res.status(403).json({ error: 'Admins can only create member accounts' })
      }
    } catch (err) {
      // ignore invalid token here, normal registration flow continues
    }
  }

  try {
    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1', [email]
    )
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' })
    }

    const hash = await bcrypt.hash(password, 10)

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at`,
      [name, email, hash, role || 'member']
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

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1', [email]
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
router.get('/me', require('../middleware/auth'), async (req, res) => {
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
router.get('/users', require('../middleware/auth'), require('../middleware/auth').requireRole('admin', 'superadmin'), async (req, res) => {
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
router.patch('/users/:id/toggle', require('../middleware/auth'), require('../middleware/auth').requireRole('admin', 'superadmin'), async (req, res) => {
  try {
    // Admin can only toggle members, not other admins
    if (req.user.role === 'admin') {
      const check = await pool.query('SELECT role FROM users WHERE id = $1', [req.params.id])
      if (check.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' })
      }
      if (check.rows[0].role !== 'member') {
        return res.status(403).json({ error: 'Admins can only manage member accounts' })
      }
    }

    const result = await pool.query(
      `UPDATE users SET is_active = NOT is_active
       WHERE id = $1 RETURNING id, name, email, role, is_active`,
      [req.params.id]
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