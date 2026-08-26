ALTER TABLE tasks
DROP CONSTRAINT IF EXISTS tasks_question_type_check;

ALTER TABLE tasks
ALTER COLUMN question_type TYPE VARCHAR(50)[]
USING CASE
  WHEN question_type IS NULL THEN ARRAY['MCQ']::VARCHAR(50)[]
  ELSE ARRAY[question_type]::VARCHAR(50)[]
END;

ALTER TABLE tasks
ALTER COLUMN question_type SET NOT NULL;

ALTER TABLE tasks
ADD CONSTRAINT tasks_question_type_check CHECK (
  cardinality(question_type) > 0 AND
  question_type <@ ARRAY[
    'MCQ',
    'True-False',
    'Fill in the blank',
    'Multiple Select',
    'Code based MCQs',
    'Concept based MCQs',
    'Senario based MCQs'
  ]::VARCHAR(50)[]
);
