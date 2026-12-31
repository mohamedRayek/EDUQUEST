import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import Logo from '../components/Logo.jsx';
import { IconChevron } from '../components/Icons.jsx';

const GoogleG = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2.5 24 .5 14.6.5 6.5 5.9 2.6 13.8l7.8 6.1C12.3 14 17.6 9.5 24 9.5Z" />
    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-2.8-.4-4.1H24v8.4h12.7c-.3 2.1-1.6 5.2-4.6 7.3l7.6 5.9c4.5-4.2 6.8-10.3 6.8-17.5Z" />
    <path fill="#FBBC05" d="M10.4 28.4a14.6 14.6 0 0 1 0-8.8l-7.8-6.1a23.5 23.5 0 0 0 0 21l7.8-6.1Z" />
    <path fill="#34A853" d="M24 47.5c6.2 0 11.4-2 15.2-5.5l-7.6-5.9c-2 1.4-4.7 2.4-7.6 2.4-6.4 0-11.7-4.5-13.6-10.4l-7.8 6.1C6.5 42.1 14.6 47.5 24 47.5Z" />
  </svg>
);

const Github = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="#1D2026" aria-hidden="true">
    <path d="M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.9 10.9c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.2-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.9 1.2 1.9 1.2 3.2 0 4.5-2.7 5.5-5.3 5.8.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 23.5 12A11.5 11.5 0 0 0 12 .5Z" />
  </svg>
);

/** Login, rebuilt from the page-login Figma frame: form left, art right. */
export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const session = await login(form.email.trim(), form.password);
      const next = location.state?.from || (session.role === 'TEACHER' || session.role === 'ADMIN' ? '/teacher' : '/student');
      navigate(next, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth2">
      <div className="auth2-card">
        <section className="auth2-form">
          <div className="auth2-top">
            <Link to="/"><Logo width={190} /></Link>
            <span className="auth2-lang">English (UK) <IconChevron width={10} height={10} /></span>
          </div>

          <form className="auth2-body" onSubmit={submit}>
            <h1 className="auth2-title">Login</h1>

            {error && <div className="alert alert-error" style={{ marginTop: 14 }}>{error}</div>}

            <label className="auth2-label">User Name</label>
            <input
              className="pill-input"
              type="email"
              required
              autoComplete="email"
              placeholder="Enter your Full Name here"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />

            <label className="auth2-label" style={{ marginTop: 22 }}>Password</label>
            <div className="pill-wrap">
              <input
                className="pill-input"
                type={show ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="Enter your Password here"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button type="button" className="pill-eye" onClick={() => setShow(!show)} aria-label="Toggle password">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6z" />
                  <circle cx="12" cy="12" r="2.6" />
                  {show && <path d="M4 20 20 4" />}
                </svg>
              </button>
            </div>

            <button className="auth2-btn" disabled={busy}>{busy ? 'Signing in...' : 'Login'}</button>

            <p className="auth2-switch">You do not have account? <Link to="/signup">Create one</Link></p>

            <p className="auth2-or">- OR -</p>

            <div className="auth2-oauth">
              <button type="button" className="auth2-oauth-btn"><GoogleG /> Login with Google</button>
              <button type="button" className="auth2-oauth-btn"><Github /> Login with GitHub</button>
            </div>
          </form>
        </section>

        <aside className="auth2-art">
          <p className="auth2-art-text">Hello again :D</p>
          <img className="auth-art-img" src="/auth-art.png" alt="" />
        </aside>
      </div>
    </div>
  );
}
