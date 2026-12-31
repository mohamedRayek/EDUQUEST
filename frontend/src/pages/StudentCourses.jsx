import { reason } from '../lib/format.js';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CourseCard from '../components/CourseCard.jsx';
import Loader from '../components/Loader.jsx';
import Empty from '../components/Empty.jsx';
import useFetch from '../lib/useFetch.js';
import { api } from '../lib/api.js';

/** Student Courses, from the Figma frame 10_Student_Courses. */
export default function StudentCourses() {
  const { data, loading, error, reload } = useFetch(() => api.listCourses(), []);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('latest');
  const [status, setStatus] = useState('all');
  const [teacher, setTeacher] = useState('all');

  const courses = Array.isArray(data) ? data : [];
  const teachers = useMemo(() => {
    const seen = new Map();
    courses.forEach((c) => { const id = c.teacherId ?? c.teacher?.id; const name = c.teacherName || c.teacher?.name; if (id) seen.set(id, name); });
    return [...seen.entries()];
  }, [courses]);

  const shown = useMemo(() => {
    let list = courses.filter((c) => !q || (c.title || '').toLowerCase().includes(q.toLowerCase()));
    if (teacher !== 'all') list = list.filter((c) => String(c.teacherId ?? c.teacher?.id) === teacher);
    if (sort === 'price') list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === 'students') list = [...list].sort((a, b) => Number(b.studentNumber) - Number(a.studentNumber));
    return list;
  }, [courses, q, sort, teacher, status]);

  return (
    <div className="scourses">
      <h2 className="sc-title">Courses ({courses.length})</h2>

      <div className="sc-filters">
        <div className="sc-field">
          <label>Search:</label>
          <div className="sc-input">
            <img src="/icons/hdr-search.svg" alt="" width="13" />
            <input placeholder="Search in your courses..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="sc-field">
          <label>Sort by:</label>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="latest">Latest</option>
            <option value="price">Price</option>
            <option value="students">Students</option>
          </select>
        </div>
        <div className="sc-field">
          <label>Status:</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All Courses</option>
            <option value="active">In progress</option>
            <option value="done">Completed</option>
          </select>
        </div>
        <div className="sc-field">
          <label>Teacher:</label>
          <select value={teacher} onChange={(e) => setTeacher(e.target.value)}>
            <option value="all">All Teachers</option>
            {teachers.map(([id, name]) => <option key={id} value={String(id)}>{name}</option>)}
          </select>
        </div>
      </div>

      {loading && <Loader label="Loading courses…" />}
      {error && (
        <div className="card center col gap-12" style={{ padding: 32 }}>
          <div className="alert alert-error">{reason(error)}</div>
          <button className="btn btn-ghost btn-sm" onClick={reload}>Try again</button>
        </div>
      )}
      {!loading && !error && shown.length === 0 && (
        <Empty
          title="Nothing here yet"
          hint="Browse the catalogue and start your first course."
          action={<Link to="/courses" className="btn btn-primary btn-sm">Browse courses</Link>}
        />
      )}
      {shown.length > 0 && (
        <div className="grid-4 sc-grid">
          {shown.map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
      )}
    </div>
  );
}
