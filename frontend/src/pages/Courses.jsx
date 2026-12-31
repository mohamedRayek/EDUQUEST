import { reason } from '../lib/format.js';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import CourseCard from '../components/CourseCard.jsx';
import Loader from '../components/Loader.jsx';
import Empty from '../components/Empty.jsx';
import useFetch from '../lib/useFetch.js';
import { api } from '../lib/api.js';
import { IconSearch, IconFilter, IconChevron, IconArrow, IconArrowLeft } from '../components/Icons.jsx';

const PER_PAGE = 8;

export default function Courses() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const [subject, setSubject] = useState('all');
  const [sort, setSort] = useState('trending');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => api.listCourses(), []);

  const courses = Array.isArray(data) ? data : [];

  const subjects = useMemo(() => {
    const set = new Set(courses.map((c) => c.subject).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [courses]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = courses.filter((c) => {
      const matchSubject = subject === 'all' || c.subject === subject;
      const matchQuery =
        !q ||
        [c.title, c.subTitle, c.subject, c.description, c.teacherName || c.teacher?.name]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      return matchSubject && matchQuery;
    });
    if (sort === 'price-low') list = [...list].sort((a, b) => a.price - b.price);
    if (sort === 'price-high') list = [...list].sort((a, b) => b.price - a.price);
    if (sort === 'rating') list = [...list].sort((a, b) => (b.rate || 0) - (a.rate || 0));
    if (sort === 'trending') list = [...list].sort((a, b) => (b.studentNumber || 0) - (a.studentNumber || 0));
    return list;
  }, [courses, subject, query, sort]);

  const pages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
  const shown = visible.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="container">
          <div className="toolbar">
            <button className="btn btn-ghost btn-sm">
              <IconFilter width={14} height={14} /> Filter
              <span className="badge badge-orange" style={{ padding: '1px 6px' }}>{subjects.length - 1}</span>
            </button>

            <div className="search">
              <IconSearch width={14} height={14} style={{ color: '#a9b8c6' }} />
              <input
                value={query}
                onChange={(e) => {
                  const v = e.target.value;
                  setPage(1);
                  if (v) setParams({ q: v });
                  else setParams({});
                }}
                placeholder="What do you want learn..."
                aria-label="Search courses"
              />
            </div>

            <div className="row gap-8">
              <span className="tiny muted">Sort by:</span>
              <select
                className="browse"
                value={sort}
                onChange={(e) => { setSort(e.target.value); setPage(1); }}
                style={{ paddingRight: 10 }}
                aria-label="Sort courses"
              >
                <option value="trending">Trending</option>
                <option value="rating">Top rated</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
            </div>
          </div>

          <div className="row gap-8 wrap" style={{ margin: '14px 0 4px' }}>
            {subjects.map((s) => (
              <button
                key={s}
                className={`chip ${subject === s ? 'active' : ''}`}
                onClick={() => { setSubject(s); setPage(1); }}
              >
                {s === 'all' ? 'All subjects' : s}
              </button>
            ))}
          </div>

          <p className="result-line">
            {loading ? 'Loading…' : `${visible.length} results find for “${query || 'all courses'}”`}
          </p>

          {loading && <Loader label="Loading courses…" />}
          {error && !loading && (
            <div className="card center col gap-12" style={{ padding: 32 }}>
              <div className="alert alert-error">{reason(error)}</div>
              <button className="btn btn-ghost btn-sm" onClick={reload}>Try again</button>
            </div>
          )}
          {!loading && !error && visible.length === 0 && (
            <Empty
              title="No courses match that"
              hint="Try a different subject or clear the search."
              action={<button className="btn btn-soft btn-sm" onClick={() => { setSubject('all'); setParams({}); }}>Show everything</button>}
            />
          )}

          {!loading && shown.length > 0 && (
            <div className="grid-4">
              {shown.map((c) => <CourseCard key={c.id} course={c} />)}
            </div>
          )}

          {pages > 1 && (
            <div className="pagination">
              <button className="page-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>
                <IconArrowLeft width={12} height={12} />
              </button>
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <button key={n} className={`page-btn ${n === page ? 'active' : ''}`} onClick={() => setPage(n)}>
                  {String(n).padStart(2, '0')}
                </button>
              ))}
              <button className="page-btn" disabled={page === pages} onClick={() => setPage(page + 1)}>
                <IconArrow width={12} height={12} />
              </button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
