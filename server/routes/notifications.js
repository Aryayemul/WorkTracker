const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');

// ─── GET /api/notifications ──────────────────────────────
router.get('/', verifyToken, async (req, res) => {
  try {
    const { unread_only } = req.query;

    let query = `
      SELECT
        n.*,
        t.task_name,
        t.client_name,
        t.status AS task_status,
        t.eta
      FROM notifications n
      LEFT JOIN tasks t ON n.task_id = t.id
      WHERE n.user_id = $1
    `;

    if (unread_only === 'true') {
      query += ` AND n.is_read = false`;
    }

    query += ` ORDER BY n.created_at DESC`;

    const result = await pool.query(query, [req.user.id]);
    const unreadCount = result.rows.filter(n => !n.is_read).length;

    res.json({
      total: result.rows.length,
      unread_count: unreadCount,
      notifications: result.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATCH /api/notifications/:id/read ──────────────────
router.patch('/:id/read', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE notifications SET is_read = true
       WHERE id = $1 AND user_id = $2 RETURNING *`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    res.json({ message: 'Notification marked as read', notification: result.rows[0] });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATCH /api/notifications/read-all ──────────────────
router.patch('/read-all', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE notifications SET is_read = true
       WHERE user_id = $1 AND is_read = false RETURNING id`,
      [req.user.id]
    );

    res.json({ message: `${result.rows.length} notifications marked as read` });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE /api/notifications/:id ──────────────────────
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    res.json({ message: 'Notification deleted' });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE /api/notifications ───────────────────────────
router.delete('/', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM notifications WHERE user_id = $1 RETURNING id`,
      [req.user.id]
    );

    res.json({ message: `${result.rows.length} notifications cleared` });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/notifications/all — Superadmin only ────────
router.get('/all', verifyToken, requireRole('superadmin'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        n.*,
        u.name AS user_name,
        u.role AS user_role,
        t.task_name,
        t.client_name
      FROM notifications n
      JOIN users u ON n.user_id = u.id
      LEFT JOIN tasks t ON n.task_id = t.id
      ORDER BY n.created_at DESC
      LIMIT 100
    `);

    res.json({
      total: result.rows.length,
      notifications: result.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;