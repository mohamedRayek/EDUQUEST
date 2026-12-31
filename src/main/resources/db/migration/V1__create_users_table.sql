-- EDUQUEST baseline schema.
--
-- Flyway owns the schema; spring.jpa.hibernate.ddl-auto=validate checks the JPA
-- entities against it. Every column below mirrors the entity mapping exactly
-- (same SQL type, same nullability), so a fresh database and a database that
-- Hibernate once created both validate cleanly.
--
-- Note the double underscore in this filename. Flyway ignores V1_something.sql
-- (one underscore) without failing, which is why the original migration never
-- ran at all. spring.flyway.validate-migration-naming=true makes that loud.

-- ---------------------------------------------------------------- accounts
CREATE TABLE admin (
    admin_id    INTEGER AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(255),
    email       VARCHAR(255),
    password    VARCHAR(255),
    phone       VARCHAR(255),
    card_number VARCHAR(255),
    role        VARCHAR(255),
    CONSTRAINT uk_admin_email UNIQUE (email)
);

CREATE TABLE teacher (
    teacher_id  INTEGER AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(255),
    email       VARCHAR(255),
    password    VARCHAR(255),
    phone       VARCHAR(255),
    card_number VARCHAR(255),
    subject     VARCHAR(255),
    bio         VARCHAR(1000),
    rate        FLOAT,
    role        VARCHAR(255),
    CONSTRAINT uk_teacher_email UNIQUE (email)
);

CREATE TABLE student (
    student_id  INTEGER AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(255),
    email       VARCHAR(255),
    password    VARCHAR(255),
    phone       VARCHAR(255),
    card_number VARCHAR(255),
    level       INTEGER,
    role        VARCHAR(255),
    CONSTRAINT uk_student_email UNIQUE (email)
);

-- ---------------------------------------------------------------- quizzes
CREATE TABLE question_bank (
    question_bank_id INTEGER AUTO_INCREMENT PRIMARY KEY,
    subject          VARCHAR(255)
);

CREATE TABLE quiz (
    quiz_id          INTEGER AUTO_INCREMENT PRIMARY KEY,
    name             VARCHAR(255),
    subject          VARCHAR(255),
    time             TIME(6),
    teacher_id       INTEGER,
    question_bank_id INTEGER,
    CONSTRAINT fk_quiz_teacher FOREIGN KEY (teacher_id) REFERENCES teacher (teacher_id) ON DELETE SET NULL,
    CONSTRAINT fk_quiz_question_bank FOREIGN KEY (question_bank_id) REFERENCES question_bank (question_bank_id) ON DELETE SET NULL
);

CREATE TABLE question (
    question_id      INTEGER AUTO_INCREMENT PRIMARY KEY,
    question         VARCHAR(1000),
    choice_a         VARCHAR(1000),
    choice_b         VARCHAR(1000),
    choice_c         VARCHAR(1000),
    choice_d         VARCHAR(1000),
    -- Nullable on purpose: a question with no answer key is "ungraded" instead
    -- of scoring every student wrong (the old primitive char became '\u0000').
    right_choice     CHAR(1),
    subject          VARCHAR(255),
    course           VARCHAR(255),
    lesson_name      VARCHAR(255),
    question_bank_id INTEGER,
    quiz_id          INTEGER,
    CONSTRAINT fk_question_bank FOREIGN KEY (question_bank_id) REFERENCES question_bank (question_bank_id) ON DELETE CASCADE,
    CONSTRAINT fk_question_quiz FOREIGN KEY (quiz_id) REFERENCES quiz (quiz_id) ON DELETE CASCADE
);

CREATE TABLE quiz_student (
    quiz_id    INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    PRIMARY KEY (quiz_id, student_id),
    CONSTRAINT fk_qs_quiz FOREIGN KEY (quiz_id) REFERENCES quiz (quiz_id) ON DELETE CASCADE,
    CONSTRAINT fk_qs_student FOREIGN KEY (student_id) REFERENCES student (student_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------- courses
CREATE TABLE course (
    course_id       INTEGER AUTO_INCREMENT PRIMARY KEY,
    title           VARCHAR(255),
    sub_title       VARCHAR(255),
    subject         VARCHAR(255),
    description     VARCHAR(2000),
    price           FLOAT,
    discount        FLOAT,
    duration        DOUBLE,
    lesson_number   INTEGER,
    level           INTEGER,
    student_number  INTEGER,
    rate            FLOAT,
    expiration_time TIME(6),
    goals           VARCHAR(2000),
    requirements    VARCHAR(2000),
    includes        VARCHAR(2000),
    teacher_id      INTEGER,
    CONSTRAINT fk_course_teacher FOREIGN KEY (teacher_id) REFERENCES teacher (teacher_id) ON DELETE SET NULL
);

CREATE TABLE video (
    video_id    INTEGER AUTO_INCREMENT PRIMARY KEY,
    video_url   VARCHAR(255),
    video_title VARCHAR(255),
    duration    DOUBLE NOT NULL,
    course_id   INTEGER,
    CONSTRAINT fk_video_course FOREIGN KEY (course_id) REFERENCES course (course_id) ON DELETE CASCADE
);

CREATE TABLE image (
    image_id   INTEGER AUTO_INCREMENT PRIMARY KEY,
    image_url  VARCHAR(255),
    image_name VARCHAR(255),
    course_id  INTEGER,
    CONSTRAINT fk_image_course FOREIGN KEY (course_id) REFERENCES course (course_id) ON DELETE CASCADE
);

CREATE TABLE `file` (
    file_id   INTEGER AUTO_INCREMENT PRIMARY KEY,
    file_name VARCHAR(255),
    file_url  VARCHAR(255),
    course_id INTEGER,
    CONSTRAINT fk_file_course FOREIGN KEY (course_id) REFERENCES course (course_id) ON DELETE CASCADE
);

CREATE TABLE schedule (
    schedule_id   INTEGER AUTO_INCREMENT PRIMARY KEY,
    schedule_date VARCHAR(255),
    start_time    VARCHAR(255),
    end_time      VARCHAR(255),
    course_id     INTEGER,
    video_id      INTEGER,
    image_id      INTEGER,
    file_id       INTEGER,
    CONSTRAINT fk_schedule_course FOREIGN KEY (course_id) REFERENCES course (course_id) ON DELETE CASCADE,
    CONSTRAINT fk_schedule_video FOREIGN KEY (video_id) REFERENCES video (video_id) ON DELETE CASCADE,
    CONSTRAINT fk_schedule_image FOREIGN KEY (image_id) REFERENCES image (image_id) ON DELETE CASCADE,
    CONSTRAINT fk_schedule_file FOREIGN KEY (file_id) REFERENCES `file` (file_id) ON DELETE CASCADE
);

CREATE TABLE course_student (
    course_id  INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    PRIMARY KEY (course_id, student_id),
    CONSTRAINT fk_cs_student FOREIGN KEY (student_id) REFERENCES student (student_id) ON DELETE CASCADE,
    CONSTRAINT fk_cs_course FOREIGN KEY (course_id) REFERENCES course (course_id) ON DELETE CASCADE
);

CREATE TABLE quiz_course (
    course_id INTEGER NOT NULL,
    quiz_id   INTEGER NOT NULL,
    PRIMARY KEY (course_id, quiz_id),
    CONSTRAINT fk_qc_course FOREIGN KEY (course_id) REFERENCES course (course_id) ON DELETE CASCADE,
    CONSTRAINT fk_qc_quiz FOREIGN KEY (quiz_id) REFERENCES quiz (quiz_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------- ratings
CREATE TABLE rating_distribution (
    id          INTEGER AUTO_INCREMENT PRIMARY KEY,
    one_stars   INTEGER DEFAULT 0,
    two_stars   INTEGER DEFAULT 0,
    three_stars INTEGER DEFAULT 0,
    four_stars  INTEGER DEFAULT 0,
    five_stars  INTEGER DEFAULT 0,
    course_id   INTEGER,
    CONSTRAINT uk_rating_distribution_course UNIQUE (course_id),
    CONSTRAINT fk_rd_course FOREIGN KEY (course_id) REFERENCES course (course_id) ON DELETE CASCADE
);

CREATE TABLE rating (
    id         INTEGER AUTO_INCREMENT PRIMARY KEY,
    stars      INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    course_id  INTEGER NOT NULL,
    created_at DATETIME(6),
    CONSTRAINT uk_rating_student_course UNIQUE (student_id, course_id),
    CONSTRAINT ck_rating_stars CHECK (stars BETWEEN 1 AND 5),
    CONSTRAINT fk_rating_student FOREIGN KEY (student_id) REFERENCES student (student_id) ON DELETE CASCADE,
    CONSTRAINT fk_rating_course FOREIGN KEY (course_id) REFERENCES course (course_id) ON DELETE CASCADE
);
