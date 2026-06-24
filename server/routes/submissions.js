const express = require('express');
const router = express.Router();

const pool = require('../db/pool');
const verifyToken = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');
const { uploadSubmission } = require('../middleware/upload');
const { uploadToCloudinary } = require('../middleware/upload');

const sendEmail = require('../config/sendEmail');
const { taskSubmitted } = require('../config/emailTemplates');

// ─── POST /api/submissions/:id — Member submits Excel ───
router.post('/:id', verifyToken, requireRole('member'), uploadSubmission.single('file'), async (req, res) => {
  const taskId = req.params.id;
  const { note } = req.body;

  if (!req.file) {
    return res.status(400).json({ error: 'Excel file is required' });
  }

  try {
    // Check task exists and belongs to this member
    const taskResult = await pool.query(
      'SELECT * FROM tasks WHERE id = $1 AND assigned_to = $2',
      [taskId, req.user.id]
    );

    if (taskResult.rows.length === 0) {
      // Delete uploaded file if task not found
      
      return res.status(404).json({ error: 'Task not found or not assigned to you' });
    }

    const task = taskResult.rows[0];

    // Block submission if already approved
    if (task.status === 'approved') {
      
      return res.status(400).json({ error: 'Task is already approved' });
    }

    // Block if currently under review
    if (task.status === 'under_review') {
      return res.status(400).json({ error: 'Task is already under review. Wait for feedback.' });
    }

    // Get current round number
    const roundResult = await pool.query(
      'SELECT COUNT(*) FROM submissions WHERE task_id = $1',
      [taskId]
    );
    const round_number = parseInt(roundResult.rows[0].count) + 1;

    // Save submission to DB
    // Upload to Cloudinary
    const timestamp = Date.now();
    const filename = `submission_task${taskId}_round${round_number}_${timestamp}_${req.file.originalname.replace(/\s+/g, '_')}`;
    const uploaded = await uploadToCloudinary(req.file.buffer, filename, `submissions/task_${taskId}`);

   const submission = await pool.query(
     `INSERT INTO submissions (task_id, member_id, file_path, file_name, note, round_number)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
     [
      taskId,
      req.user.id,
      uploaded.secure_url,  // Cloudinary URL instead of disk path
      req.file.originalname,
      note || null,
      round_number
    ]
  );

    // Update task status to under_review
    await pool.query(
      `UPDATE tasks SET status = 'under_review', updated_at = NOW()
       WHERE id = $1`,
      [taskId]
    );

    // Notify the admin who assigned the task
    await pool.query(
      `INSERT INTO notifications (user_id, type, message, task_id)
       VALUES ($1, 'task_resubmitted', $2, $3)`,
     [
     task.assigned_by,
     `${req.user.name} submitted round ${round_number} for: ${task.topic} | Client: ${task.client_name || 'N/A'}`,
  taskId
    ]
    );
    // Send email to admin
    const adminData = await pool.query(
     'SELECT name, email FROM users WHERE id = $1',
     [task.assigned_by]
    );
    if (adminData.rows.length > 0) {
     const admin = adminData.rows[0];
     const emailTemplate = taskSubmitted(admin.name, req.user.name, task, round_number);
     await sendEmail(admin.email, emailTemplate.subject, emailTemplate.html);
    }


    res.status(201).json({
      message: `Submission round ${round_number} received successfully`,
      submission: submission.rows[0]
    });

  } catch (err) {
    // Clean up file if DB insert fails
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/submissions/task/:id — All submissions for a task ──
router.get('/task/:id', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        s.*,
        u.name AS member_name,
        r.result AS review_result,
        r.feedback AS review_feedback,
        r.approved_count,
        r.reviewed_at
       FROM submissions s
       JOIN users u ON s.member_id = u.id
       LEFT JOIN reviews r ON r.submission_id = s.id
       WHERE s.task_id = $1
       ORDER BY s.round_number ASC`,
      [req.params.id]
    );

    res.json({
      total_rounds: result.rows.length,
      submissions: result.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/submissions/:id/download — Download file ──
router.get('/:id/download', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM submissions WHERE id = $1',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    const submission = result.rows[0];

    if (req.user.role === 'member' && submission.member_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Return Cloudinary URL — frontend opens/downloads directly
    res.json({
      url: submission.file_path,
      file_name: submission.file_name
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;