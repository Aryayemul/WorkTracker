const taskAssigned = (memberName, task) => ({
  subject: `New Task Assigned — ${task.task_name} | iMocha`,
  html: `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden">
      <div style="background:#1D9E75;padding:20px 24px">
        <h2 style="color:#fff;margin:0">iMocha — New Task Assigned</h2>
      </div>
      <div style="padding:24px">
        <p style="font-size:15px">Hi <strong>${memberName}</strong>,</p>
        <p>A new question creation task has been assigned to you.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0">
          <tr style="background:#f8f8f8">
            <td style="padding:10px 12px;font-weight:600;width:40%">Task Name</td>
            <td style="padding:10px 12px">${task.task_name}</td>
          </tr>
          <tr>
            <td style="padding:10px 12px;font-weight:600">Client</td>
            <td style="padding:10px 12px">${task.client_name || 'N/A'}</td>
          </tr>
          <tr style="background:#f8f8f8">
            <td style="padding:10px 12px;font-weight:600">Question Type</td>
            <td style="padding:10px 12px">${Array.isArray(task.question_type) ? task.question_type.join(', ') : task.question_type}</td>
          </tr>
          <tr>
            <td style="padding:10px 12px;font-weight:600">Total Questions</td>
            <td style="padding:10px 12px">${task.question_count}</td>
          </tr>
          <tr style="background:#f8f8f8">
            <td style="padding:10px 12px;font-weight:600">Deadline (ETA)</td>
            <td style="padding:10px 12px;color:#E24B4A;font-weight:600">${new Date(task.eta).toDateString()}</td>
          </tr>
          <tr>
            <td style="padding:10px 12px;font-weight:600">SLA Days</td>
            <td style="padding:10px 12px">${task.sla_days} days</td>
          </tr>
          ${task.description ? `
          <tr style="background:#f8f8f8">
            <td style="padding:10px 12px;font-weight:600">Description</td>
            <td style="padding:10px 12px">${task.description}</td>
          </tr>` : ''}
        </table>
        ${task.requirement_file ? `<p style="color:#1D9E75">📎 A requirement file has been attached. Please log in to iMocha to download it.</p>` : ''}
        <p style="margin-top:20px">Please log in to iMocha to view and start working on your task.</p>
        <p style="color:#888;font-size:13px;margin-top:24px">This is an automated message from iMocha. Please do not reply.</p>
      </div>
    </div>
  `
});

const taskApproved = (memberName, task, approvedCount) => ({
  subject: `Task Approved ✅ — ${task.task_name} | iMocha`,
  html: `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden">
      <div style="background:#1D9E75;padding:20px 24px">
        <h2 style="color:#fff;margin:0">iMocha — Task Approved ✅</h2>
      </div>
      <div style="padding:24px">
        <p style="font-size:15px">Hi <strong>${memberName}</strong>,</p>
        <p>Great work! Your submission for <strong>${task.task_name}</strong> has been <span style="color:#1D9E75;font-weight:600">approved</span>.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0">
          <tr style="background:#f8f8f8">
            <td style="padding:10px 12px;font-weight:600;width:40%">Task Name</td>
            <td style="padding:10px 12px">${task.task_name}</td>
          </tr>
          <tr>
            <td style="padding:10px 12px;font-weight:600">Client</td>
            <td style="padding:10px 12px">${task.client_name || 'N/A'}</td>
          </tr>
          <tr style="background:#f8f8f8">
            <td style="padding:10px 12px;font-weight:600">Questions Approved</td>
            <td style="padding:10px 12px;color:#1D9E75;font-weight:600">${approvedCount} / ${task.question_count}</td>
          </tr>
        </table>
        <p style="color:#888;font-size:13px;margin-top:24px">This is an automated message from iMocha. Please do not reply.</p>
      </div>
    </div>
  `
});

const taskRejected = (memberName, task, feedback) => ({
  subject: `Changes Needed 🔄 — ${task.task_name} | iMocha`,
  html: `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden">
      <div style="background:#E24B4A;padding:20px 24px">
        <h2 style="color:#fff;margin:0">iMocha — Changes Needed 🔄</h2>
      </div>
      <div style="padding:24px">
        <p style="font-size:15px">Hi <strong>${memberName}</strong>,</p>
        <p>Your submission for <strong>${task.task_name}</strong> requires changes before it can be approved.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0">
          <tr style="background:#f8f8f8">
            <td style="padding:10px 12px;font-weight:600;width:40%">Task Name</td>
            <td style="padding:10px 12px">${task.task_name}</td>
          </tr>
          <tr>
            <td style="padding:10px 12px;font-weight:600">Client</td>
            <td style="padding:10px 12px">${task.client_name || 'N/A'}</td>
          </tr>
        </table>
        <div style="background:#FFF3F3;border-left:4px solid #E24B4A;padding:14px 16px;border-radius:4px;margin:16px 0">
          <p style="font-weight:600;margin:0 0 6px">Reviewer Feedback:</p>
          <p style="margin:0">${feedback}</p>
        </div>
        <p>Please make the necessary changes and resubmit through iMocha.</p>
        <p style="color:#888;font-size:13px;margin-top:24px">This is an automated message from iMocha. Please do not reply.</p>
      </div>
    </div>
  `
});

const taskSubmitted = (adminName, memberName, task, roundNumber) => ({
  subject: `New Submission — ${task.task_name} Round ${roundNumber} | iMocha`,
  html: `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden">
      <div style="background:#185FA5;padding:20px 24px">
        <h2 style="color:#fff;margin:0">iMocha — New Submission Received</h2>
      </div>
      <div style="padding:24px">
        <p style="font-size:15px">Hi <strong>${adminName}</strong>,</p>
        <p><strong>${memberName}</strong> has submitted Round ${roundNumber} for review.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0">
          <tr style="background:#f8f8f8">
            <td style="padding:10px 12px;font-weight:600;width:40%">Task Name</td>
            <td style="padding:10px 12px">${task.task_name}</td>
          </tr>
          <tr>
            <td style="padding:10px 12px;font-weight:600">Client</td>
            <td style="padding:10px 12px">${task.client_name || 'N/A'}</td>
          </tr>
          <tr style="background:#f8f8f8">
            <td style="padding:10px 12px;font-weight:600">Questions</td>
            <td style="padding:10px 12px">${task.question_count}</td>
          </tr>
          <tr>
            <td style="padding:10px 12px;font-weight:600">Submission Round</td>
            <td style="padding:10px 12px">${roundNumber}</td>
          </tr>
        </table>
        <p>Please log in to iMocha to review the submission.</p>
        <p style="color:#888;font-size:13px;margin-top:24px">This is an automated message from iMocha. Please do not reply.</p>
      </div>
    </div>
  `
});

const slaWarning = (memberName, task, daysRemaining) => ({
  subject: `⚠️ SLA Warning — ${task.task_name} due in ${daysRemaining} day(s) | iMocha`,
  html: `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden">
      <div style="background:#EF9F27;padding:20px 24px">
        <h2 style="color:#fff;margin:0">iMocha — SLA Warning ⚠️</h2>
      </div>
      <div style="padding:24px">
        <p style="font-size:15px">Hi <strong>${memberName}</strong>,</p>
        <p>Your task is due in <strong style="color:#EF9F27">${daysRemaining} day(s)</strong>. Please submit as soon as possible.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0">
          <tr style="background:#f8f8f8">
            <td style="padding:10px 12px;font-weight:600;width:40%">Task Name</td>
            <td style="padding:10px 12px">${task.task_name}</td>
          </tr>
          <tr>
            <td style="padding:10px 12px;font-weight:600">Client</td>
            <td style="padding:10px 12px">${task.client_name || 'N/A'}</td>
          </tr>
          <tr style="background:#f8f8f8">
            <td style="padding:10px 12px;font-weight:600">Deadline</td>
            <td style="padding:10px 12px;color:#E24B4A;font-weight:600">${new Date(task.eta).toDateString()}</td>
          </tr>
          <tr>
            <td style="padding:10px 12px;font-weight:600">Days Remaining</td>
            <td style="padding:10px 12px;color:#EF9F27;font-weight:600">${daysRemaining} day(s)</td>
          </tr>
        </table>
        <p style="color:#888;font-size:13px;margin-top:24px">This is an automated message from iMocha. Please do not reply.</p>
      </div>
    </div>
  `
});

const escapeHtml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

const passwordReset = (userName, resetUrl) => ({
  subject: 'Reset your iMocha password',
  html: `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden">
      <div style="background:#f97316;padding:20px 24px">
        <h2 style="color:#fff;margin:0">Reset your password</h2>
      </div>
      <div style="padding:24px;color:#1f2937">
        <p style="font-size:15px">Hi <strong>${escapeHtml(userName)}</strong>,</p>
        <p>We received a request to reset your iMocha password.</p>
        <p style="margin:24px 0">
          <a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#f97316;color:#fff;text-decoration:none;padding:11px 18px;border-radius:8px;font-weight:600">Reset password</a>
        </p>
        <p style="font-size:14px">This link expires in 30 minutes and can only be used once.</p>
        <p style="color:#6b7280;font-size:13px;margin-top:24px">If you did not request this change, you can safely ignore this email.</p>
      </div>
    </div>
  `
});

module.exports = {
  taskAssigned,
  taskApproved,
  taskRejected,
  taskSubmitted,
  slaWarning,
  passwordReset
};
