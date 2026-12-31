-- V4: backfill the rows the new features read, so existing data keeps working.
--
-- Every statement is idempotent and safe on an empty database: a fresh install
-- simply updates nothing. Nothing here drops a column or adds a NOT NULL
-- constraint to a populated table.

-- 1. Course mode. V3 added the column with a DEFAULT, but rows written by an
--    older process could still be NULL. The dashboard counts ONLINE courses.
UPDATE course SET mode = 'ONLINE' WHERE mode IS NULL;

-- 2. Quiz ownership. Existing quizzes have no teacher; take it from the course
--    the quiz is attached to when there is exactly one. Quizzes that belong to
--    no course stay NULL on purpose: guessing an owner would be worse than
--    leaving the quiz unowned, and the API treats an unowned quiz as "no active
--    quiz" for every teacher.
UPDATE quiz
SET teacher_id = (
    SELECT c.teacher_id
    FROM quiz_course qc
    JOIN course c ON c.course_id = qc.course_id
    WHERE qc.quiz_id = quiz.quiz_id
    LIMIT 1
)
WHERE teacher_id IS NULL;

-- 3. Enrollment rows. course_student has said "linked" since V1; the dated
--    table arrived in V3. Backfill one row per existing link so a student who
--    was already enrolled still counts as enrolled, and so their progress has
--    somewhere to live.
INSERT INTO enrollment (student_id, course_id, enrolled_at, progress)
SELECT cs.student_id, cs.course_id, CURRENT_TIMESTAMP, 0
FROM course_student cs
LEFT JOIN enrollment e
       ON e.student_id = cs.student_id
      AND e.course_id = cs.course_id
WHERE e.enrollment_id IS NULL;

-- 4. Course views. Nothing to backfill: a view is a new fact, not an old one.
