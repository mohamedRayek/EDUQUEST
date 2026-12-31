-- Messaging and course views.
--
-- Both tables are new in this change; the JPA entities Message and CourseView
-- map onto them one-to-one (spring.jpa.hibernate.ddl-auto=validate checks it).
--
-- message is deliberately not linked by foreign keys: sender and recipient can
-- be a student or a teacher, so the row carries the role next to the id. Ids
-- from the two tables can collide, which is why role is part of every key.

CREATE TABLE message (
    message_id     INTEGER AUTO_INCREMENT PRIMARY KEY,
    sender_id      INTEGER NOT NULL,
    sender_role    VARCHAR(20) NOT NULL,
    recipient_id   INTEGER NOT NULL,
    recipient_role VARCHAR(20) NOT NULL,
    body           VARCHAR(4000) NOT NULL,
    created_at     DATETIME(6) NOT NULL,
    read_at        DATETIME(6),
    INDEX idx_message_sender (sender_role, sender_id),
    INDEX idx_message_recipient (recipient_role, recipient_id)
);

-- One row per course page view; the instructor dashboard's Profile View chart
-- reads it back grouped by day.
CREATE TABLE course_view (
    view_id    INTEGER AUTO_INCREMENT PRIMARY KEY,
    course_id  INTEGER NOT NULL,
    student_id INTEGER,
    viewed_at  DATETIME(6) NOT NULL,
    INDEX idx_course_view_course (course_id, viewed_at),
    CONSTRAINT fk_course_view_course FOREIGN KEY (course_id) REFERENCES course (course_id) ON DELETE CASCADE
);
