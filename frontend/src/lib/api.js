/**
 * Thin fetch wrapper around the EDUQUEST Spring Boot API.
 *
 * In development every request goes to /api and Vite proxies it to
 * http://localhost:8092 (see vite.config.js), so there is no CORS hop.
 * Set VITE_API_URL to point at a deployed backend instead.
 */
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

const TOKEN_KEY = 'eduquest.token';
const USER_KEY = 'eduquest.user';

export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY) || null;
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage can be blocked in private mode — the session just won't persist */
    }
  },
  getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  setUser(user) {
    try {
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
      else localStorage.removeItem(USER_KEY);
    } catch {
      /* ignore */
    }
  },
  clear() {
    this.set(null);
    this.setUser(null);
  }
};

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

async function readBody(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Pull a human message out of whatever the server returned. */
function messageFrom(body, res) {
  if (typeof body === 'string' && body.trim() && !body.trim().startsWith('<')) {
    return body.trim();
  }
  if (body && typeof body === 'object') {
    return body.error || body.message || body.detail || null;
  }
  if (res.status === 401) return 'Wrong email or password.';
  if (res.status === 403) return 'You are not allowed to do that.';
  if (res.status === 404) return 'Not found.';
  if (res.status === 429) return 'Too many attempts. Try again later.';
  if (res.status >= 500) return 'The server had a problem. Please try again.';
  return `Request failed (${res.status}).`;
}

async function request(path, { method = 'GET', body, headers = {}, raw = false } = {}) {
  const token = tokenStore.get();
  const opts = { method, headers: { Accept: 'application/json', ...headers } };

  if (token) opts.headers.Authorization = `Bearer ${token}`;

  if (body instanceof FormData) {
    opts.body = body; // let the browser set the multipart boundary
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${BASE}${path}`, opts);
  } catch {
    throw new ApiError(
      'Cannot reach the API. Is the Spring Boot server running on port 8092?',
      0,
      null
    );
  }

  if (res.status === 401 && token) {
    // Token expired or revoked — drop it so the app falls back to the login page.
    tokenStore.clear();
  }

  if (!res.ok) {
    const errBody = await readBody(res);
    throw new ApiError(messageFrom(errBody, res), res.status, errBody);
  }

  if (raw) return res;
  if (res.status === 204) return null;
  return readBody(res);
}

export const api = {
  request,
  /* ---------------- auth ---------------- */
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),
  registerStudent: (payload) =>
    request('/auth/register/student', { method: 'POST', body: payload }),
  registerTeacher: (payload) =>
    request('/auth/register/teacher', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),

  /* ---------------- courses ---------------- */
  listCourses: () => request('/courses'),
  getCourse: (id) => request(`/courses/${id}`),
  searchCourses: (subject) => request(`/courses/search?subject=${encodeURIComponent(subject)}`),
  createCourse: (formData) => request('/courses', { method: 'POST', body: formData }),
  updateCourse: (id, course) => request(`/courses/${id}`, { method: 'PUT', body: course }),
  deleteCourse: (id) => request(`/courses/${id}`, { method: 'DELETE' }),

  /* ---------------- ratings ---------------- */
  rateCourse: (courseId, stars) =>
    request(`/courses/ratings/${courseId}/rate?stars=${stars}`, { method: 'POST' }),
  ratingDistribution: (courseId) => request(`/courses/ratings/${courseId}/distribution`),

  /* ---------------- messages ---------------- */
  threads: () => request('/messages/threads'),
  contacts: () => request('/messages/contacts'),
  conversation: (role, id) => request(`/messages/threads/${role}/${id}`),
  sendMessage: (recipientId, recipientRole, body) =>
    request('/messages', { method: 'POST', body: { recipientId, recipientRole, body } }),
  unreadCount: () => request('/messages/unread'),

  /* ---------------- wallet, cards, enrollments ---------------- */
  wallet: () => request('/wallet'),
  withdrawals: () => request('/wallet/withdrawals'),
  withdraw: (amount, method) => request('/wallet/withdrawals', { method: 'POST', body: { amount, method } }),
  cards: () => request('/wallet/cards'),
  addCard: (card) => request('/wallet/cards', { method: 'POST', body: card }),
  deleteCard: (id) => request(`/wallet/cards/${id}`, { method: 'DELETE' }),
  myEnrollments: () => request('/enrollments/mine'),
  completeCourse: (courseId) => request(`/enrollments/${courseId}/complete`, { method: 'POST' }),
  addCourseImage: (courseId, formData) => request(`/courses/${courseId}/images`, { method: 'POST', body: formData }),

  /* ---------------- analytics ---------------- */
  teacherAnalytics: (teacherId) => request(`/analytics/teacher/${teacherId}`),

  /* ---------------- payments ---------------- */
  createPaymentIntent: (courseId, description) =>
    request('/payments/create-intent', { method: 'POST', body: { courseId, description } }),

  /* ---------------- question bank / quizzes ---------------- */
  questionBank: (subject) => request(`/question-banks/subject/${encodeURIComponent(subject)}`),
  createQuiz: (name, subject) =>
    request('/quizzes/create', { method: 'POST', body: { name, subject } }),
  activeQuiz: () => request('/quizzes/active'),
  quizQuestions: () => request('/quizzes/questions'),
  addQuestion: (question) => request('/quizzes/questions', { method: 'POST', body: question }),
  updateQuestion: (id, question) =>
    request(`/quizzes/questions/${id}`, { method: 'PUT', body: question }),
  deleteQuestion: (id) => request(`/quizzes/questions/${id}`, { method: 'DELETE' }),
  submitQuiz: (answers) => request('/quizzes/submit', { method: 'POST', body: answers })
};

/** Turn a relative upload path into something an <img> can load. */
export function mediaUrl(url) {
  if (!url) return null;
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  const base = import.meta.env.VITE_ASSET_URL || '';
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
}
