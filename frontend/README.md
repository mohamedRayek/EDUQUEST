# EDUQUEST — React frontend

Built to match the Figma file (`Grad-Project`, node `3JlgkHNQibR3HecQKhed5M`) and wired to the
existing Spring Boot API on port **8092**.

## Run it

```powershell
cd C:\Users\top10\Desktop\platform\frontend
npm install
npm run dev
```

Open http://localhost:5173 — the Vite dev server proxies `/api` and `/uploads` to
`http://localhost:8092`, so no CORS setup is needed (the backend already allows
`http://localhost:5173` in `app.cors.allowed-origins`).

## Build

```powershell
npm run build      # outputs to dist\
npm run preview    # serves dist\ on http://localhost:4173
```

If you ever serve the frontend from another origin, set `VITE_API_URL` (e.g. `http://localhost:8092`)
in a `.env` file at the project root.

## What is wired to the API

| Screen | Endpoint |
| --- | --- |
| Login | `POST /auth/login` |
| Sign up (student / instructor) | `POST /auth/register/student`, `POST /auth/register/teacher` |
| Logout | `POST /auth/logout` |
| Courses catalogue, search, filter | `GET /courses` |
| Course page, rating widget | `GET /courses/{id}`, `POST /courses/ratings/{id}/rate`, `GET /courses/ratings/{id}/distribution` |
| Watch course | `GET /courses/{id}` (videos + files) |
| Payment page | `POST /payments/create-intent` |
| Upload course (multipart) | `POST /courses` |
| My courses (delete) | `DELETE /courses/{id}` |
| Question bank | `GET /question-banks/subject/{subject}` |
| Quiz (take / create / add question / submit) | `GET /quizzes/active`, `GET /quizzes/questions`, `POST /quizzes/create`, `POST /quizzes/questions`, `POST /quizzes/submit` |

## Screens

Public: Home, Courses, Course detail, Login, Sign up, 404.

Student: Dashboard, Courses, Instructors, Messages, Wishlist, Settings, Watch course, Payment,
Quiz, Question bank.

Instructor: Dashboard, My courses, Earnings, Upload course, Messages, Settings.

## Not backed by the API yet

These screens exist and match the design, but the backend has no endpoints for them:

- **Messages** — no messaging endpoints; the screen shows the empty state.
- **Wishlist** — stored in the browser (`localStorage`), not on the server.
- **Settings** — read-only; no profile-update or password-change endpoint.
- **Instructors** — built from the teachers attached to published courses (`course.teacher`),
  because there is no `/teachers` endpoint.
- **Earnings** — computed in the browser as price × `studentNumber`.
- **Payment** — creates the Stripe PaymentIntent but the card form is not mounted
  (would need `@stripe/stripe-js` + the publishable key); nothing is charged.
