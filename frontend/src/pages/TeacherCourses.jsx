import { reason } from '../lib/format.js';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CourseCard from '../components/CourseCard.jsx';
import Loader from '../components/Loader.jsx';
import Empty from '../components/Empty.jsx';
import useFetch from '../lib/useFetch.js';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';

/** Instructor My Courses, from the Figma frame 21_Instructor_My_Courses. */
export default function TeacherCourses() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => api.listCourses(), []);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('time');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const all = Array.isArray(data) ? data : [];
  const mine = useMemo(
    () => all.filter((c) => Number(c.teacherId ?? c.teacher?.id) === Number(user?.userId)),
    [all, user]
  );
  const shown = useMemo(() => {
    let list = mine.filter((c) => !q || (c.title || '').toLowerCase().includes(q.toLowerCase()));
    if (sort === 'students') list = [...list].sort((a, b) => Number(b.studentNumber) - Number(a.studentNumber));
    return list;
  }, [mine, q, sort]);

  return (
    <div className="tcourses">
      <div className="tc-panel">
      <div className="tc-bar">
        <button type="button" className="tc-filter" onClick={() => setFiltersOpen((v) => !v)}>
          <span className="tc-filter-ico" />
          Filter <span className="tc-count">3</span>
        </button>
        <div className="tc-search">
          <img src="/icons/hdr-search.svg" alt="" width="13" />
          <input placeholder="Search..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <span className="tc-sort">
          Sort by:
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="time">Time</option>
            <option value="students">Students</option>
          </select>
        </span>
      </div>
      <div className="tc-results">{shown.length} results find for "{q || 'Ever'}"</div>
      </div>

      {loading && <Loader label="Loading…" />}
      {error && <div className="alert alert-error">{reason(error)}</div>}
      {!loading && !error && shown.length === 0 && (
        <Empty title="No courses yet" hint="Your published courses will be listed here."
          action={<Link to="/teacher/upload" className="btn btn-primary btn-sm">Upload a course</Link>} />
      )}
      {shown.length > 0 && (
        <div className="grid-4 tc-grid">
          {shown.map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
      )}
      <button type="button" className="tc-refresh" onClick={reload} hidden />
    </div>
  );
}
