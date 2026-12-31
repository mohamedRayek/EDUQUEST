import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { initials } from '../lib/format.js';
import Navbar from './Navbar.jsx';

/**
 * Student shell from the Student Dashboard frame: the public header with the
 * Browse + search row, then the slate band holding the white profile card and
 * the section tabs inside it.
 */
export default function AppShell({ tabs, title, subtitle }) {
  const { user } = useAuth();
  const name = user?.name || user?.email?.split('@')[0] || 'Student';

  return (
    <>
      <Navbar search />

      <div className="prof-band">
        <div className="container">
          <div className="prof-card">
            <div className="prof-id">
              <div className="avatar" style={{ width: 68, height: 68, fontSize: 20 }}>{initials(name)}</div>
              <div>
                <h2 className="prof-name">{title || name}</h2>
                <p className="prof-sub">{subtitle || 'Student'}</p>
              </div>
            </div>
            <nav className="prof-tabs">
              {tabs.map((t) => (
                <NavLink key={t.to} to={t.to} end={t.end}>{t.label}</NavLink>
              ))}
            </nav>
          </div>
        </div>
      </div>

      <main className="page">
        <div className="container">
          <Outlet />
        </div>
      </main>
    </>
  );
}
