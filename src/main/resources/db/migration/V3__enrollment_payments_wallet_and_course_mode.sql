-- Everything the screens still had to fake, as real rows.
--
-- One migration, added on top of V2: enrollment state, payments, withdrawals,
-- saved cards, and a course delivery mode. All of it is written by the app and
-- read back by the dashboards, so no tile shows a number nobody can explain.

-- ---------------------------------------------------------------- course mode
-- ONLINE or OFFLINE. Existing rows default to ONLINE so the tile counts them.
ALTER TABLE course ADD COLUMN mode VARCHAR(20) DEFAULT 'ONLINE';

-- ---------------------------------------------------------------- enrollment
-- course_student only says "linked"; this says when and how far.
CREATE TABLE enrollment (
    enrollment_id INTEGER AUTO_INCREMENT PRIMARY KEY,
    student_id    INTEGER NOT NULL,
    course_id     INTEGER NOT NULL,
    enrolled_at   DATETIME(6) NOT NULL,
    completed_at  DATETIME(6),
    progress      INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT uk_enrollment_student_course UNIQUE (student_id, course_id),
    CONSTRAINT fk_enrollment_student FOREIGN KEY (student_id) REFERENCES student (student_id) ON DELETE CASCADE,
    CONSTRAINT fk_enrollment_course FOREIGN KEY (course_id) REFERENCES course (course_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------- payments
-- One row per completed checkout. amount is what was actually charged.
CREATE TABLE payment (
    payment_id    INTEGER AUTO_INCREMENT PRIMARY KEY,
    student_id    INTEGER,
    course_id     INTEGER,
    teacher_id    INTEGER,
    amount        FLOAT NOT NULL,
    currency      VARCHAR(8) NOT NULL DEFAULT 'EGP',
    status        VARCHAR(20) NOT NULL DEFAULT 'SUCCEEDED',
    stripe_intent VARCHAR(255),
    created_at    DATETIME(6) NOT NULL,
    INDEX idx_payment_teacher (teacher_id, created_at),
    CONSTRAINT fk_payment_course FOREIGN KEY (course_id) REFERENCES course (course_id) ON DELETE SET NULL
);

-- ---------------------------------------------------------------- withdrawals
CREATE TABLE withdrawal (
    withdrawal_id INTEGER AUTO_INCREMENT PRIMARY KEY,
    teacher_id    INTEGER NOT NULL,
    amount        FLOAT NOT NULL,
    status        VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    method        VARCHAR(40) NOT NULL DEFAULT 'CARD',
    requested_at  DATETIME(6) NOT NULL,
    processed_at  DATETIME(6),
    INDEX idx_withdrawal_teacher (teacher_id, requested_at)
);

-- ---------------------------------------------------------------- saved cards
-- Never a card number: brand, last four and expiry are all that is kept.
CREATE TABLE saved_card (
    card_id    INTEGER AUTO_INCREMENT PRIMARY KEY,
    owner_role VARCHAR(20) NOT NULL,
    owner_id   INTEGER NOT NULL,
    brand      VARCHAR(20) NOT NULL,
    last4      VARCHAR(4) NOT NULL,
    exp_month  INTEGER NOT NULL,
    exp_year   INTEGER NOT NULL,
    holder     VARCHAR(120),
    is_default INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL,
    INDEX idx_saved_card_owner (owner_role, owner_id)
);
