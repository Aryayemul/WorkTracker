ALTER TABLE tasks
DROP CONSTRAINT IF EXISTS tasks_question_type_check;

ALTER TABLE tasks
ADD CONSTRAINT tasks_question_type_check CHECK (question_type IN (
  'MCQ',
  'True-False',
  'Fill in the blank',
  'Multiple Select',
  'Code based MCQs',
  'Concept based MCQs',
  'Senario based MCQs'
));
