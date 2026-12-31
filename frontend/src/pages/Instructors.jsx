import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../components/Loader.jsx';
import Empty from '../components/Empty.jsx';
import useFetch from '../lib/useFetch.js';
import { api } from '../lib/api.js';
import { initials, studentLabel, reason } from '../lib/format.js';
import { IconStar, IconUsers, IconSearch, IconFilter, IconChevron } from '../components/Icons.jsx';

export default function Instructors() {
  const { data, loading, error } = useFetch(() => api.listCourses(), []);
  const [q, setQ] = useState('');
  const courses = Array.isArray(data) ? data : [];

  const instructors = useMemo(() => {
    const map = new Map();
    for (const c of courses) {
      const t = c.teacher;
      if (!t?.id) continue;
      if (!map.has(t.id)) map.set(t.id, { ...t, courses: [], students: 0 });
      const row = map.get(t.id);
      row.courses.push(c);
      row.students += c.studentNumber || 0;
    }
    return Array.from(map.values());
  }, [courses]);

  const visible = instructors.filter(
    (t) => !q.trim() || [t.name, t.subject].filter(Boolean).some((v) => v.toLowerCase().includes(q.trim().toLowerCase()))
  );

  return (
    <div className="col gap-16">
      <h2 className="page-title">Instructors ({instructors.length})</h2>

      <div className="toolbar">
        <button className="btn btn-ghost btn-sm"><IconFilter width={14} height={14} /> Filter</button>
        <div className="search">
          <IconSearch width={14} height={14} style={{ color: '#a9b8c6' }} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Instructor name" aria-label="Search instructors" />
        </div>
        <div className="row gap-8">
          <span className="tiny muted">Sort by:</span>
          <span className="browse">Top rated <IconChevron width={12} height={12} /></span>
        </div>
      </div>

      {loading && <Loader label="Loading instructors…" />}
      {error && <div className="alert alert-error">{reason(error)}</div>}
      {!loading && !error && visible.length === 0 && (
        <Empty title="No instructors yet" hint="Instructors appear here as soon as they publish a course." />
      )}

      {visible.length > 0 && (
        <div className="grid-4">
          {visible.map((t) => (
            <div className="course-card" key={t.id}>
              <div className="course-thumb" style={{ height: 150, background: '#cfe0f5' }}>
                <div className="center" style={{ height: '100%' }}>
                  <div className="avatar" style={{ width: 66, height: 66, fontSize: 21, background: 'rgba(255,255,255,.8)' }}>
                    {initials(t.name)}
                  </div>
                </div>
              </div>
              <div className="course-body">
                <div className="course-top">
                  <span className="subject-tag">{t.subject || 'Instructor'}</span>
                  <span className="rating"><IconStar filled style={{ width: 11, height: 11 }} /> {Number(t.rate || 0).toFixed(1)}</span>
                </div>
                <h3 className="course-title" style={{ fontWeight: 600 }}>{t.name}</h3>
                <div className="course-foot">
                  <span className="students"><IconUsers style={{ width: 11, height: 11 }} /> {studentLabel(t.students)}</span>
                  <span>{t.courses.length} courses</span>
                </div>
                <Link to={`/courses?q=${encodeURIComponent(t.name)}`} className="btn btn-primary btn-sm btn-block mt-8">
                  View profile
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
