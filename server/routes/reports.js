const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');

// ─── GET /api/reports/overview ───────────────────────────
router.get('/overview', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  try {
    const tasks = await pool.query(`
      SELECT
        COUNT(*) AS total_tasks,
        COUNT(*) FILTER (WHERE status = 'pending') AS pending,
        COUNT(*) FILTER (WHERE status = 'inprogress') AS inprogress,
        COUNT(*) FILTER (WHERE status = 'under_review') AS under_review,
        COUNT(*) FILTER (WHERE status = 'approved') AS approved,
        COUNT(*) FILTER (WHERE status = 'changes_needed') AS changes_needed,
        COUNT(*) FILTER (WHERE NOW() > eta AND status != 'approved') AS overdue,
        COALESCE(SUM(question_count), 0) AS total_questions_assigned,
        COALESCE(SUM(question_count) FILTER (WHERE status = 'approved'), 0) AS total_questions_approved
      FROM tasks
      ${req.user.role === 'admin' ? 'WHERE assigned_by = $1' : ''}
    `, req.user.role === 'admin' ? [req.user.id] : []);

    const members = await pool.query(`
      SELECT COUNT(*) AS total_members
      FROM users WHERE role = 'member' AND is_active = true
    `);

    const submissions = await pool.query(`
      SELECT
        COUNT(*) AS total_submissions,
        ROUND(AVG(round_number), 1) AS avg_revision_rounds
      FROM submissions
    `);

    res.json({
      tasks: tasks.rows[0],
      members: members.rows[0],
      submissions: submissions.rows[0]
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/reports/members ────────────────────────────
router.get('/members', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        u.id,
        u.name,
        u.email,
        COUNT(t.id) AS total_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'approved') AS approved_tasks,
        COUNT(t.id) FILTER (WHERE t.status != 'approved') AS active_tasks,
        COUNT(t.id) FILTER (WHERE NOW() > t.eta AND t.status != 'approved') AS overdue_tasks,
        COALESCE(SUM(t.question_count), 0) AS total_questions_assigned,
        COALESCE(SUM(t.question_count) FILTER (WHERE t.status = 'approved'), 0) AS total_questions_approved,
        CASE
          WHEN COUNT(t.id) > 0
          THEN ROUND(COUNT(t.id) FILTER (WHERE t.status = 'approved')::numeric / COUNT(t.id) * 100, 1)
          ELSE 0
        END AS approval_rate_percent,
        CASE
          WHEN COUNT(t.id) > 0
          THEN ROUND(COUNT(t.id) FILTER (WHERE NOW() > t.eta AND t.status != 'approved')::numeric / COUNT(t.id) * 100, 1)
          ELSE 0
        END AS overdue_rate_percent,
        (
          SELECT ROUND(AVG(s.round_number), 1)
          FROM submissions s WHERE s.member_id = u.id
        ) AS avg_revision_rounds
      FROM users u
      LEFT JOIN tasks t ON u.id = t.assigned_to
      WHERE u.role = 'member' AND u.is_active = true
      GROUP BY u.id, u.name, u.email
      ORDER BY approval_rate_percent DESC
    `);

    res.json({
      total_members: result.rows.length,
      members: result.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/reports/sla ────────────────────────────────
router.get('/sla', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  try {
    const overall = await pool.query(`
      SELECT
        COUNT(*) AS total_tasks,
        COUNT(*) FILTER (WHERE status = 'approved' AND updated_at <= eta) AS met_sla,
        COUNT(*) FILTER (WHERE NOW() > eta AND status != 'approved') AS currently_breached,
        COUNT(*) FILTER (WHERE status = 'approved' AND updated_at > eta) AS approved_late,
        CASE
          WHEN COUNT(*) > 0
          THEN ROUND(
            COUNT(*) FILTER (WHERE status = 'approved' AND updated_at <= eta)::numeric
            / COUNT(*) * 100, 1)
          ELSE 0
        END AS sla_compliance_percent
      FROM tasks
      ${req.user.role === 'admin' ? 'WHERE assigned_by = $1' : ''}
    `, req.user.role === 'admin' ? [req.user.id] : []);

    const perMember = await pool.query(`
      SELECT
        u.name,
        COUNT(t.id) AS total_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'approved' AND t.updated_at <= t.eta) AS met_sla,
        COUNT(t.id) FILTER (WHERE NOW() > t.eta AND t.status != 'approved') AS breached,
        CASE
          WHEN COUNT(t.id) > 0
          THEN ROUND(
            COUNT(t.id) FILTER (WHERE t.status = 'approved' AND t.updated_at <= t.eta)::numeric
            / COUNT(t.id) * 100, 1)
          ELSE 0
        END AS compliance_percent
      FROM users u
      LEFT JOIN tasks t ON u.id = t.assigned_to
      WHERE u.role = 'member' AND u.is_active = true
      GROUP BY u.id, u.name
      ORDER BY compliance_percent DESC
    `);

    const breachedTasks = await pool.query(`
      SELECT
        t.id,
        t.task_name,
        t.client_name,
        t.eta,
        t.status,
        t.sla_days,
        u.name AS member_name,
        ROUND(EXTRACT(EPOCH FROM (NOW() - t.eta)) / 86400) AS days_overdue
      FROM tasks t
      JOIN users u ON t.assigned_to = u.id
      WHERE NOW() > t.eta AND t.status != 'approved'
      ORDER BY days_overdue DESC
    `);

    res.json({
      overall: overall.rows[0],
      per_member: perMember.rows,
      breached_tasks: breachedTasks.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/reports/tasks ──────────────────────────────
router.get('/tasks', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  try {
    const { from, to, member_id, status, overdue } = req.query;

    let query = `
      SELECT
        t.id,
        t.task_name,
        t.client_name,
        t.question_type,
        t.question_count,
        t.priority,
        t.status,
        t.eta,
        t.sla_days,
        t.created_at,
        u1.name AS member_name,
        u2.name AS assigned_by_name,
        (SELECT COUNT(*) FROM submissions s WHERE s.task_id = t.id) AS total_rounds,
        (SELECT MAX(s.submitted_at) FROM submissions s WHERE s.task_id = t.id) AS latest_submission_at,
        CASE
         WHEN NOW() > t.eta AND t.status != 'approved' THEN true
         ELSE false
        END AS is_overdue,
        CASE
         WHEN NOW() > t.eta AND t.status != 'approved'
         THEN ROUND(EXTRACT(EPOCH FROM (NOW() - t.eta)) / 86400)
         ELSE NULL
        END AS days_overdue
      FROM tasks t
      JOIN users u1 ON t.assigned_to = u1.id
      JOIN users u2 ON t.assigned_by = u2.id
      WHERE 1=1
    `;

    const params = [];
    let paramCount = 1;

    if (req.user.role === 'admin') {
      query += ` AND t.assigned_by = $${paramCount++}`;
      params.push(req.user.id);
    }
    if (from) {
      query += ` AND t.created_at >= $${paramCount++}`;
      params.push(from);
    }
    if (to) {
      query += ` AND t.created_at <= $${paramCount++}`;
      params.push(to);
    }
    if (member_id) {
      query += ` AND t.assigned_to = $${paramCount++}`;
      params.push(member_id);
    }
    if (status) {
      query += ` AND t.status = $${paramCount++}`;
      params.push(status);
    }
    if (overdue === 'true') {
      query += ` AND NOW() > t.eta AND t.status != 'approved'`;
    }

    query += ` ORDER BY t.created_at DESC`;

    const result = await pool.query(query, params);

    res.json({
      total: result.rows.length,
      tasks: result.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/reports/member/:id ─────────────────────────
router.get('/member/:id', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  try {
    const memberId = req.params.id;

    const memberInfo = await pool.query(
      'SELECT id, name, email, created_at FROM users WHERE id = $1 AND role = $2',
      [memberId, 'member']
    );

    if (memberInfo.rows.length === 0) {
      return res.status(404).json({ error: 'Member not found' });
    }

    const taskSummary = await pool.query(`
      SELECT
        COUNT(*) AS total_tasks,
        COUNT(*) FILTER (WHERE status = 'approved') AS approved,
        COUNT(*) FILTER (WHERE status = 'pending') AS pending,
        COUNT(*) FILTER (WHERE status = 'inprogress') AS inprogress,
        COUNT(*) FILTER (WHERE status = 'under_review') AS under_review,
        COUNT(*) FILTER (WHERE status = 'changes_needed') AS changes_needed,
        COUNT(*) FILTER (WHERE NOW() > eta AND status != 'approved') AS overdue,
        COALESCE(SUM(question_count), 0) AS total_questions,
        COALESCE(SUM(question_count) FILTER (WHERE status = 'approved'), 0) AS approved_questions
      FROM tasks WHERE assigned_to = $1
    `, [memberId]);

    const tasks = await pool.query(`
      SELECT
        t.id,
        t.task_name,
        t.client_name,
        t.question_count,
        t.question_type,
        t.status,
        t.priority,
        t.eta,
        t.sla_days,
        t.created_at,
        (SELECT COUNT(*) FROM submissions s WHERE s.task_id = t.id) AS revision_rounds,
        (SELECT MAX(s.submitted_at) FROM submissions s WHERE s.task_id = t.id) AS latest_submission_at,
        CASE
          WHEN NOW() > t.eta AND t.status != 'approved' THEN true
          ELSE false
        END AS is_overdue
      FROM tasks t
      WHERE t.assigned_to = $1
      ORDER BY t.created_at DESC
    `, [memberId]);

    res.json({
      member: memberInfo.rows[0],
      summary: taskSummary.rows[0],
      tasks: tasks.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/reports/activity — Daily activity ──────────
router.get('/activity', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  try {
    const { range = 'week', member_id } = req.query
    const days = range === 'month' ? 30 : 7

    const params = []
    let memberFilter = ''

    if (member_id) {
      params.push(member_id)
      memberFilter = `AND assigned_to = $${params.length}`
    }

    if (req.user.role === 'admin') {
      params.push(req.user.id)
      memberFilter += ` AND assigned_by = $${params.length}`
    }

    // Daily assigned
    const assigned = await pool.query(`
      SELECT
        DATE(created_at) AS date,
        COUNT(*) AS count
      FROM tasks
      WHERE created_at >= NOW() - INTERVAL '${days} days'
      ${memberFilter}
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `, params)

    // Daily submitted
    const submitted = await pool.query(`
      SELECT
        DATE(s.submitted_at) AS date,
        COUNT(*) AS count
      FROM submissions s
      JOIN tasks t ON s.task_id = t.id
      WHERE s.submitted_at >= NOW() - INTERVAL '${days} days'
      ${member_id ? `AND s.member_id = $1` : ''}
      ${req.user.role === 'admin' ? `AND t.assigned_by = $${member_id ? 2 : 1}` : ''}
      GROUP BY DATE(s.submitted_at)
      ORDER BY date ASC
    `, member_id ? (req.user.role === 'admin' ? [member_id, req.user.id] : [member_id]) : (req.user.role === 'admin' ? [req.user.id] : []))

    // Daily completed
    const completed = await pool.query(`
      SELECT
        DATE(updated_at) AS date,
        COUNT(*) AS count
      FROM tasks
      WHERE status = 'approved'
      AND updated_at >= NOW() - INTERVAL '${days} days'
      ${memberFilter}
      GROUP BY DATE(updated_at)
      ORDER BY date ASC
    `, params)

    // Build date range
    const dateMap = {}
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toISOString().split('T')[0]
      dateMap[key] = { date: key, assigned: 0, submitted: 0, completed: 0 }
    }

    assigned.rows.forEach(r => {
      const key = r.date.toISOString().split('T')[0]
      if (dateMap[key]) dateMap[key].assigned = parseInt(r.count)
    })
    submitted.rows.forEach(r => {
      const key = r.date.toISOString().split('T')[0]
      if (dateMap[key]) dateMap[key].submitted = parseInt(r.count)
    })
    completed.rows.forEach(r => {
      const key = r.date.toISOString().split('T')[0]
      if (dateMap[key]) dateMap[key].completed = parseInt(r.count)
    })

    res.json({
      range,
      member_id: member_id || null,
      daily: Object.values(dateMap)
    })

  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})
module.exports = router;
