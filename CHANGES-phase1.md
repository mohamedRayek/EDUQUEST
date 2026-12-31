# EDUQUEST phase 1 — the 29 findings

Reviewed commit: `da868c6` ("refactored"). HEAD is the **same commit**, so all 29
were still present at HEAD — nothing had been fixed in the meantime. Every item
below was re-checked against the code before changing it.

Build: `.\mvnw.cmd -DskipTests package` → **BUILD SUCCESS**, jar
`target\platform-0.0.1-SNAPSHOT.jar` (120 MB; the old dependency set pulled
~886 MB of JavaCV natives alone).
springdoc bumped `2.3.0` → `2.8.9`: 2.3.0 throws `NoSuchMethodError: ControllerAdviceBean.<init>` on Spring 6.2 as soon as the app has a `@RestControllerAdvice`, which made `/v3/api-docs` return 500. Verified by booting the app and fetching it.
Tests: `.\mvnw.cmd test` → **4 tests, 0 failures** (in-memory H2, real Flyway
migrations, Hibernate `validate` against them). No MySQL needed.

## Security and access

| # | Status | Where | Change |
| --- | --- | --- | --- |
| 1 | fixed + your step | `application.properties` | Stripe keys read from `STRIPE_SECRET_KEY` / `STRIPE_PUBLISHABLE_KEY`. Committed values gone. **You roll the key and purge history.** |
| 2 | fixed + your step | `application.properties`, README | DB URL/user/password from `DB_URL` / `DB_USERNAME` / `DB_PASSWORD`; dedicated `eduquest` user documented. **You change the root password.** |
| 3 | fixed | `JwtGenerator.java`, `application-dev.properties` | Placeholder replaced. Secret is validated at startup (must decode as Base64 and be ≥64 bytes) with an actionable error. Dev profile ships a throw-away secret so a fresh clone can log in; prod requires `JWT_SECRET`. |
| 4 | fixed | `SecurityConfig.java` | `POST /auth/login` and `/auth/register/**` are `permitAll`, above the role rules. |
| 5 | fixed | `SecurityConfig.java` | `GET /quizzes/**` → any role; `POST /quizzes/submit` → any role; all other `/quizzes/**` → TEACHER/ADMIN. |
| 6 | fixed | `QuizController.java`, new `QuestionDTO` | `GET /quizzes/questions` returns a DTO with no `rightChoice`. |
| 7 | fixed | `CourseController.java`, `RatingService.java` | `studentId` request param removed: the id comes from the token, route is STUDENT-only, and the service checks enrolment. |
| 8 | fixed | `PaymentController.java` | Amount is `course.getPrice() * 100` from the DB; `amount`/`currency`/`studentId` in the body are ignored. |
| 9 | fixed | `FileUploadUtil.java` | Extension whitelist per kind (video/image/document), server-generated UUID name, path normalised and confined to the upload dir, HTML/SVG/JS content types refused. |
| 10 | fixed | `AuthController.java`, new `Student/TeacherRegistrationRequest` | `@Valid` DTOs; `role`, `cardNumber`, `rate` are no longer settable; name/email/phone/level validated. |
| 11 | fixed | `LoginAttemptService`, `TokenBlacklistService`, `AuthController` | 5 failures / 15 min per email+IP → 429; token lifetime 1 h (`JWT_EXPIRATION_MS`); new `POST /auth/logout` revokes the token id; Spring Security logging back to INFO. |

## Broken as committed

| # | Status | Where | Change |
| --- | --- | --- | --- |
| 12 | fixed | `db/migration/V1__create_users_table.sql` | **Root cause was worse than reported:** the file was named `V1_create_users_table.sql` (one underscore), so Flyway ignored it and logged "No migrations found" — it never ran. Renamed to `V1__…`. Content rewritten to match the entities exactly: `course.level`, `course.duration`, `expiration_time` as `TIME`, `rating_distribution → course(course_id)`, plus the missing `video`, `image`, `file`, `schedule`, `quiz_course` tables. |
| 13 | fixed | `application.properties` | `ddl-auto=validate` (env-overridable). Verified: Hibernate's generated MySQL DDL and the migration now agree column-for-column. |
| 14 | fixed | `RatingService.java` | The student is loaded and set, so `student_id` is populated. |
| 15 | fixed | `CourseDTOMapper.java` | Null collections become empty lists. |
| 16 | fixed | `CourseController.java`, `CourseRepository` | No cast of a possibly-anonymous principal; the "not my course" filter only applies when the caller really is a TEACHER (admins no longer use their own id as a teacher id). |
| 17 | fixed | new `WebConfig.java` | Resource handler maps `/uploads/**` to `file.upload-dir`. |
| 18 | fixed | `PaymentController`, new `EnrollmentService` | `/payments/webhook` is public (Stripe has no JWT); webhook secret from env; `payment_intent.succeeded` now enrols the student, idempotently (Stripe retries). |
| 19 | fixed | `QuizService.java` | Active quiz = newest row in the DB (`findTopByOrderByIdDesc`), no singleton field; `createNewQuiz` reuses the subject's question bank instead of inserting a new one each call. |
| 20 | fixed | `GlobalExceptionHandler.java` | 400/403/404/409/413/500 with a JSON body, field-level validation messages, no stack traces. |
| 21 | fixed | all entities | `@Data` → `@Getter/@Setter`; back-references marked `@JsonIgnore`. |
| 22 | fixed | `Question.java`, `QuizController.java` | `Character rightChoice`, column nullable; a question without a key is skipped when grading instead of scoring everyone wrong. |

## Running and sharing the repo

| # | Status | Where | Change |
| --- | --- | --- | --- |
| 23 | partly (yours) | `.gitignore` | `uploads/` ignored. **`git rm -r --cached uploads` and `git filter-repo` are yours** (no history rewriting from me). |
| 24 | fixed | — | 9 `*.java~` backups deleted (incl. `RelatedCourseRepository.java~`). |
| 25 | fixed | `README.md`, `.env.example`, `docker-compose.yml`, `src/test/**` | README written, `.env.example`, MySQL compose file; the 0-byte test is now a real MockMvc test, the context test runs on H2 with the real migrations. |
| 26 | fixed | `application*.properties`, `pom.xml` | `dev` (default) and `prod` profiles; port/db/logging from env; devtools moved to a `-Pdev` Maven profile so it never ships. |
| 27 | fixed | `pom.xml` | Thymeleaf and `thymeleaf-extras-springsecurity6` removed (no templates); `javacv-platform` (~886 MB) replaced by `jave-core` + win64/linux64 natives (video duration is all it was used for). |
| 28 | fixed | `SecurityConfig.java` | CORS bean driven by `CORS_ALLOWED_ORIGINS`. |
| 29 | fixed | `PlatformApplication.java` | Key-printing code removed. |

## Found at HEAD, not in the review

1. **`@Valid` did nothing.** There was no validation implementation on the classpath (the annotations only arrived by accident through JavaCV). Added `spring-boot-starter-validation`.
2. **Password hashes and card numbers were serialised.** `Course.students`, `Course.teacher`, `Rating.student`, `Quiz.students` all expose the entity. `password` and `card_number` are now write-only in JSON.
3. **Bidirectional entities could recurse forever** (`Teacher.courses → Course.teacher → …`) on `/courses/search`, `POST /courses` and `PUT /courses/{id}`. Back-references are now `@JsonIgnore`.
4. **`GET /question-banks/subject/{subject}` leaked the answer key too**, same as item 6. It returns `QuestionBankDTO` now.
5. **`Quiz.course` mapped `quiz_course` with the columns swapped and as a second owner** of a table `Course.quizzes` already owned. It is `mappedBy` now.
6. **`QuestionBank` mapped two `List<Question>` fields to the same `mappedBy`.** The bogus one is gone.
7. **Email was unique per table, not globally**, so `CustomUserDetailsService` could resolve an email to the wrong role. Registration now rejects an email that exists in any of the three tables, and stores it lower-cased.
8. The `CompromisedPasswordChecker` (HaveIBeenPwned) bean exists but is still not called on registration — it needs an outbound HTTPS call, so I left it off. Say the word and it goes in.
9. `open-in-view` is still on (default): controllers serialise entities, so turning it off would break lazy loading. Converting the remaining endpoints to DTOs is a good phase-3 item.

## What changed for the front end (phase 2)

Routes are unchanged except one addition. Response shapes changed where the
finding required it:

| Endpoint | Change |
| --- | --- |
| `GET /quizzes/questions` | **`rightChoice` is gone** (was leaking the answer key). |
| `GET /question-banks/subject/{subject}` | Questions are `{id, question, option1..4, subject, lessonName, course}` — no `rightChoice`. |
| `POST /courses/ratings/{courseId}/rate?stars=N` | **`studentId` param removed**; must be a STUDENT token. Extra params are ignored, so an old client still works once it sends a student token. |
| `POST /payments/create-intent` | Body only needs `{courseId}`. Response adds `amount` and `currency`; `clientSecret`/`paymentIntentId` unchanged. |
| `POST /auth/logout` | **New** (additive). |
| `POST /auth/register/student` | Body: `name, email, password, phone?, level?`. `role`/`cardNumber` are rejected-by-omission. |
| `POST /auth/register/teacher` | Body: `name, email, password, phone?, subject?, bio?`. |
| `GET /courses/search` | Same route; no longer 500s for visitors, and a teacher's own courses are excluded only for teachers. |
| Any 4xx/5xx | JSON `{status, message, timestamp}` instead of a bare 500. |
| Entity JSON | `password` and `card_number` never appear; several back-reference collections (`Teacher.courses`, `Student.courses`, `Course.ratings`, …) are no longer serialised. |

## Applying it

```powershell
# 1. Unzip the delivery over your checkout (G:\test_ERP or wherever EDUQUEST lives)
# 2. Delete the files that are gone (editor backups + the old migration name)
Remove-Item -Recurse -Force .\src\main\java\com\platform\platform\**\*.java~ -ErrorAction SilentlyContinue
Remove-Item .\src\main\resources\db\migration\V1_create_users_table.sql
Remove-Item .\src\main\java\com\platform\platform\entity\dto\RatingRequest.java
git status                     # should be clean of *.java~ and the old V1 name

# 3. Local values (.env is already in the zip and is gitignored)
notepad .env                   # check DB_PASSWORD; JWT_SECRET is already generated

# 4. Build and run
.\mvnw.cmd test
.\mvnw.cmd -DskipTests package
.\mvnw.cmd spring-boot:run
```

Existing database: Flyway has it baselined at V1 (`baseline-on-migrate=true`), so
the corrected V1 will not run there — it only builds a *new* database. Your
current schema was created by Hibernate and still matches the entities, so
`validate` passes. If you want a clean slate instead:
`DROP DATABASE e_platform;` and start the app again (it rebuilds from V1).

## Yours to run later

1. **Rotate the Stripe keys** (they are in the git history). Dashboard → API keys
   → roll; put the new values in `.env`; update the webhook signing secret.
2. **Change the MySQL password**: create the `eduquest` user, then
   `ALTER USER 'root'@'localhost' IDENTIFIED BY '…';` and update `.env`.
3. **Purge the committed blobs** (~31 MB, 11 files):

   ```powershell
   git rm -r --cached uploads
   git commit -m "stop tracking uploads"
   # then, in a fresh clone, with git-filter-repo installed:
   git filter-repo --path uploads --invert-paths
   git push --force-with-lease
   ```

   Everyone with a clone must re-clone afterwards. Force-push rewrites history:
   your call, not mine.
