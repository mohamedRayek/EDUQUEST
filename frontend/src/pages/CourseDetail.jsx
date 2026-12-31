import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import Stars from '../components/Stars.jsx';
import Loader from '../components/Loader.jsx';
import CourseCard, { priceLabel, studentLabel } from '../components/CourseCard.jsx';
import useFetch from '../lib/useFetch.js';
import { api, mediaUrl } from '../lib/api.js';
import { durationText, initials, levelText, reason } from '../lib/format.js';
import { useAuth } from '../lib/auth.jsx';
import {
  IconCheck, IconPlay, IconClock, IconUsers, IconDoc, IconLock, IconArrow, IconHeart, IconStar,
  IconCertificate, IconDevice, IconCaption, IconGlobe, IconCart, IconLink, IconMail, IconChat
} from '../components/Icons.jsx';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'curriculum', label: 'Curriculum' },
  { id: 'instructor', label: 'Instructor' },
  { id: 'review', label: 'Review' }
];

function distCounts(dist) {
  const get = (s) => Number(dist?.[`star${s}`] ?? dist?.[s] ?? dist?.[String(s)] ?? 0);
  const counts = { 5: get(5), 4: get(4), 3: get(3), 2: get(2), 1: get(1) };
  return { counts, total: Object.values(counts).reduce((n, v) => n + v, 0) };
}

/** Course detail, rebuilt from the Single Course Figma frame. */
export default function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthed, isStudent } = useAuth();
  const { data: course, loading, error } = useFetch(() => api.getCourse(id), [id]);
  const { data: distribution, reload: reloadDistribution } = useFetch(
    () => api.ratingDistribution(id), [id], { skip: !id }
  );
  const { data: allCourses } = useFetch(() => api.listCourses(), []);
  const [tab, setTab] = useState('overview');
  const [rating, setRating] = useState(0);
  const [ratingMsg, setRatingMsg] = useState(null);
  const [openVideo, setOpenVideo] = useState(null);

  async function rate(stars) {
    if (!isAuthed) return navigate('/login');
    try {
      await api.rateCourse(id, stars);
      setRating(stars);
      setRatingMsg('Thanks - your rating was saved.');
      reloadDistribution();
    } catch (e) { setRatingMsg(e.message); }
  }

  const related = useMemo(() => {
    const list = Array.isArray(allCourses) ? allCourses : [];
    if (!course) return [];
    return list.filter((c) => Number(c.id) !== Number(course.id)).slice(0, 4);
  }, [allCourses, course]);

  if (loading) return (<><Navbar /><Loader label="Loading course..." /></>);
  if (error) {
    return (
      <>
        <Navbar />
        <div className="container" style={{ padding: '60px 0' }}>
          <div className="card center col gap-12" style={{ padding: 40 }}>
            <h2>Course not found</h2>
            <p className="small muted">{reason(error)}</p>
            <Link to="/courses" className="btn btn-primary btn-sm">Back to courses</Link>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  const image = mediaUrl(course.images?.[0]?.url);
  const videos = course.videos || [];
  const files = course.files || [];
  // The API returns the instructor both as a nested object (legacy) and as flat
  // teacherId/teacherName/teacherSubject fields; accept either shape.
  const teacher = course.teacher
    || (course.teacherId ? { id: course.teacherId, name: course.teacherName, subject: course.teacherSubject } : null);
  const price = Number(course.discount) > 0 && Number(course.discount) < Number(course.price)
    ? Number(course.price) - Number(course.discount)
    : Number(course.price || 0);
  const hasDiscount = price < Number(course.price || 0);
  const off = hasDiscount ? Math.round((1 - price / Number(course.price)) * 100) : 0;
  const { counts, total: ratingTotal } = distCounts(distribution);
  const buy = () => navigate(isAuthed ? `/course/${id}/payment` : '/login');

  return (
    <>
      <Navbar />
      <div className="container">
        <p className="cd-crumb2">
          <Link to="/">Home</Link><span>&gt;</span>
          <Link to="/courses">{course.subject || 'Courses'}</Link>
          {teacher?.name && <><span>&gt;</span>{teacher.name}</>}
        </p>

        <h1 className="cd-title">{course.title}</h1>
        {course.subTitle && <p className="cd-sub2">{course.subTitle}</p>}

        <div className="cd-metarow">
          <div className="cd-by2">
            <div className="avatar" style={{ width: 34, height: 34, fontSize: 12 }}>
              {initials(teacher?.name || 'Instructor')}
            </div>
            <div>
              <p className="lbl">Created by:</p>
              <p className="who">{teacher?.name || 'EDUQUEST'}</p>
            </div>
          </div>
          <div className="cd-rating2">
            <Stars value={course.rate} size={15} />
            <b>{Number(course.rate || 0).toFixed(1)}</b>
            <span>({ratingTotal || 0} Rating)</span>
          </div>
        </div>

        <div className="cd-grid">
          <div>
            <div className="cd-media">
              {image ? <img src={image} alt={course.title} /> : <div className="ph" />}
              <button className="cd-play" aria-label="Play preview" onClick={() => navigate(isAuthed ? `/course/${id}/watch` : '/login')}>
                <IconPlay width={22} height={22} />
              </button>
            </div>

            <div className="cd-tabsbar">
              {TABS.map((t) => (
                <button key={t.id} type="button" className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>

            {tab === 'overview' && (
              <>
                <div className="cd-panel">
                  <h3>Description</h3>
                  <p className="slate" style={{ marginTop: 12, fontSize: 12.5, lineHeight: 1.75, whiteSpace: 'pre-line' }}>
                    {course.description || 'No description was added to this course yet.'}
                  </p>
                </div>

                {course.goals?.length > 0 && (
                  <div className="cd-panel">
                    <h3>What you will learn</h3>
                    <div className="grid-2" style={{ gap: 12, marginTop: 14 }}>
                      {course.goals.map((g, i) => (
                        <span key={i} className="row gap-8 small slate" style={{ alignItems: 'flex-start' }}>
                          <IconCheck width={15} height={15} style={{ color: 'var(--orange)', flex: 'none', marginTop: 2 }} />
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {course.requirements?.length > 0 && (
                  <div className="cd-panel">
                    <h3>Requirements</h3>
                    <ul className="col gap-8" style={{ marginTop: 14 }}>
                      {course.requirements.map((r, i) => (
                        <li key={i} className="row gap-8 small slate">
                          <span style={{ width: 5, height: 5, borderRadius: 3, background: 'var(--orange)', flex: 'none' }} />
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}

            {tab === 'curriculum' && (
              <div className="cd-panel">
                <div className="between">
                  <h3>Curriculum</h3>
                  <span className="tiny muted">{videos.length} lessons</span>
                </div>
                {videos.length === 0 ? (
                  <p className="small muted" style={{ marginTop: 14 }}>No lessons have been uploaded yet.</p>
                ) : (
                  <table className="table" style={{ marginTop: 14 }}>
                    <thead>
                      <tr><th style={{ width: 46 }}>#</th><th>Lesson</th><th style={{ width: 90 }}>Type</th><th style={{ width: 90 }} /></tr>
                    </thead>
                    <tbody>
                      {videos.map((v, i) => (
                        <tr key={v.id ?? i}>
                          <td className="muted">{String(i + 1).padStart(2, '0')}</td>
                          <td>
                            <span className="bold">{v.title || `Lesson ${i + 1}`}</span>
                            {openVideo === i && v.url && (
                              <video controls src={mediaUrl(v.url)} style={{ width: '100%', marginTop: 10, background: '#000' }} />
                            )}
                          </td>
                          <td className="small muted">Video</td>
                          <td>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpenVideo(openVideo === i ? null : i)}>
                              {i === 0 ? <IconPlay width={12} height={12} /> : <IconLock width={12} height={12} />}
                              {i === 0 ? 'Preview' : 'Locked'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {files.length > 0 && (
                  <>
                    <hr className="divider" />
                    <h4 style={{ fontSize: 13 }}>Course files</h4>
                    <ul className="col gap-8" style={{ marginTop: 12 }}>
                      {files.map((f, i) => (
                        <li key={f.id ?? i}>
                          <a className="between card-flat" style={{ padding: '11px 14px', background: 'var(--field)' }} href={mediaUrl(f.url)} target="_blank" rel="noreferrer">
                            <span className="row gap-10 small"><IconDoc width={15} height={15} style={{ color: 'var(--orange)' }} />{f.name || `File ${i + 1}`}</span>
                            <span className="tiny muted">Open</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}

            {tab === 'instructor' && (
              <div className="cd-panel">
                <h3>Instructor</h3>
                {teacher?.name ? (
                  <div className="row gap-16" style={{ marginTop: 16 }}>
                    <div className="avatar" style={{ width: 64, height: 64, fontSize: 20 }}>{initials(teacher.name)}</div>
                    <div>
                      <p className="bold">{teacher.name}</p>
                      <p className="small muted">{teacher.subject || 'Instructor'}</p>
                      <div className="row gap-8" style={{ marginTop: 6 }}>
                        <Stars value={teacher.rate} size={12} />
                        <span className="tiny muted">{Number(teacher.rate || 0).toFixed(1)} instructor rating</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="small muted" style={{ marginTop: 14 }}>No instructor is attached to this course.</p>
                )}
                {teacher?.bio && <p className="small slate" style={{ marginTop: 14 }}>{teacher.bio}</p>}
              </div>
            )}

            {tab === 'review' && (
              <div className="cd-panel">
                <h3>Student feedback</h3>
                <div className="row gap-24" style={{ marginTop: 16, alignItems: 'center' }}>
                  <div style={{ textAlign: 'center', minWidth: 90 }}>
                    <p style={{ fontSize: 32, fontWeight: 600, color: 'var(--navy)', lineHeight: 1 }}>{Number(course.rate || 0).toFixed(1)}</p>
                    <Stars value={course.rate} size={13} />
                    <p className="tiny muted">{ratingTotal} ratings</p>
                  </div>
                  <div className="grow col gap-8">
                    {[5, 4, 3, 2, 1].map((s) => {
                      const pct = ratingTotal ? Math.round((counts[s] / ratingTotal) * 100) : 0;
                      return (
                        <div key={s} className="row gap-8">
                          <span className="tiny muted" style={{ width: 34 }}>{s} star</span>
                          <div className="bar grow"><span style={{ width: `${pct}%` }} /></div>
                          <span className="tiny muted" style={{ width: 32, textAlign: 'right' }}>{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                {isStudent && (
                  <>
                    <hr className="divider" />
                    <p className="small bold">Rate this course</p>
                    <div className="row gap-4" style={{ marginTop: 8 }}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button key={s} type="button" onClick={() => rate(s)} className="star-btn" style={{ color: s <= rating ? 'var(--orange)' : 'var(--line-strong)' }} aria-label={`${s} stars`}>
                          <IconStar filled={s <= rating} width={22} height={22} />
                        </button>
                      ))}
                    </div>
                    {ratingMsg && <p className="tiny muted" style={{ marginTop: 8 }}>{ratingMsg}</p>}
                  </>
                )}
                <hr className="divider" />
                <p className="tiny muted">
                  The API returns the star distribution only (GET /courses/ratings/&#123;id&#125;/distribution), so written reviews are not shown.
                </p>
              </div>
            )}

            {related.length > 0 && (
              <div style={{ marginTop: 34 }}>
                <h3 className="section-head sm" style={{ textAlign: 'left' }}>Related courses</h3>
                <div className="grid-4" style={{ marginTop: 16 }}>
                  {related.map((c) => <CourseCard key={c.id} course={c} />)}
                </div>
              </div>
            )}
          </div>

          <aside className="cd-buy2">
            <div className="top">
              <div className="cd-price2">
                <span className="now">{`${Number.isInteger(price) ? price : price.toFixed(2)} LE`}</span>
                {hasDiscount && <span className="was">{`${Number.isInteger(Number(course.price)) ? Number(course.price) : Number(course.price).toFixed(2)} EGP`}</span>}
                {hasDiscount && <span className="off-badge">{off}% OFF</span>}
              </div>
              {hasDiscount && (
                <p className="cd-deadline"><IconClock width={12} height={12} /> Limited-time price</p>
              )}
            </div>

            <div className="cd-specs">
              <div className="r">
                <span><IconClock width={13} height={13} /> Course Duration</span>
                <b>{durationText(course.duration) || '-'}</b>
              </div>
              <div className="r">
                <span><IconPlay width={12} height={12} /> Number of Lessons</span>
                <b>{videos.length}</b>
              </div>
              <div className="r">
                <span><IconUsers width={13} height={13} /> Students Enrolled</span>
                <b>{studentLabel(course.studentNumber)}</b>
              </div>
              <div className="r">
                <span><IconStar width={13} height={13} /> Course Level</span>
                <b>{levelText(course.level) || '-'}</b>
              </div>
            </div>

            <div className="acts">
              <button className="btn btn-primary btn-block" onClick={buy}>
                <IconCart width={15} height={15} /> Add To Cart
              </button>
              <button className="btn btn-light btn-block" onClick={buy}>Buy Now</button>
              <div className="two">
                <button className="btn btn-ghost" onClick={() => navigate('/student/wishlist')}>Add To Wishlist</button>
                <button className="btn btn-ghost" onClick={buy}>Gift Course</button>
              </div>
            </div>
            <p className="cd-note">Note: all course have 30-days money-back guarantee</p>

            <div className="cd-incl">
              <h4>This course includes:</h4>
              <ul>
                <li><IconClock width={14} height={14} /> Lifetime access</li>
                <li><IconDoc width={14} height={14} /> {files.length} downloadable resources</li>
                <li><IconCertificate width={14} height={14} /> Shareable certificate of completion</li>
                <li><IconDevice width={14} height={14} /> Access on mobile, tablet and TV</li>
                <li><IconCaption width={14} height={14} /> Subtitles</li>
                <li><IconGlobe width={14} height={14} /> 100% online course</li>
              </ul>
            </div>

            <div className="cd-share">
              <h4 style={{ fontSize: 12.5 }}>Share this course:</h4>
              <div className="icons">
                <button type="button" title="Copy link" onClick={() => { try { navigator.clipboard?.writeText(window.location.href); } catch { /* clipboard blocked */ } }}>
                  <IconLink width={14} height={14} />
                </button>
                <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noreferrer" title="Share on X"><span style={{ fontSize: 12, fontWeight: 700 }}>X</span></a>
                <a href={`mailto:?subject=${encodeURIComponent(course.title)}&body=${encodeURIComponent(window.location.href)}`} title="Email"><IconMail width={14} height={14} /></a>
                <a href={`https://wa.me/?text=${encodeURIComponent(course.title + ' ' + window.location.href)}`} target="_blank" rel="noreferrer" title="WhatsApp"><IconChat width={14} height={14} /></a>
              </div>
            </div>
          </aside>
        </div>
      </div>
      <div style={{ height: 56 }} />
      <Footer />
    </>
  );
}
