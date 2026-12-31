import { Link } from 'react-router-dom';
import { IconBook } from './Icons.jsx';

export default function Footer() {
  return (
    <footer className="footer" id="support">
      <div className="container between wrap gap-24">
        <div className="col gap-8">
          <div className="logo" style={{ fontSize: 17 }}>
            <span className="logo-mark center" style={{ background: 'var(--purple)', borderRadius: 9 }}>
              <IconBook width={16} height={16} style={{ color: '#fff' }} />
            </span>
            EDUQUEST
          </div>
          <p style={{ maxWidth: 320, color: '#9db2bf' }}>
            Learn from the best instructors in Egypt, at your own pace.
          </p>
        </div>
        <div className="row gap-24 wrap">
          <Link to="/courses">Courses</Link>
          <Link to="/login">Login</Link>
          <Link to="/signup">Sign up</Link>
          <a href="mailto:support@eduquest.local">support@eduquest.local</a>
        </div>
      </div>
      <div className="container" style={{ marginTop: 28, color: '#6c7f94', fontSize: 12 }}>
        © {new Date().getFullYear()} EDUQUEST. All rights reserved.
      </div>
    </footer>
  );
}
