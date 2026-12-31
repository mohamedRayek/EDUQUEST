import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';

/** 404, from the Figma frame: big grey "Error 404", heading, purple Go Back. */
export default function NotFound() {
  const navigate = useNavigate();
  return (
    <>
      <Navbar />
      <div className="center col" style={{ padding: '56px 0 80px', gap: 6, textAlign: 'center' }}>
        <p style={{ fontSize: 56, fontWeight: 700, color: '#b9c7d2', lineHeight: 1 }}>Error 404</p>
        <h1 style={{ fontSize: 26, color: 'var(--ink)' }}>Oops! page not found</h1>
        <button className="btn btn-purple" style={{ marginTop: 18, minWidth: 92 }} onClick={() => navigate(-1)}>
          Go Back
        </button>
        <img
          src="/art/404-illustration.png"
          alt=""
          style={{ marginTop: 26, width: 460, maxWidth: '100%', height: 'auto' }}
        />
      </div>
    </>
  );
}
