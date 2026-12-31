# EDUQUEST — backend

Spring Boot 3.4.3 / Java 21 / Maven API for the EDUQUEST platform: courses with
media, quizzes, ratings and Stripe checkout.

- **Database:** MySQL 8 (schema owned by Flyway migrations in `src/main/resources/db/migration`)
- **Auth:** JWT bearer tokens, roles `STUDENT` / `TEACHER` / `ADMIN`
- **Build output:** `target/platform-0.0.1-SNAPSHOT.jar`

## Requirements

| Tool | Version |
| --- | --- |
| JDK | 21 |
| MySQL | 8.0+ |
| Maven | comes with the project (`mvnw`) |

## Quick start (Windows / PowerShell)

```powershell
cd G:\test_ERP            # or wherever you keep EDUQUEST

# 1. Database and a dedicated user (no more root)
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS e_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p -e "CREATE USER IF NOT EXISTS 'eduquest'@'localhost' IDENTIFIED BY 'choose-a-strong-password';"
mysql -u root -p -e "GRANT ALL PRIVILEGES ON e_platform.* TO 'eduquest'@'localhost'; FLUSH PRIVILEGES;"

# 2. Local values (the .env file is gitignored and never committed)
Copy-Item .env.example .env
notepad .env              # set DB_USERNAME / DB_PASSWORD, and JWT_SECRET (below)

# 3. Run
.\mvnw.cmd spring-boot:run
```

The API comes up on <http://localhost:8092>. Swagger UI:
<http://localhost:8092/swagger-ui.html> (dev profile only).

If a `.env` file is present in the project root it is loaded automatically
(`spring.config.import` in `application.properties`), so nothing needs to be set
in the shell. Environment variables always win over `.env`.

### Generate a JWT secret

The token secret must be the Base64 form of at least 64 random bytes.

```powershell
[Convert]::ToBase64String((1..64 | ForEach-Object { Get-Random -Maximum 256 }))
```

```bash
openssl rand -base64 64
```

Put the result in `JWT_SECRET`. The app refuses to start without a usable
secret, and says so in the log instead of failing later at login.

### Build

```powershell
.\mvnw.cmd -DskipTests package
java -jar target\platform-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod
```

## Profiles

| Profile | When | What changes |
| --- | --- | --- |
| `dev` (default) | local | DEBUG app logging, Swagger on, throw-away JWT secret if `JWT_SECRET` is unset |
| `prod` | deployment | Swagger off, `ddl-auto=validate`, INFO logging, no built-in secret: `JWT_SECRET` is required |

```powershell
.\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=dev
.\mvnw.cmd -Pdev spring-boot:run        # same, plus hot reload (devtools)
```

## Configuration

Everything is an environment variable (or a line in `.env`). Nothing secret
lives in the repository.

| Variable | Default | Meaning |
| --- | --- | --- |
| `DB_URL` | `jdbc:mysql://localhost:3306/e_platform?...` | JDBC URL |
| `DB_USERNAME` | `eduquest` | database user |
| `DB_PASSWORD` | *(empty)* | database password |
| `JWT_SECRET` | *(dev default only)* | Base64, 64+ bytes |
| `JWT_EXPIRATION_MS` | `3600000` | token lifetime (1 hour) |
| `STRIPE_SECRET_KEY` | *(empty)* | checkout answers 503 until set |
| `STRIPE_PUBLISHABLE_KEY` | *(empty)* | for the front end |
| `STRIPE_WEBHOOK_SECRET` | *(empty)* | webhook answers 503 until set |
| `STRIPE_CURRENCY` | `EGP` | checkout currency |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000,http://localhost:5173,http://localhost:4200` | front-end origins |
| `SERVER_PORT` | `8092` | HTTP port |
| `UPLOAD_DIR` | `uploads/` | where uploaded media is stored |
| `LOGIN_MAX_ATTEMPTS` / `LOGIN_LOCK_MINUTES` | `5` / `15` | login throttling |
| `JPA_DDL_AUTO` | `validate` | Hibernate schema handling |
| `FLYWAY_ENABLED` | `true` | migrations on/off |
| `LOG_LEVEL_ROOT` / `LOG_LEVEL_APP` / `LOG_LEVEL_SECURITY` | `INFO` | logging |

## API

All routes are under the server root. `Authorization: Bearer <token>` on
anything that is not marked public.

| Method | Route | Access |
| --- | --- | --- |
| POST | `/auth/register/student` | public |
| POST | `/auth/register/teacher` | public |
| POST | `/auth/login` | public (throttled) |
| POST | `/auth/logout` | any logged-in user |
| GET | `/courses`, `/courses/{id}`, `/courses/search` | public |
| GET | `/courses/ratings/{courseId}/distribution` | public |
| POST/PUT/DELETE | `/courses/**` | TEACHER, ADMIN |
| POST | `/courses/ratings/{courseId}/rate?stars=1..5` | STUDENT (enrolled only) |
| GET | `/quizzes/active`, `/quizzes/questions` | STUDENT, TEACHER, ADMIN |
| POST | `/quizzes/submit` | STUDENT, TEACHER, ADMIN |
| POST/PUT/DELETE | `/quizzes/**` (authoring) | TEACHER, ADMIN |
| GET | `/question-banks/subject/{subject}` | logged in |
| POST | `/payments/create-intent` | STUDENT |
| POST | `/payments/webhook` | public (Stripe signature) |
| GET | `/uploads/**` | public |
| GET | `/swagger-ui.html`, `/v3/api-docs/**` | public (dev) |

`/auth/login` returns `{ accessToken, tokenType, role, userId }`.

### Creating a course

`POST /courses` is `multipart/form-data`, teacher or admin only. In Swagger UI:
Authorize with a teacher/admin token, then fill the form. In curl:

```bash
curl -X POST http://localhost:8092/courses \
  -H "Authorization: Bearer $TOKEN" \
  -F "title=Algebra" \
  -F "subTitle=Introduction" \
  -F "description=First-year algebra" \
  -F "price=250" \
  -F "files=@notes.pdf" \
  -F "videos=@lesson1.mp4" \
  -F "images=@cover.png"
```

| Field | Required | Notes |
| --- | --- | --- |
| `title` | no | course title |
| `subTitle` | **yes** | short subtitle |
| `description` | **yes** | course description |
| `price` | **yes** | in EGP, e.g. `250` |
| `files` | no | pdf, doc, docx, ppt, pptx, xls, xlsx, txt, csv, zip |
| `videos` | no | mp4, webm, mov, m4v, avi, mkv (duration is read on upload) |
| `images` | no | jpg, jpeg, png, gif, webp, bmp |

Each array field takes one or more files. Anything outside the whitelist is
rejected with a 400. Uploaded media is served from `/uploads/<generated-name>`.

## Database

Flyway runs `src/main/resources/db/migration` at startup and Hibernate only
*validates* that the entities match. To change the schema, add a new
`V2__something.sql`; never edit a migration that has already run somewhere.

Migration filenames need a **double** underscore: `V1__create_users_table.sql`.
A single underscore is ignored by Flyway (that is why the original V1 never
ran), and `spring.flyway.validate-migration-naming=true` now turns that into a
startup error.

## Tests

```powershell
.\mvnw.cmd test
```

The tests run on in-memory H2 in MySQL mode, apply the real Flyway migrations
and validate the entities against them, so a broken migration fails the build.
No MySQL server needed.

## Deployment notes

- Run with `--spring.profiles.active=prod`.
- Set `JWT_SECRET`, `DB_*`, `STRIPE_*`, `CORS_ALLOWED_ORIGINS` in the environment
  (or in a `.env` next to the jar).
- `UPLOAD_DIR` must be a persistent volume and must be writable.
- Put it behind a TLS terminator; the app reads `X-Forwarded-*`
  (`server.forward-headers-strategy=framework`).
- Point the Stripe webhook at `https://<host>/payments/webhook` and copy the
  signing secret into `STRIPE_WEBHOOK_SECRET`.

## Known limits

- **Token revocation is per instance.** `/auth/logout` blacklists the token id in
  memory. A multi-instance deployment needs Redis or a table.
- **Login throttling is per instance**, same reason.
- **Media is public.** `/uploads/**` needs no token, otherwise `<img>`/`<video>`
  cannot load it. Paid video should move to signed URLs later.
- **No refresh token.** Tokens last an hour; the user signs in again.
- **One email namespace.** The email is unique per table (admin, teacher,
  student), not globally; registration now rejects an email that exists in any
  of the three.
- **Question/description columns** are `VARCHAR(1000)`/`VARCHAR(2000)`. Widening
  them means changing the entity and adding a migration together.

## Manual security steps (owner)

These cannot be done from a code change:

1. **Roll the Stripe keys.** The old test keys were committed and are in the git
   history. Dashboard → Developers → API keys → roll, then put the new values in
   `.env` (never in the repo). Update the webhook signing secret too.
2. **Change the MySQL password.** `root / mohamed@2003` was committed. Create the
   dedicated `eduquest` user (see Quick start), set a strong password, then
   `ALTER USER 'root'@'localhost' IDENTIFIED BY '...'`.
3. **Purge the old blobs from history** (see `CHANGES-phase1.md`, item 23).
