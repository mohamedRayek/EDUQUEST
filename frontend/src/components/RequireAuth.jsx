import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';

/** Blocks a route until someone is signed in, optionally with a given role. */
export default function RequireAuth({ children, role }) {
  const { isAuthed, role: current } = useAuth();
  const location = useLocation();

  if (!isAuthed) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (role && current !== role && current !== 'ADMIN') {
    return <Navigate to={current === 'TEACHER' ? '/teacher' : '/student'} replace />;
  }
  return children;
}
