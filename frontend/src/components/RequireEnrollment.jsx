import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import Loader from './Loader.jsx';

/**
 * Blocks a paid route until the account is enrolled in that course.
 *
 * The server is the real gate: GET /courses/{id} only returns the full lesson
 * list and the files to the owner, an admin or an enrolled student, and the
 * media URLs it hands out are signed. This guard keeps the page itself from
 * opening for someone who is not in the course.
 */
export default function RequireEnrollment({ children }) {
  const { id } = useParams();
  const { isAuthed, role } = useAuth();
  const [state, setState] = useState({ ready: false, allowed: false });

  useEffect(() => {
    if (!isAuthed) {
      setState({ ready: true, allowed: false });
      return;
    }
    if (role === 'TEACHER' || role === 'ADMIN') {
      setState({ ready: true, allowed: true });
      return;
    }
    let alive = true;
    api
      .myEnrollments()
      .then((rows) => {
        if (!alive) return;
        const enrolled = (Array.isArray(rows) ? rows : []).some(
          (r) => String(r.courseId) === String(id)
        );
        setState({ ready: true, allowed: enrolled });
      })
      .catch(() => alive && setState({ ready: true, allowed: false }));
    return () => {
      alive = false;
    };
  }, [id, isAuthed, role]);

  if (!isAuthed) {
    return <Navigate to="/login" replace state={{ from: `/course/${id}/watch` }} />;
  }
  if (!state.ready) return <Loader label="Checking your enrolment…" />;
  if (!state.allowed) {
    return <Navigate to={`/course/${id}`} replace />;
  }
  return children;
}
