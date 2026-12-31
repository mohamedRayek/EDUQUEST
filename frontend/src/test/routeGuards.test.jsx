import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

/**
 * Route guard tests.
 *
 * The guard components are the ones App.jsx wraps its routes in, so the wiring
 * below mirrors App.jsx. Auth state and the enrolment lookup are mocked: these
 * tests assert who gets through, not that a server answers.
 *
 * To add a case: set `auth` and `enrolled`, render a path, assert the page or
 * the redirect.
 */

const state = vi.hoisted(() => ({
  auth: { isAuthed: false, role: null },
  enrollments: []
}));

vi.mock('../lib/auth.jsx', () => ({
  useAuth: () => state.auth
}));

vi.mock('../lib/api.js', () => ({
  api: {
    myEnrollments: vi.fn(() => Promise.resolve(state.enrollments))
  }
}));

import RequireAuth from '../components/RequireAuth.jsx';
import RequireEnrollment from '../components/RequireEnrollment.jsx';

function Pages({ path }) {
  return (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<div>login page</div>} />
        <Route path="/student" element={<div>student home</div>} />
        <Route path="/teacher" element={<div>teacher home</div>} />
        <Route path="/course/:id" element={<div>course page</div>} />

        <Route path="/course/:id/payment" element={<RequireAuth><div>payment page</div></RequireAuth>} />
        <Route path="/course/:id/watch" element={<RequireEnrollment><div>watch page</div></RequireEnrollment>} />
        <Route path="/quiz" element={<RequireAuth><div>quiz page</div></RequireAuth>} />
        <Route path="/question-bank" element={<RequireAuth><div>question bank page</div></RequireAuth>} />
        <Route path="/score" element={<RequireAuth><div>score page</div></RequireAuth>} />
        <Route path="/teacher/create-quiz" element={<RequireAuth role="TEACHER"><div>create quiz page</div></RequireAuth>} />
        <Route path="/teacher/lectures" element={<RequireAuth role="TEACHER"><div>lectures page</div></RequireAuth>} />
      </Routes>
    </MemoryRouter>
  );
}

const signedOut = { isAuthed: false, role: null };
const student = { isAuthed: true, role: 'STUDENT' };
const teacher = { isAuthed: true, role: 'TEACHER' };
const admin = { isAuthed: true, role: 'ADMIN' };

beforeEach(() => {
  state.auth = signedOut;
  state.enrollments = [];
});

describe('paid course routes', () => {
  it('sends a signed-out visitor from payment to the login page', () => {
    state.auth = signedOut;
    render(<Pages path="/course/7/payment" />);
    expect(screen.getByText('login page')).toBeInTheDocument();
  });

  it('renders payment for a signed-in student', () => {
    state.auth = student;
    render(<Pages path="/course/7/payment" />);
    expect(screen.getByText('payment page')).toBeInTheDocument();
  });

  it('blocks a signed-in student who is not enrolled from the watch page', async () => {
    state.auth = student;
    state.enrollments = [{ courseId: 3, completedAt: null }];
    render(<Pages path="/course/7/watch" />);
    expect(await screen.findByText('course page')).toBeInTheDocument();
    expect(screen.queryByText('watch page')).not.toBeInTheDocument();
  });

  it('allows an enrolled student into the watch page', async () => {
    state.auth = student;
    state.enrollments = [{ courseId: 7, completedAt: null }];
    render(<Pages path="/course/7/watch" />);
    expect(await screen.findByText('watch page')).toBeInTheDocument();
  });

  it('allows the owning teacher into the watch page', async () => {
    state.auth = teacher;
    render(<Pages path="/course/7/watch" />);
    expect(await screen.findByText('watch page')).toBeInTheDocument();
  });

  it('allows an admin into the watch page', async () => {
    state.auth = admin;
    render(<Pages path="/course/7/watch" />);
    expect(await screen.findByText('watch page')).toBeInTheDocument();
  });

  it('sends a signed-out visitor from the watch page to login', async () => {
    state.auth = signedOut;
    render(<Pages path="/course/7/watch" />);
    expect(await screen.findByText('login page')).toBeInTheDocument();
  });
});

describe('quiz and score routes', () => {
  it.each([
    ['/quiz', 'quiz page'],
    ['/question-bank', 'question bank page'],
    ['/score', 'score page']
  ])('%s sends a signed-out visitor to login', (path, page) => {
    state.auth = signedOut;
    render(<Pages path={path} />);
    expect(screen.getByText('login page')).toBeInTheDocument();
    expect(screen.queryByText(page)).not.toBeInTheDocument();
  });

  it.each([
    ['/quiz', 'quiz page'],
    ['/question-bank', 'question bank page'],
    ['/score', 'score page']
  ])('%s renders for a signed-in student', (path, page) => {
    state.auth = student;
    render(<Pages path={path} />);
    expect(screen.getByText(page)).toBeInTheDocument();
  });
});

describe('teacher-only routes', () => {
  it.each([
    ['/teacher/create-quiz', 'create quiz page'],
    ['/teacher/lectures', 'lectures page']
  ])('%s sends a student back to their own home', (path, page) => {
    state.auth = student;
    render(<Pages path={path} />);
    expect(screen.getByText('student home')).toBeInTheDocument();
    expect(screen.queryByText(page)).not.toBeInTheDocument();
  });

  it.each([
    ['/teacher/create-quiz', 'create quiz page'],
    ['/teacher/lectures', 'lectures page']
  ])('%s renders for a teacher', (path, page) => {
    state.auth = teacher;
    render(<Pages path={path} />);
    expect(screen.getByText(page)).toBeInTheDocument();
  });

  it('sends a signed-out visitor to login', () => {
    state.auth = signedOut;
    render(<Pages path="/teacher/create-quiz" />);
    expect(screen.getByText('login page')).toBeInTheDocument();
  });
});
