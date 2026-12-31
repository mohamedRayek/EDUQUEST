import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import Logo from './Logo.jsx';
import { initials } from '../lib/format.js';


// Every icon below is the frame's own vector, lifted from Instructor_Earning and used
// as a mask so the active row can ink it white the way the frame does.
const items = [
  { to: '/teacher', label: 'Dashboard', icon: '/icons/side-dashboard.svg', end: true },
  { to: '/teacher/upload', label: 'Create New Course', icon: '/icons/side-create.svg' },
  { to: '/teacher/courses', label: 'My Courses', icon: '/icons/side-courses.svg' },
  { to: '/teacher/earnings', label: 'Earning', icon: '/icons/side-earning.svg' },
  { to: '/teacher/messages', label: 'Message', icon: '/icons/side-message.svg', badge: '3' },
  { to: '/teacher/settings', label: 'Settings', icon: '/icons/side-settings.svg' }
];

/** Instructor shell from the Figma file: dark navy left sidebar + white top bar. */
export default function TeacherShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const name = user?.name || user?.email?.split('@')[0] || 'Instructor';
  const crumb =
    items.find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)))?.label ||
    (pathname.includes('/upload') ? 'Create a new course' : 'Dashboard');

  return (
    <div className="teacher-layout">
      <aside className="sidebar">
        <div className="brand">
          <Logo width={176} />
        </div>

        <nav className="side-nav">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end}>
              <span className="side-ico" style={{ '--i': `url(${i.icon})` }} />
              {i.label}
              {i.badge && <span className="side-badge">{i.badge}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="side-foot">
          <button
            className="side-nav"
            style={{ background: 'none', border: 0, padding: 0, width: '100%', cursor: 'pointer' }}
            onClick={async () => { await logout(); navigate('/'); }}
          >
            <span className="side-signout">
              <span className="side-ico" style={{ '--i': 'url(/icons/side-signout.svg)' }} /> Sign-out
            </span>
          </button>
        </div>
      </aside>

      <div className="teacher-main">
        <div className="teacher-top">
          <span className="crumb">{crumb}</span>
          <div className="header-search" style={{ marginLeft: 'auto', maxWidth: 300 }}>
            <span className="side-ico" style={{ '--i': 'url(/icons/inst-search.svg)', width: 15, height: 15, color: '#a9b8c6' }} />
            <input placeholder="Search..." aria-label="Search" />
          </div>
          <button className="icon-round" aria-label="Notifications">
            <span className="side-ico" style={{ '--i': 'url(/icons/inst-bell.svg)', width: 16, height: 16, color: 'var(--navy)' }} />
          </button>
          <div className="avatar" style={{ width: 30, height: 30, fontSize: 11 }}>{initials(name)}</div>
        </div>

        <div className="teacher-body">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
