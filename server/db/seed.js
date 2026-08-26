require('dotenv').config();
const pool = require('./pool');
const bcrypt = require('bcryptjs');

const seed = async () => {
  console.log('🌱 Seeding database...');

  try {

    // ── Clear existing data ──────────────────────────
    await pool.query(`
      DELETE FROM notifications;
      DELETE FROM reviews;
      DELETE FROM submissions;
      DELETE FROM tasks;
      DELETE FROM users;
    `);
    console.log('✅ Cleared existing data');

    // ── Users ────────────────────────────────────────
    const hash = await bcrypt.hash('Test@1234', 10);

    const users = await pool.query(`
      INSERT INTO users (name, email, password_hash, role, is_active) VALUES
        ('Super Admin',    'superadmin@qtrack.com',  $1, 'superadmin', true),
        ('Arya Sharma',    'admin1@qtrack.com',      $1, 'admin',      true),
        ('Priya Mehta',    'admin2@qtrack.com',      $1, 'admin',      true),
        ('Rahul Admin',    'admin3@qtrack.com',      $1, 'admin',      true),
        ('Sneha Patil',    'sneha@qtrack.com',       $1, 'member',     true),
        ('Rahul Mehra',    'rahul@qtrack.com',       $1, 'member',     true),
        ('Pooja Iyer',     'pooja@qtrack.com',       $1, 'member',     true),
        ('Aditya Shah',    'aditya@qtrack.com',      $1, 'member',     true),
        ('Kavya Nair',     'kavya@qtrack.com',       $1, 'member',     true),
        ('Rohan Desai',    'rohan@qtrack.com',       $1, 'member',     true),
        ('Ananya Singh',   'ananya@qtrack.com',      $1, 'member',     true),
        ('Vikram Joshi',   'vikram@qtrack.com',      $1, 'member',     true)
      RETURNING id, name, role
    `, [hash]);

    const superadmin = users.rows.find(u => u.role === 'superadmin');
    const admins = users.rows.filter(u => u.role === 'admin');
    const members = users.rows.filter(u => u.role === 'member');

    console.log(`✅ Created ${users.rows.length} users`);

    // ── Tasks ─────────────────────────────────────────
    const taskTemplates = [
      { task_name: 'Data Warehouse MCQ Set 1',     client_name: 'Infosys',    question_count: 15, question_type: ['MCQ'], days_ago: 25, eta_days: 5,  status: 'approved' },
      { task_name: 'PySpark Fundamentals',          client_name: 'TCS',        question_count: 20, question_type: ['MCQ'], days_ago: 22, eta_days: 8,  status: 'approved' },
      { task_name: 'SQL Advanced Queries',          client_name: 'Wipro',      question_count: 10, question_type: ['MCQ'], days_ago: 20, eta_days: 6,  status: 'approved' },
      { task_name: 'Python OOP Concepts',           client_name: 'Infosys',    question_count: 25, question_type: ['MCQ'], days_ago: 18, eta_days: 4,  status: 'approved' },
      { task_name: 'Machine Learning Basics',       client_name: 'Accenture',  question_count: 15, question_type: ['MCQ'], days_ago: 15, eta_days: 3,  status: 'approved' },
      { task_name: 'React JS Components',           client_name: 'HCL',        question_count: 20, question_type: ['MCQ'], days_ago: 14, eta_days: 5,  status: 'approved' },
      { task_name: 'Docker & Kubernetes',           client_name: 'TCS',        question_count: 12, question_type: ['MCQ'], days_ago: 12, eta_days: 4,  status: 'approved' },
      { task_name: 'AWS Cloud Fundamentals',        client_name: 'Cognizant',  question_count: 18, question_type: ['MCQ'], days_ago: 10, eta_days: 6,  status: 'approved' },
      { task_name: 'Data Structures Set 1',         client_name: 'Infosys',    question_count: 20, question_type: ['MCQ'], days_ago: 10, eta_days: 3,  status: 'changes_needed' },
      { task_name: 'Oracle DB Administration',      client_name: 'Wipro',      question_count: 15, question_type: ['MCQ'], days_ago: 8,  eta_days: 4,  status: 'under_review' },
      { task_name: 'Tableau Dashboard Design',      client_name: 'Accenture',  question_count: 10, question_type: ['MCQ'], days_ago: 7,  eta_days: 5,  status: 'under_review' },
      { task_name: 'Java Spring Boot',              client_name: 'TCS',        question_count: 25, question_type: ['MCQ'], days_ago: 6,  eta_days: 6,  status: 'under_review' },
      { task_name: 'ETL Pipeline Design',           client_name: 'HCL',        question_count: 12, question_type: ['MCQ'], days_ago: 5,  eta_days: 7,  status: 'inprogress' },
      { task_name: 'Power BI Analytics',            client_name: 'Cognizant',  question_count: 15, question_type: ['MCQ'], days_ago: 5,  eta_days: 8,  status: 'inprogress' },
      { task_name: 'Microservices Architecture',    client_name: 'Infosys',    question_count: 20, question_type: ['MCQ'], days_ago: 4,  eta_days: 9,  status: 'inprogress' },
      { task_name: 'Agile & Scrum Practices',       client_name: 'Wipro',      question_count: 10, question_type: ['MCQ'], days_ago: 4,  eta_days: 10, status: 'pending' },
      { task_name: 'Cyber Security Basics',         client_name: 'Accenture',  question_count: 15, question_type: ['MCQ'], days_ago: 3,  eta_days: 7,  status: 'pending' },
      { task_name: 'Angular Framework',             client_name: 'TCS',        question_count: 18, question_type: ['MCQ'], days_ago: 3,  eta_days: 8,  status: 'pending' },
      { task_name: 'Data Warehouse MCQ Set 2',      client_name: 'Infosys',    question_count: 15, question_type: ['MCQ'], days_ago: 2,  eta_days: 12, status: 'pending' },
      { task_name: 'Node.js REST APIs',             client_name: 'HCL',        question_count: 20, question_type: ['MCQ'], days_ago: 2,  eta_days: 11, status: 'pending' },
      { task_name: 'DevOps CI/CD Pipeline',         client_name: 'Cognizant',  question_count: 12, question_type: ['MCQ'], days_ago: 1,  eta_days: 14, status: 'pending' },
      { task_name: 'MongoDB Aggregation',           client_name: 'Wipro',      question_count: 10, question_type: ['MCQ'], days_ago: 1,  eta_days: 13, status: 'pending' },
      { task_name: 'Kafka Streaming',               client_name: 'Accenture',  question_count: 15, question_type: ['MCQ'], days_ago: 1,  eta_days: 15, status: 'pending' },
      { task_name: 'Spark SQL Optimization',        client_name: 'TCS',        question_count: 20, question_type: ['MCQ'], days_ago: 30, eta_days: -5, status: 'approved' },
      { task_name: 'Linux Administration',          client_name: 'Infosys',    question_count: 12, question_type: ['MCQ'], days_ago: 28, eta_days: -3, status: 'approved' },
      { task_name: 'Network Security',              client_name: 'HCL',        question_count: 15, question_type: ['MCQ'], days_ago: 26, eta_days: -2, status: 'changes_needed' },
      { task_name: 'Hadoop Ecosystem',              client_name: 'Cognizant',  question_count: 18, question_type: ['MCQ'], days_ago: 24, eta_days: -4, status: 'approved' },
      { task_name: 'Selenium Testing',              client_name: 'Wipro',      question_count: 10, question_type: ['MCQ'], days_ago: 23, eta_days: -1, status: 'under_review' },
      { task_name: 'Azure DevOps',                  client_name: 'Accenture',  question_count: 15, question_type: ['MCQ'], days_ago: 21, eta_days: -3, status: 'approved' },
      { task_name: 'Terraform IaC',                 client_name: 'TCS',        question_count: 12, question_type: ['MCQ'], days_ago: 19, eta_days: 2,  status: 'inprogress' },
    ];

    const taskIds = [];
    for (let i = 0; i < taskTemplates.length; i++) {
      const t = taskTemplates[i];
      const admin = admins[i % admins.length];
      const member = members[i % members.length];

      const createdAt = new Date();
      createdAt.setDate(createdAt.getDate() - t.days_ago);

      const eta = new Date(createdAt);
      eta.setDate(eta.getDate() + t.days_ago + t.eta_days);

      const sla_days = Math.ceil((eta - createdAt) / (1000 * 60 * 60 * 24));
      const priority = sla_days <= 2 ? 'high' : sla_days <= 5 ? 'medium' : 'low';

      const updatedAt = t.status === 'approved'
        ? new Date(eta.getTime() - Math.random() * 2 * 24 * 60 * 60 * 1000)
        : new Date();

      const task = await pool.query(`
        INSERT INTO tasks (
          assigned_by, assigned_to, task_name, client_name,
          question_type, question_count, priority, status,
          eta, sla_days, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        RETURNING id
      `, [
        admin.id, member.id, t.task_name, t.client_name,
        t.question_type, t.question_count, priority, t.status,
        eta.toISOString(), sla_days,
        createdAt.toISOString(), updatedAt.toISOString()
      ]);

      taskIds.push({ id: task.rows[0].id, ...t, admin_id: admin.id, member_id: member.id, eta, createdAt });
    }

    console.log(`✅ Created ${taskIds.length} tasks`);

    // ── Submissions ───────────────────────────────────
    let submissionCount = 0;
    const submissionIds = [];

    for (const task of taskIds) {
      if (['approved', 'under_review', 'changes_needed'].includes(task.status)) {

        // Round 1 submission
        const sub1Date = new Date(task.createdAt);
        sub1Date.setDate(sub1Date.getDate() + Math.ceil(task.days_ago * 0.6));

        const sub1 = await pool.query(`
          INSERT INTO submissions (task_id, member_id, file_path, file_name, note, round_number, submitted_at)
          VALUES ($1,$2,$3,$4,$5,1,$6)
          RETURNING id
        `, [
          task.id, task.member_id,
          `https://res.cloudinary.com/demo/raw/upload/sample.xlsx`,
          `${task.task_name.replace(/\s/g, '_')}_Round1.xlsx`,
          'First submission, please review.',
          sub1Date.toISOString()
        ]);

        submissionIds.push({ id: sub1.rows[0].id, task_id: task.id, round: 1, task });
        submissionCount++;

        // If changes_needed or approved → add round 2
        if (task.status === 'approved' || task.status === 'changes_needed') {
          const sub2Date = new Date(sub1Date);
          sub2Date.setDate(sub2Date.getDate() + 2);

          const sub2 = await pool.query(`
            INSERT INTO submissions (task_id, member_id, file_path, file_name, note, round_number, submitted_at)
            VALUES ($1,$2,$3,$4,$5,2,$6)
            RETURNING id
          `, [
            task.id, task.member_id,
            `https://res.cloudinary.com/demo/raw/upload/sample.xlsx`,
            `${task.task_name.replace(/\s/g, '_')}_Round2.xlsx`,
            'Fixed the issues mentioned. Please review again.',
            sub2Date.toISOString()
          ]);

          submissionIds.push({ id: sub2.rows[0].id, task_id: task.id, round: 2, task });
          submissionCount++;
        }
      }
    }

    console.log(`✅ Created ${submissionCount} submissions`);

    // ── Reviews ───────────────────────────────────────
    let reviewCount = 0;

    for (const sub of submissionIds) {
      const task = sub.task;

      if (sub.round === 1 && ['approved', 'changes_needed'].includes(task.status)) {
        // Round 1 → always rejected with feedback
        await pool.query(`
          INSERT INTO reviews (submission_id, reviewed_by, result, approved_count, feedback, reviewed_at)
          VALUES ($1,$2,'rejected',$3,$4,$5)
        `, [
          sub.id, sub.task.admin_id,
          Math.floor(task.question_count * 0.6),
          'Q3 and Q7 have ambiguous stems. Please ensure each question has exactly one correct answer. Also check word count for Q11 and Q12.',
          new Date(new Date().setDate(new Date().getDate() - Math.floor(task.days_ago * 0.3))).toISOString()
        ]);
        reviewCount++;
      }

      if (sub.round === 2 && task.status === 'approved') {
        // Round 2 → approved
        await pool.query(`
          INSERT INTO reviews (submission_id, reviewed_by, result, approved_count, feedback, reviewed_at)
          VALUES ($1,$2,'approved',$3,$4,$5)
        `, [
          sub.id, sub.task.admin_id,
          task.question_count,
          'All issues resolved. Great work!',
          new Date(new Date().setDate(new Date().getDate() - Math.floor(task.days_ago * 0.1))).toISOString()
        ]);
        reviewCount++;
      }

      if (sub.round === 1 && task.status === 'under_review') {
        // Under review → no review yet
      }
    }

    console.log(`✅ Created ${reviewCount} reviews`);

    // ── Notifications ─────────────────────────────────
    let notifCount = 0;

    for (const task of taskIds.slice(0, 15)) {
      // Task assigned notification
      await pool.query(`
        INSERT INTO notifications (user_id, type, message, task_id, is_read, created_at)
        VALUES ($1, 'task_assigned', $2, $3, $4, $5)
      `, [
        task.member_id,
        `New task assigned: ${task.task_name} | Client: ${task.client_name} | ${task.question_count} questions | Due: ${new Date(task.eta).toDateString()}`,
        task.id,
        task.days_ago > 10,
        task.createdAt.toISOString()
      ]);
      notifCount++;

      // Approval/rejection notifications
      if (task.status === 'approved') {
        await pool.query(`
          INSERT INTO notifications (user_id, type, message, task_id, is_read, created_at)
          VALUES ($1, 'task_approved', $2, $3, true, $4)
        `, [
          task.member_id,
          `Your submission for "${task.task_name}" has been approved! Great work!`,
          task.id,
          new Date().toISOString()
        ]);
        notifCount++;
      }

      if (task.status === 'changes_needed') {
        await pool.query(`
          INSERT INTO notifications (user_id, type, message, task_id, is_read, created_at)
          VALUES ($1, 'task_rejected', $2, $3, false, $4)
        `, [
          task.member_id,
          `Changes needed for "${task.task_name}": Please fix Q3, Q7 and recheck word count.`,
          task.id,
          new Date().toISOString()
        ]);
        notifCount++;
      }
    }

    console.log(`✅ Created ${notifCount} notifications`);

    console.log('\n🎉 Seed complete! Login credentials:');
    console.log('─────────────────────────────────────');
    console.log('Super Admin → superadmin@qtrack.com / Test@1234');
    console.log('Admin 1    → admin1@qtrack.com     / Test@1234');
    console.log('Admin 2    → admin2@qtrack.com     / Test@1234');
    console.log('Member 1   → sneha@qtrack.com      / Test@1234');
    console.log('Member 2   → rahul@qtrack.com      / Test@1234');
    console.log('Member 3   → pooja@qtrack.com      / Test@1234');
    console.log('(all passwords: Test@1234)');
    console.log('─────────────────────────────────────');

    process.exit(0);

  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
};

seed();