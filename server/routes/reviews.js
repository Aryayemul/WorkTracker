const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');
const sendEmail = require('../config/sendEmail');
const { taskApproved, taskRejected } = require('../config/emailTemplates');

// ─── POST /api/reviews/:submissionId — Review a submission ──
router.post('/:submissionId', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  const { result, approved_count, feedback } = req.body;
  const submissionId = req.params.submissionId;

  if (!result || !['approved', 'rejected'].includes(result)) {
    return res.status(400).json({ error: 'result must be approved or rejected' });
  }

  if (result === 'rejected' && !feedback) {
    return res.status(400).json({ error: 'Feedback is required when rejecting a submission' });
  }

  try {
    const subResult = await pool.query(
      `SELECT s.*, t.assigned_by, t.assigned_to, t.task_name,
              t.client_name, t.question_count, t.status AS task_status
       FROM submissions s
       JOIN tasks t ON s.task_id = t.id
       WHERE s.id = $1`,
      [submissionId]
    );

    if (subResult.rows.length === 0) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    const submission = subResult.rows[0];

    if (req.user.role === 'admin' && submission.assigned_by !== req.user.id) {
      return res.status(403).json({ error: 'You can only review tasks you assigned' });
    }

    if (submission.task_status === 'approved') {
      return res.status(400).json({ error: 'This task is already approved' });
    }

    const existingReview = await pool.query(
      'SELECT id FROM reviews WHERE submission_id = $1',
      [submissionId]
    );
    if (existingReview.rows.length > 0) {
      return res.status(400).json({ error: 'This submission has already been reviewed' });
    }

    const final_approved_count = result === 'approved'
      ? (approved_count || submission.question_count)
      : (approved_count || 0);

    const review = await pool.query(
      `INSERT INTO reviews (submission_id, reviewed_by, result, approved_count, feedback)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [submissionId, req.user.id, result, final_approved_count, feedback || null]
    );

    const newTaskStatus = result === 'approved' ? 'approved' : 'changes_needed';

    await pool.query(
      `UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2`,
      [newTaskStatus, submission.task_id]
    );

    const notifMessage = result === 'approved'
      ? `Your submission for "${submission.task_name}" (${submission.client_name}) was approved! ${final_approved_count}/${submission.question_count} questions accepted.`
      : `Changes needed for "${submission.task_name}" (${submission.client_name}): ${feedback}`;

    await pool.query(
      `INSERT INTO notifications (user_id, type, message, task_id)
       VALUES ($1, $2, $3, $4)`,
      [
        submission.assigned_to,
        result === 'approved' ? 'task_approved' : 'task_rejected',
        notifMessage,
        submission.task_id
      ]
    );
    // Send email to member
    const memberData = await pool.query(
     'SELECT name, email FROM users WHERE id = $1',
     [submission.assigned_to]
    );
    if (memberData.rows.length > 0) {
     const member = memberData.rows[0];
     const emailTemplate = result === 'approved'
      ? taskApproved(member.name, submission, final_approved_count)
      : taskRejected(member.name, submission, feedback);
     await sendEmail(member.email, emailTemplate.subject, emailTemplate.html);
    }

    res.status(201).json({
      message: `Submission ${result}`,
      review: review.rows[0],
      task_status: newTaskStatus
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/reviews/task/:taskId — Full review history ──
router.get('/task/:taskId', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        r.*,
        s.round_number,
        s.file_name,
        s.note AS submission_note,
        s.submitted_at,
        u.name AS reviewed_by_name
       FROM reviews r
       JOIN submissions s ON r.submission_id = s.id
       JOIN users u ON r.reviewed_by = u.id
       WHERE s.task_id = $1
       ORDER BY s.round_number ASC`,
      [req.params.taskId]
    );

    res.json({
      total_reviews: result.rows.length,
      reviews: result.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/reviews/pending — Pending reviews (admin) ──
router.get('/pending', verifyToken, requireRole('admin', 'superadmin'), async (req, res) => {
  try {
    const query = `
      SELECT
        s.id AS submission_id,
        s.round_number,
        s.file_name,
        s.note,
        s.submitted_at,
        t.id AS task_id,
        t.task_name,
        t.client_name,
        t.question_count,
        t.eta,
        u.name AS member_name
      FROM submissions s
      JOIN tasks t ON s.task_id = t.id
      JOIN users u ON s.member_id = u.id
      WHERE t.status = 'under_review'
      AND s.id = (
        SELECT MAX(id) FROM submissions s2 WHERE s2.task_id = t.id
      )
      ${req.user.role === 'admin' ? 'AND t.assigned_by = $1' : ''}
      ORDER BY s.submitted_at ASC
    `;

    const params = req.user.role === 'admin' ? [req.user.id] : [];
    const result = await pool.query(query, params);

    res.json({
      total_pending: result.rows.length,
      pending_reviews: result.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;