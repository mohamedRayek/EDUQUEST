import Loader from '../components/Loader.jsx';
import { AreaChart, BarChart, Sparkline, TwoLine, compact } from '../components/charts.jsx';
import useFetch from '../lib/useFetch.js';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { money, priceOf, reason } from '../lib/format.js';

/**
 * Instructor Dashboard, from the Figma frame 20_Instructor_Dashboard.
 *
 * Every number and every chart on this page comes from the API: the tiles from
 * GET /courses, the four charts and the activity feed from
 * GET /analytics/teacher/{id}, which counts course rows, course_view rows,
 * ratings and incoming messages.
 */

function relative(iso) {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} mins ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

function shortDay(iso) {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

export default function TeacherDashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch(() => api.listCourses(), []);
  const { data: stats, error: statsError } = useFetch(
    () => (user?.userId ? api.teacherAnalytics(user.userId) : Promise.resolve(null)),
    [user?.userId]
  );

  const all = Array.isArray(data) ? data : [];
  const mine = all.filter((c) => Number(c.teacherId ?? c.teacher?.id) === Number(user?.userId));

  const students = mine.reduce((n, c) => n + (c.studentNumber || 0), 0);
  const revenue = mine.reduce((n, c) => n + priceOf(c).now * (c.studentNumber || 0), 0);
  const withVideo = mine.filter((c) => (c.videos?.length || 0) > 0).length;
  const instructors = new Set(mine.map((c) => c.teacherName || c.teacher?.name).filter(Boolean)).size;
  const sold = mine.filter((c) => (c.studentNumber || 0) > 0).length;
  const online = mine.filter((c) => (c.mode || 'ONLINE') === 'ONLINE').length;
  // A failed analytics call must not read as a real zero: the tile says "—" and
  // the error is printed above the charts.
  const completed = statsError ? '—' : (stats?.completedCourses ?? '—');
  const chartError = statsError ? reason(statsError) : null;

  const tiles = [
    { icon: 'td-ico1', num: mine.length, label: 'Enrolled Courses' },
    { icon: 'td-ico2', num: withVideo, label: 'Active Courses' },
    { icon: 'td-ico3', num: instructors, label: 'Course Instructors' },
    { icon: 'td-ico4', num: completed == null ? '—' : completed, label: 'Completed Courses' },
    { icon: 'td-ico5', num: students, label: 'Students' },
    { icon: 'td-ico6', num: online, label: 'Online Courses' },
    { icon: 'td-ico7', num: Number(revenue || 0).toLocaleString('en-US'), label: 'EGP Total Earning' },
    { icon: 'td-ico8', num: sold, label: 'Course Sold' }
  ];

  const revenuePoints = (stats?.revenuePerCourse || []).map((p) => ({ label: p.label, value: p.value }));
  const studentPoints = (stats?.studentsPerCourse || []).map((p) => ({ label: p.label, value: p.value }));
  const ratingPoints = (stats?.ratingPerCourse || []).map((p) => ({ label: p.label, value: p.value }));
  const viewPoints = (stats?.viewsPerDay || []).map((p) => ({ label: shortDay(p.date), value: p.value }));
  const totalViews = viewPoints.reduce((n, p) => n + p.value, 0);
  const spread = stats?.ratings || { average: 0, total: 0, five: 0, four: 0, three: 0, two: 0, one: 0 };
  const activity = stats?.activity || [];

  return (
    <div className="tdash">
      <div className="td-head">
        <p className="tiny muted">Good Morning</p>
        <h2 className="page-title" style={{ fontSize: 19 }}>Dashboard</h2>
      </div>

      {loading && <Loader label="Loading your dashboard…" />}
      {error && <div className="alert alert-error">{reason(error)}</div>}
      {statsError && (
        <div className="alert alert-error">
          The dashboard numbers could not be loaded: {reason(statsError)}.
          The charts and the completed count stay empty until this works.
        </div>
      )}

      <div className="td-stats">
        {tiles.map((s) => (
          <div className="td-stat" key={s.label}>
            <img src={`/icons/${s.icon}.svg`} alt="" width="34" />
            <div className="td-stat-body">
              <span className="td-stat-num">{s.num}</span>
              <span className="td-stat-label">{s.label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="td-row">
        <section className="td-card">
          <header className="td-cardhead">
            <span>Recent Activity</span>
            <span className="td-dd">Today</span>
          </header>
          <div className="td-activity">
            {activity.length === 0 && <p className="td-act-empty">No activity yet. Ratings and messages will appear here.</p>}
            {activity.map((a, i) => (
              <div className="td-act" key={`${a.kind}-${i}-${a.at}`}>
                <span className="td-act-dot" />
                <div>
                  <p className="td-act-text">{a.text}</p>
                  <p className="td-act-time">{relative(a.at)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="td-card">
          <header className="td-cardhead">
            <span>Revenue</span>
            <span className="td-dd">Per course</span>
          </header>
          <AreaChart error={chartError} points={revenuePoints} width={340} height={150} format={(v) => compact(v)} />
        </section>

        <section className="td-card">
          <header className="td-cardhead">
            <span>Profile View</span>
            <span className="td-dd">Last 18 days</span>
          </header>
          <BarChart error={chartError} points={viewPoints} width={340} height={150} />
          <div className="td-foot">
            <b>{totalViews}</b>
            <span>views of your courses</span>
          </div>
        </section>
      </div>

      <div className="td-row td-row2">
        <section className="td-card">
          <header className="td-cardhead">
            <span>Overall Course Rating</span>
            <span className="td-dd">{spread.total} ratings</span>
          </header>
          <div className="td-rating">
            <div className="td-rating-num">
              <b>{spread.total ? spread.average.toFixed(1) : '—'}</b>
              <span className="td-stars">{'★'.repeat(Math.round(spread.average))}{'☆'.repeat(5 - Math.round(spread.average))}</span>
              <span className="td-rating-label">Overall Rating</span>
            </div>
            <div className="td-rating-spark">
              <Sparkline error={chartError} points={ratingPoints} width={200} height={56} />
            </div>
          </div>
          <div className="td-bars">
            {[
              ['5', spread.five], ['4', spread.four], ['3', spread.three], ['2', spread.two], ['1', spread.one]
            ].map(([star, count]) => (
              <div className="td-barrow" key={star}>
                <span className="td-barstar">{star}★</span>
                <span className="td-bartrack">
                  <span
                    className="td-barfill"
                    style={{ width: `${spread.total ? Math.round((count / spread.total) * 100) : 0}%` }}
                  />
                </span>
                <span className="td-barval">{spread.total ? Math.round((count / spread.total) * 100) : 0}%</span>
              </div>
            ))}
          </div>
        </section>

        <section className="td-card">
          <header className="td-cardhead">
            <span>Course Overview</span>
            <span className="td-dd">Per course</span>
          </header>
          <TwoLine
            error={chartError}
            seriesA={studentPoints}
            seriesB={revenuePoints}
            width={520}
            height={200}
            labelA="Students"
            labelB="Revenue (EGP)"
            format={compact}
            formatB={(v) => `${compact(v)}`}
          />
        </section>
      </div>
    </div>
  );
}
