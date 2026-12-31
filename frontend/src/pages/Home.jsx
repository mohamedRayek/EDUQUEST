import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import CourseCard, { studentLabel } from '../components/CourseCard.jsx';
import Stars from '../components/Stars.jsx';
import useFetch from '../lib/useFetch.js';
import { api } from '../lib/api.js';
import { initials, reason } from '../lib/format.js';
import { IconSearch, IconFilter, IconChevron, IconArrow, IconArrowLeft } from '../components/Icons.jsx';

const PER_PAGE = 12;

/** Public home, rebuilt from the Outer View Figma frame. */
export default function Home() {
  const { data, error } = useFetch(() => api.listCourses(), []);
  const courses = Array.isArray(data) ? data : [];
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const tutors = useMemo(() => {
    const seen = new Map();
    courses.forEach((c) => {
      const t = c.teacher;
      if (!t?.name) return;
      const cur = seen.get(t.name);
      if (cur) {
        cur.students += Number(c.studentNumber) || 0;
        cur.rates.push(Number(c.rate) || 0);
      } else {
        seen.set(t.name, { ...t, students: Number(c.studentNumber) || 0, rates: [Number(c.rate) || 0] });
      }
    });
    return [...seen.values()].map((t) => ({
      ...t,
      studentNumber: t.students,
      rate: t.rates.filter(Boolean).length
        ? t.rates.filter(Boolean).reduce((a, b) => a + b, 0) / t.rates.filter(Boolean).length
        : 0
    })).slice(0, 5);
  }, [courses]);

  const pages = Math.max(1, Math.ceil(courses.length / PER_PAGE));
  const shown = courses.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  function search(e) {
    e.preventDefault();
    navigate(q.trim() ? `/courses?q=${encodeURIComponent(q.trim())}` : '/courses');
  }

  return (
    <>
      <Navbar />

      <section className="home-section">
        <div className="container">
          {error && (
            <div className="alert alert-error">
              The course list could not be loaded: {reason(error)}.
            </div>
          )}
          <h2 className="section-head">Best selling courses</h2>
          <div className="grid-cards">
            {courses.slice(0, 5).map((c) => <CourseCard key={c.id} course={c} />)}
            {courses.length === 0 &&
              Array.from({ length: 5 }).map((_, i) => (
                <div className="course-card" key={i}>
                  <div className="course-thumb"><div className="ph">Course photo</div></div>
                  <div className="course-body">
                    <div className="course-top"><span className="subject-tag">Subject</span><span className="course-price">-</span></div>
                    <h3 className="course-title">Nothing published yet</h3>
                    <div className="course-foot"><span className="rating">0.0</span><span className="students">0 students</span></div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="container">
          <h2 className="section-head">Popular instructor</h2>
          <div className="grid-cards">
            {tutors.map((t) => (
              <div className="tutor-card" key={t.id || t.name}>
                <div className="tutor-photo">
                  <span className="avatar" style={{ width: 64, height: 64, fontSize: 20, background: '#eef3f7', color: '#526d82' }}>
                    {initials(t.name)}
                  </span>
                </div>
                <div className="tutor-body">
                  <p className="name">{t.name}</p>
                  <p className="subject">{t.subject || 'Instructor'}</p>
                  <div className="course-foot">
                    <span className="rating"><Stars value={t.rate} size={10} /> {Number(t.rate || 0).toFixed(1)}</span>
                    <span className="students">{studentLabel(t.studentNumber || 0)}</span>
                  </div>
                </div>
              </div>
            ))}
            {tutors.length === 0 && <p className="small muted">No instructors published yet.</p>}
          </div>
        </div>
      </section>

      <section className="home-section" id="about">
        <div className="container">
          <h2 className="section-head">All courses</h2>
          <div className="toolbar" style={{ marginTop: 34 }}>
            <Link to="/courses" className="btn btn-ghost btn-sm">
              <IconFilter width={14} height={14} /> Filter
              <span className="badge badge-orange" style={{ padding: '1px 6px' }}>2</span>
            </Link>
            <form className="search" onSubmit={search}>
              <IconSearch width={14} height={14} style={{ color: '#a9b8c6' }} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you want learn..." aria-label="Search courses" />
            </form>
            <div className="row gap-8">
              <span className="tiny muted">Sort by:</span>
              <span className="row gap-4 small" style={{ color: 'var(--slate)' }}>Trending <IconChevron width={11} height={11} /></span>
            </div>
          </div>

          <p className="result-line">{courses.length} results find for "all courses"</p>

          <div className="grid-4" style={{ marginTop: 10 }}>
            {shown.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>

          {pages > 1 && (
            <div className="pagination">
              <button className="page-btn" onClick={() => setPage(Math.max(1, page - 1))} aria-label="Previous"><IconArrowLeft width={12} height={12} /></button>
              {Array.from({ length: pages }).map((_, i) => (
                <button
                  key={i}
                  className={`page-btn ${page === i + 1 ? 'active' : ''}`}
                  onClick={() => setPage(i + 1)}
                >
                  {String(i + 1).padStart(2, '0')}
                </button>
              ))}
              <button className="page-btn" onClick={() => setPage(Math.min(pages, page + 1))} aria-label="Next"><IconArrow width={12} height={12} /></button>
            </div>
          )}

          <div className="center" style={{ marginTop: 26 }}>
            <Link to="/courses" className="btn btn-navy">Browse all courses</Link>
          </div>
        </div>
      </section>

      <div style={{ height: 56 }} />
      <Footer />
    </>
  );
}
