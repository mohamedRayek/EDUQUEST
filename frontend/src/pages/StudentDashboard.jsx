import { reason } from '../lib/format.js';
import { Link } from 'react-router-dom';
import Loader from '../components/Loader.jsx';
import useFetch from '../lib/useFetch.js';
import { api, mediaUrl } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { IconArrow, IconArrowLeft } from '../components/Icons.jsx';

/** Student dashboard, rebuilt from the Student Dashboard frame. */
export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch(() => api.listCourses(), []);
  const { data: enrolled, error: enrollError } = useFetch(() => api.myEnrollments(), []);
  const courses = Array.isArray(data) ? data : [];
  const myEnrollments = Array.isArray(enrolled) ? enrolled : [];
  const completedCount = myEnrollments.filter((e) => e.completedAt).length;
  const enrollUnknown = Boolean(enrollError);
  const inProgress = myEnrollments.filter((e) => !e.completedAt).length;
  // The dashboard is about the courses this student is actually in; before any
  // enrollment exists it falls back to the catalog so the screen is not empty.
  const enrolledIds = new Set(myEnrollments.map((e) => e.courseId));
  const mine = myEnrollments.length ? courses.filter((c) => enrolledIds.has(c.id)) : courses;
  const shown = mine.length ? mine : courses;
  const name = (user?.name || user?.email || 'Student').split(' ')[0];

  // icon files are lifted from the Student Dashboard frame SVG, not redrawn
  const tiles = [
    { cls: 'peach', src: '/icons/stat-enrolled.svg', num: enrollUnknown ? '—' : (myEnrollments.length || courses.length), label: 'Enrolled Courses' },
    { cls: 'lav', src: '/icons/stat-active.svg', num: myEnrollments.length ? inProgress : courses.filter((c) => (c.videos?.length || 0) > 0).length, label: 'Active Courses' },
    { cls: 'green', src: '/icons/stat-completed.svg', num: enrollUnknown ? '—' : completedCount, label: 'Completed Courses' },
    { cls: 'peach', src: '/icons/stat-instructors.svg', num: new Set(shown.map((c) => c.teacherName || c.teacher?.name).filter(Boolean)).size, label: 'Course Instructors' }
  ];

  return (
    <div className="col gap-24">
      <h2 className="page-title" style={{ fontSize: 20 }}>Dashboard</h2>

      {loading && <Loader label="Loading your dashboard..." />}
      {error && <div className="alert alert-error">{reason(error)}</div>}
      {enrollError && (
        <div className="alert alert-error">
          Your enrollments could not be loaded: {reason(enrollError)}. Enrolled and
          completed counts show "—" until this works.
        </div>
      )}

      <div className="dash-tiles">
        {tiles.map((t) => (
          <div className={`dash-tile ${t.cls}`} key={t.label}>
            <span className="ico"><img src={t.src} alt="" width={44} height={44} /></span>
            <div>
              <p className="num">{t.num}</p>
              <p className="lbl">{t.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="between">
        <h2 className="page-title" style={{ fontSize: 20 }}>Let&apos;s start learning, {name}</h2>
        <div className="row gap-8">
          <button className="nav-arrow" aria-label="Previous"><IconArrowLeft width={13} height={13} /></button>
          <button className="nav-arrow" aria-label="Next"><IconArrow width={13} height={13} /></button>
        </div>
      </div>

      <div className="grid-4">
        {shown.slice(0, 4).map((c) => {
          const image = mediaUrl(c.imageUrl || c.images?.[0]?.url);
          return (
            <div className="lecture-card" key={c.id}>
              <div className="lecture-thumb">
                {image ? <img src={image} alt={c.title} /> : <div className="ph" />}
              </div>
              <div className="lecture-body">
                <p className="lecture-meta">Mr {c.teacherName || c.teacher?.name || 'Instructor'}, {c.subject || 'Course'}</p>
                <p className="lecture-title">{c.title}</p>
              </div>
              <div className="lecture-foot">
                <Link to={`/course/${c.id}/watch`} className="lecture-btn">Watch Lecture</Link>
                <span className="lecture-progress">0% Completed</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
