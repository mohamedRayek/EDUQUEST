import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import Logo from './Logo.jsx';
import { IconChevron } from './Icons.jsx';
import { initials } from '../lib/format.js';

/**
 * Public header, rebuilt from the Figma SVG frames:
 * navy utility strip (nav left, round badge centred, EGP / English right),
 * then the light brand bar (logo lockup left, icons or Login / Sign up right).
 */
export default function Navbar({ search = false }) {
  const { isAuthed, user, isTeacher, logout } = useAuth();
  const navigate = useNavigate();
  const home = isAuthed ? (isTeacher ? '/teacher' : '/student') : '/';
  const on = ({ isActive }) => (isActive ? 'on' : '');

  return (
    <header className="site-head">
      <div className="util">
        <div className="util-inner">
          <nav>
            <NavLink to="/" end className={on}>Home</NavLink>
            <NavLink to="/courses" className={on}>Courses</NavLink>
            <a href="/#about">About</a>
            <a href="/#support">Contact</a>
          </nav>
          <span className="util-badge" aria-hidden="true">
            <img src="/brand-mark.svg" alt="" width="26" height="26" />
          </span>
          <div className="util-right">
            <span className="row gap-4">EGP <IconChevron width={11} height={11} /></span>
            <span className="row gap-4">English <IconChevron width={11} height={11} /></span>
          </div>
        </div>
      </div>

      <div className="brandbar">
        <div className="container brandbar-inner">
          <Link to={home} aria-label="EDUQUEST home">
            <Logo width={190} />
          </Link>

          {search && (
            <div className="brandbar-search">
              <span className="browse-pill">Browse <IconChevron width={12} height={12} /></span>
              <form className="brandbar-field" onSubmit={(e) => { e.preventDefault(); navigate('/courses'); }}>
                <img src="/icons/hdr-search.svg" alt="" width={16} height={16} />
                <input placeholder="What do you want learn..." aria-label="Search courses" />
              </form>
            </div>
          )}

          <div className="row gap-16">
            {isAuthed ? (
              <>
                <button className="icon-round" aria-label="Notifications"><img src="/icons/hdr-bell.svg" alt="" height={20} /></button>
                <button className="icon-round" aria-label="Wishlist"><img src="/icons/hdr-heart.svg" alt="" height={18} /></button>
                <button className="icon-round" aria-label="Cart">
                  <img src="/icons/hdr-cart.svg" alt="" height={21} />
                </button>
                <button
                  className="avatar"
                  style={{ width: 34, height: 34, fontSize: 11.5, border: 0, cursor: 'pointer' }}
                  title={`${user?.name || user?.email} - log out`}
                  onClick={async () => { await logout(); navigate('/'); }}
                >
                  {initials(user?.name || user?.email)}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm" style={{ color: 'var(--navy)', fontWeight: 600 }}>Login</Link>
                <Link to="/signup" className="btn btn-navy btn-sm">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
