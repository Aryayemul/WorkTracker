const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const fs = require('fs');
const verifyToken = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');
const { uploadRequirement } = require('../middleware/upload');
const { uploadToCloudinary } = require('../middleware/upload');

const sendEmail = require('../config/sendEmail');
const { taskAssigned } = require('../config/emailTemplates');

const QUESTION_TYPES = [
  'MCQ',
  'True-False',
  'Fill in the blank',
  'Multiple Select',
  'Code based MCQs',
  'Concept based MCQs',
  'Senario based MCQs'
];

const parseQuestionTypes = (value) => {
  if (Array.isArray(value)) return value.map(type => String(type).trim()).filter(Boolean);
  if (typeof value !== 'string') return [];

  const trimmedValue = value.trim();
  if (!trimmedValue) return [];

  if (trimmedValue.startsWith('[')) {
    try {
      const parsedValue = JSON.parse(trimmedValue);
      if (Array.isArray(parsedValue)) {
        return parsedValue.map(type => String(type).trim()).filter(Boolean);
      }
    } catch (_) {
      return [];
    }
  }

  return [trimmedValue];
};

// ─── HELPER: AUTO CALCULATE SLA ─────────────────────────
const calculateSLA = (eta) => {
  const today = new Date();
  const etaDate = new Date(eta);
  const sla_days = Math.ceil((etaDate - today) / (1000 * 60 * 60 * 24));
  return sla_days;
};

// ─── HELPER: AUTO SUGGEST PRIORITY ──────────────────────
const suggestPriority = (sla_days) => {
  if (sla_days <= 2) return 'high';
  if (sla_days <= 5) return 'medium';
  return 'low';
};

// ─── POST /api/tasks — Assign a task (admin only) ───────
router.post('/', verifyToken, requireRole('admin', 'superadmin'), uploadRequirement.single('requirement_file'), async (req, res) => {
  const {
    assigned_to,
    task_name,
    client_name,
    description,
    question_type,
    question_count,
    eta
  } = req.body;

  const questionTypes = [...new Set(parseQuestionTypes(question_type))];

  if (!assigned_to || !task_name || !client_name || !question_count || !eta || questionTypes.length === 0) {
    return res.status(400).json({
      error: 'assigned_to, task_name, client_name, question_type, question_count and eta are required'
    });
  }

  const invalidQuestionTypes = questionTypes.filter(type => !QUESTION_TYPES.includes(type));
  if (invalidQuestionTypes.length > 0) {
    return res.status(400).json({
      error: `Invalid question type: ${invalidQuestionTypes.join(', ')}`
    });
  }

  try {
    const memberCheck = await pool.query(
      'SELECT id, name, email FROM users WHERE id = $1 AND role = $2 AND is_active = true',
      [assigned_to, 'member']
    );
    if (memberCheck.rows.length === 0) {
      return res.status(400).json({ error: 'Member not found or inactive' });
    }

    const sla_days = calculateSLA(eta);
    if (sla_days < 1) {
      return res.status(400).json({ error: 'ETA must be at least 1 day from today' });
    }

    const final_priority = suggestPriority(sla_days);
    let requirement_file = null;
    let requirement_file_name = null;

    if (req.file) {
     const timestamp = Date.now();
     const filename = `requirement_${timestamp}_${req.file.originalname.replace(/\s+/g, '_')}`;
     const uploaded = await uploadToCloudinary(req.file.buffer, filename, 'requirements');
     requirement_file = uploaded.secure_url;
     requirement_file_name = req.file.originalname;
    }

    const result = await pool.query(
      `INSERT INTO tasks (
        assigned_by, assigned_to, task_name, client_name,
        description, question_type, question_count,
        priority, eta, sla_days, requirement_file, status
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7,
        $8, $9, $10, $11, 'pending'
      ) RETURNING *`,
      [
        req.user.id, assigned_to, task_name, client_name,
        description || null, questionTypes, question_count,
        final_priority, eta, sla_days, requirement_file
      ]
    );

    const task = result.rows[0];

    await pool.query(
      `INSERT INTO notifications (user_id, type, message, task_id)
       VALUES ($1, 'task_assigned', $2, $3)`,
      [
        assigned_to,
        `New task assigned: ${task_name} | Client: ${client_name} | ${question_count} questions | Due: ${new Date(eta).toDateString()}${requirement_file ? ' | Requirement file attached' : ''}`,
        task.id
      ]
    );
    res.status(201).json({
      message: 'Task assigned successfully',
      task,
      requirement_file_name,
      sla_info: {
        sla_days,
        priority_auto_set: final_priority
      }
    });

    // Email is a secondary side effect. Do not keep the assignment request open
    // while the deployed host waits for an SMTP connection.
    const member = memberCheck.rows[0];
    setImmediate(async () => {
      try {
        const emailTemplate = taskAssigned(member.name, task);
        await sendEmail(member.email, emailTemplate.subject, emailTemplate.html);
      } catch (emailError) {
        console.error(`Task assignment email failed for task ${task.id}:`, emailError.message);
      }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/tasks — All tasks (admin/superadmin) ──────
router.get('/', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  try {
    const { status, priority, member_id, overdue } = req.query;

    let query = `
      SELECT
        t.*,
        u1.name AS assigned_to_name,
        u1.email AS assigned_to_email,
        u2.name AS assigned_by_name,
        (SELECT MAX(s.submitted_at) FROM submissions s WHERE s.task_id = t.id) AS latest_submission_at,
        CASE
          WHEN NOW() > t.eta AND t.status != 'approved' THEN true
          ELSE false
        END AS is_overdue,
        ROUND(EXTRACT(EPOCH FROM (t.eta - NOW())) / 86400) AS days_remaining,
        CASE
          WHEN EXTRACT(EPOCH FROM (t.eta - NOW())) / 86400 <= 2 THEN 'high'
          WHEN EXTRACT(EPOCH FROM (t.eta - NOW())) / 86400 <= 5 THEN 'medium'
          ELSE 'low'
        END AS live_priority
      FROM tasks t
      JOIN users u1 ON t.assigned_to = u1.id
      JOIN users u2 ON t.assigned_by = u2.id
      WHERE 1=1
    `;

    const params = [];
    let paramCount = 1;

    if (status) {
      query += ` AND t.status = $${paramCount++}`;
      params.push(status);
    }
    if (priority) {
      query += ` AND t.priority = $${paramCount++}`;
      params.push(priority);
    }
    if (member_id) {
      query += ` AND t.assigned_to = $${paramCount++}`;
      params.push(member_id);
    }
    if (overdue === 'true') {
      query += ` AND NOW() > t.eta AND t.status != 'approved'`;
    }

    query += ` ORDER BY t.eta ASC`;

    const result = await pool.query(query, params);

    res.json({
      total: result.rows.length,
      tasks: result.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/tasks/workload — Member workloads ──────────
router.get('/workload', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        u.id,
        u.name,
        u.email,
        COUNT(t.id) FILTER (WHERE t.status != 'approved') AS active_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'approved') AS completed_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'pending') AS pending_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'inprogress') AS inprogress_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'under_review') AS under_review_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'changes_needed') AS changes_needed_tasks,
        COALESCE(SUM(t.question_count) FILTER (WHERE t.status != 'approved'), 0) AS pending_questions,
        COUNT(t.id) FILTER (WHERE NOW() > t.eta AND t.status != 'approved') AS overdue_tasks
      FROM users u
      LEFT JOIN tasks t ON u.id = t.assigned_to
      WHERE u.role = 'member' AND u.is_active = true
      GROUP BY u.id, u.name, u.email
      ORDER BY pending_questions ASC
    `);

    res.json({ members: result.rows });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/tasks/my — Member's own tasks ─────────────
router.get('/my', verifyToken, requireRole('member'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        t.*,
        u.name AS assigned_by_name,
        (SELECT MAX(s.submitted_at) FROM submissions s WHERE s.task_id = t.id) AS latest_submission_at,
        CASE
          WHEN NOW() > t.eta AND t.status != 'approved' THEN true
          ELSE false
        END AS is_overdue,
        ROUND(EXTRACT(EPOCH FROM (t.eta - NOW())) / 86400) AS days_remaining,
        CASE
          WHEN EXTRACT(EPOCH FROM (t.eta - NOW())) / 86400 <= 2 THEN 'high'
          WHEN EXTRACT(EPOCH FROM (t.eta - NOW())) / 86400 <= 5 THEN 'medium'
          ELSE 'low'
        END AS live_priority,
        (SELECT COUNT(*) FROM submissions s WHERE s.task_id = t.id) AS submission_rounds
      FROM tasks t
      JOIN users u ON t.assigned_by = u.id
      WHERE t.assigned_to = $1
      ORDER BY t.eta ASC
    `, [req.user.id]);

    res.json({
      total: result.rows.length,
      tasks: result.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/tasks/:id — Single task detail ────────────
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        t.*,
        u1.name AS assigned_to_name,
        u1.email AS assigned_to_email,
        u2.name AS assigned_by_name,
        (SELECT MAX(s.submitted_at) FROM submissions s WHERE s.task_id = t.id) AS latest_submission_at,
        CASE
          WHEN NOW() > t.eta AND t.status != 'approved' THEN true
          ELSE false
        END AS is_overdue,
        ROUND(EXTRACT(EPOCH FROM (t.eta - NOW())) / 86400) AS days_remaining,
        CASE
          WHEN EXTRACT(EPOCH FROM (t.eta - NOW())) / 86400 <= 2 THEN 'high'
          WHEN EXTRACT(EPOCH FROM (t.eta - NOW())) / 86400 <= 5 THEN 'medium'
          ELSE 'low'
        END AS live_priority
      FROM tasks t
      JOIN users u1 ON t.assigned_to = u1.id
      JOIN users u2 ON t.assigned_by = u2.id
      WHERE t.id = $1
    `, [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const task = result.rows[0];

    if (req.user.role === 'member' && task.assigned_to !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(task);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATCH /api/tasks/:id/status — Member updates status ─
router.patch('/:id/status', verifyToken, requireRole('member'), async (req, res) => {
  const { status } = req.body;

  if (!['inprogress'].includes(status)) {
    return res.status(400).json({ error: 'Members can only set status to inprogress' });
  }

  try {
    const task = await pool.query(
      'SELECT * FROM tasks WHERE id = $1 AND assigned_to = $2',
      [req.params.id, req.user.id]
    );

    if (task.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const result = await pool.query(
      `UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [status, req.params.id]
    );

    res.json({ message: 'Status updated', task: result.rows[0] });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/tasks/:id/requirement — Download requirement file ──
router.get('/:id/requirement', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT requirement_file, task_name FROM tasks WHERE id = $1',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const task = result.rows[0];

    if (!task.requirement_file) {
      return res.status(404).json({ error: 'No requirement file attached to this task' });
    }

    // Redirect to Cloudinary URL — browser downloads directly
    res.json({ url: task.requirement_file, task_name: task.task_name });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATCH /api/tasks/:id/reassign — Superadmin reassigns task ──
router.patch('/:id/reassign', verifyToken, requireRole('superadmin'), async (req, res) => {
  const { new_member_id } = req.body

  if (!new_member_id) {
    return res.status(400).json({ error: 'new_member_id is required' })
  }

  try {
    // Get current task
    const taskResult = await pool.query(
      `SELECT t.*, 
        u1.name AS old_member_name,
        u2.name AS admin_name,
        u2.id AS admin_id
       FROM tasks t
       JOIN users u1 ON t.assigned_to = u1.id
       JOIN users u2 ON t.assigned_by = u2.id
       WHERE t.id = $1`,
      [req.params.id]
    )

    if (taskResult.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' })
    }

    const task = taskResult.rows[0]

    // Check new member exists and is active
    const newMember = await pool.query(
      'SELECT id, name FROM users WHERE id = $1 AND role = $2 AND is_active = true',
      [new_member_id, 'member']
    )
    if (newMember.rows.length === 0) {
      return res.status(400).json({ error: 'New member not found or inactive' })
    }

    const newMemberName = newMember.rows[0].name

    // Update task
    const result = await pool.query(
      `UPDATE tasks SET assigned_to = $1, status = 'pending', updated_at = NOW()
       WHERE id = $2 RETURNING *`,
      [new_member_id, req.params.id]
    )

    // Notify old member
    await pool.query(
      `INSERT INTO notifications (user_id, type, message, task_id)
       VALUES ($1, 'task_assigned', $2, $3)`,
      [
        task.assigned_to,
        `Your task "${task.task_name}" (${task.client_name}) has been reassigned to ${newMemberName} by Super Admin.`,
        task.id
      ]
    )

    // Notify new member
    await pool.query(
      `INSERT INTO notifications (user_id, type, message, task_id)
       VALUES ($1, 'task_assigned', $2, $3)`,
      [
        new_member_id,
        `You have been assigned a task: "${task.task_name}" for ${task.client_name} — ${task.question_count} questions due by ${new Date(task.eta).toDateString()}`,
        task.id
      ]
    )

    // Notify admin who originally assigned
    await pool.query(
      `INSERT INTO notifications (user_id, type, message, task_id)
       VALUES ($1, 'task_assigned', $2, $3)`,
      [
        task.admin_id,
        `Super Admin reassigned your task "${task.task_name}" from ${task.old_member_name} to ${newMemberName}.`,
        task.id
      ]
    )

    res.json({
      message: `Task reassigned to ${newMemberName}`,
      task: result.rows[0]
    })

  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─── PATCH /api/tasks/:id/priority — Override priority ──
router.patch('/:id/priority', verifyToken, requireRole('superadmin', 'admin'), async (req, res) => {
  const { priority } = req.body

  if (!['low', 'medium', 'high'].includes(priority)) {
    return res.status(400).json({ error: 'Priority must be low, medium or high' })
  }

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const taskResult = await client.query(
      `SELECT id, task_name, priority, assigned_to, assigned_by
       FROM tasks
       WHERE id = $1
       FOR UPDATE`,
      [req.params.id]
    )

    if (taskResult.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Task not found' })
    }

    const currentTask = taskResult.rows[0]
    const result = await client.query(
      `UPDATE tasks SET priority = $1, updated_at = NOW()
       WHERE id = $2 RETURNING *`,
      [priority, req.params.id]
    )

    const priorityLabels = { low: 'Low', medium: 'Normal', high: 'Urgent' }
    const message = `Priority for "${currentTask.task_name}" changed from ${priorityLabels[currentTask.priority]} to ${priorityLabels[priority]}.`
    const recipients = [...new Set([currentTask.assigned_to, currentTask.assigned_by])]
      .filter(userId => userId !== req.user.id)

    if (currentTask.priority !== priority && recipients.length > 0) {
      await client.query(
        `INSERT INTO notifications (user_id, type, message, task_id)
         SELECT recipient_id, 'task_assigned', $1, $2
         FROM unnest($3::int[]) AS recipient_id`,
        [message, currentTask.id, recipients]
      )
    }

    await client.query('COMMIT')

    res.json({
      message: `Priority updated to ${priorityLabels[priority]}`,
      task: result.rows[0],
      notified_users: currentTask.priority === priority ? 0 : recipients.length
    })

  } catch (err) {
    await client.query('ROLLBACK')
    res.status(500).json({ error: err.message })
  } finally {
    client.release()
  }
})
// ─── PATCH /api/tasks/:id/eta — Update ETA + recalculate SLA ──
router.patch('/:id/eta', verifyToken, requireRole('superadmin'), async (req, res) => {
  const { eta } = req.body

  if (!eta) {
    return res.status(400).json({ error: 'eta is required' })
  }

  try {
    const today = new Date()
    const etaDate = new Date(eta)
    const sla_days = Math.ceil((etaDate - today) / (1000 * 60 * 60 * 24))

    if (sla_days < 1) {
      return res.status(400).json({ error: 'ETA must be at least 1 day from today' })
    }

    // Get task info for notification
    const taskInfo = await pool.query(
      `SELECT t.*, u.name AS member_name
       FROM tasks t JOIN users u ON t.assigned_to = u.id
       WHERE t.id = $1`,
      [req.params.id]
    )

    if (taskInfo.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' })
    }

    const task = taskInfo.rows[0]

    // Update ETA + SLA
    const result = await pool.query(
      `UPDATE tasks SET eta = $1, sla_days = $2, updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [eta, sla_days, req.params.id]
    )

    // Notify member
    await pool.query(
      `INSERT INTO notifications (user_id, type, message, task_id)
       VALUES ($1, 'task_assigned', $2, $3)`,
      [
        task.assigned_to,
        `Deadline updated for "${task.task_name}" — new deadline: ${new Date(eta).toDateString()} (${sla_days} days remaining)`,
        task.id
      ]
    )

    // Notify admin
    await pool.query(
      `INSERT INTO notifications (user_id, type, message, task_id)
       VALUES ($1, 'task_assigned', $2, $3)`,
      [
        task.assigned_by,
        `Super Admin changed the deadline for "${task.task_name}" to ${new Date(eta).toDateString()}`,
        task.id
      ]
    )

    res.json({
      message: `Deadline updated to ${new Date(eta).toDateString()} · SLA recalculated to ${sla_days} days`,
      task: result.rows[0]
    })

  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})



module.exports = router;
