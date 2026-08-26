CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) CHECK (role IN ('superadmin','admin','member')) DEFAULT 'member',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE tasks (
  id SERIAL PRIMARY KEY,
  assigned_by INTEGER REFERENCES users(id),
  assigned_to INTEGER REFERENCES users(id),
  client_name VARCHAR(150),
  task_name VARCHAR(150) NOT NULL,
  description TEXT,
  question_type VARCHAR(50)[] NOT NULL CHECK (
    cardinality(question_type) > 0 AND
    question_type <@ ARRAY[
      'MCQ','True-False','Fill in the blank','Multiple Select',
      'Code based MCQs','Concept based MCQs','Senario based MCQs'
    ]::VARCHAR(50)[]
  ),
  question_count INTEGER NOT NULL,
  priority VARCHAR(20) CHECK (priority IN ('low','medium','high')) DEFAULT 'medium',
  status VARCHAR(30) CHECK (status IN (
    'pending','inprogress','submitted','under_review','approved','changes_needed'
  )) DEFAULT 'pending',
  eta TIMESTAMPTZ NOT NULL,
  sla_days INTEGER,
  sla_breached BOOLEAN DEFAULT FALSE,
  requirement_file TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE submissions (
  id SERIAL PRIMARY KEY,
  task_id INTEGER REFERENCES tasks(id),
  member_id INTEGER REFERENCES users(id),
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  note TEXT,
  round_number INTEGER DEFAULT 1,
  submitted_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE reviews (
  id SERIAL PRIMARY KEY,
  submission_id INTEGER REFERENCES submissions(id),
  reviewed_by INTEGER REFERENCES users(id),
  result VARCHAR(20) CHECK (result IN ('approved','rejected')),
  approved_count INTEGER DEFAULT 0,
  feedback TEXT,
  reviewed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  type VARCHAR(50) CHECK (type IN (
    'task_assigned','task_approved','task_rejected',
    'sla_warning','sla_breached','task_resubmitted'
  )),
  message TEXT,
  task_id INTEGER REFERENCES tasks(id),
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
