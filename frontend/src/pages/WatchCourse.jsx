import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import Loader from '../components/Loader.jsx';
import useFetch from '../lib/useFetch.js';
import { api, mediaUrl } from '../lib/api.js';
import { durationText, reason } from '../lib/format.js';

/**
 * Watch Course, rebuilt from the Figma frame 07_Watch_Course.
 * The frame is a full-bleed layout (1920 wide, 32px margins, video 1229 + column 602),
 * so every measurement below is the frame's own px x 0.75 to fill a 1440 window.
 * All icons are the frame's vectors, lifted into public/icons/watch-*.svg.
 */

const SECTIONS = [
  { name: 'Getting Started', lectures: 4, time: '51m', finish: '25% finish (1/4)', open: true },
  { name: 'Lesson 1', lectures: 52, time: '5m 49m' },
  { name: 'Lesson 2', lectures: 43, time: '51m' },
  { name: 'Lesson 3', lectures: 137, time: '10h 6m' },
  { name: 'Revision & Test', lectures: 21, time: '38m' }
];

const FALLBACK_ITEMS = ['Who I am?', '1. Introduction in math', '2. Introduction in math', '3. Introduction in math'];

export default function WatchCourse() {
  const { id } = useParams();
  const { data: course, loading, error } = useFetch(() => api.getCourse(id), [id]);
  const [open, setOpen] = useState(0);
  const [active, setActive] = useState(1);
  const [tab, setTab] = useState('desc');
  const [playing, setPlaying] = useState(false);
  const [review, setReview] = useState(false);
  const [stars, setStars] = useState(4);
  const [feedback, setFeedback] = useState('');
  const [msg, setMsg] = useState(null);

  async function submitReview() {
    try {
      await api.rateCourse(id, stars);
      setReview(false);
      setMsg('Thanks - your review was saved.');
    } catch (e) { setMsg(e.message); }
  }

  const videos = useMemo(() => course?.videos || [], [course]);
  const poster = mediaUrl(course?.images?.[0]?.url);
  const lesson = videos[active] || videos[0];
  const items = videos.length ? videos.map((v) => v.title || 'Lesson') : FALLBACK_ITEMS;
  const lectures = course?.lessonNumber ?? items.length;
  const total = durationText(course?.duration) || '19h 37m';

  if (loading) return <><Navbar /><Loader label="Opening the lesson…" /></>;
  if (error) {
    return (
      <>
        <Navbar />
        <div className="watch">
          <div className="card center col gap-12" style={{ padding: 40 }}>
            <div className="alert alert-error">{reason(error)}</div>
            <Link to="/student/courses" className="btn btn-ghost btn-sm">Back to my courses</Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="watch">
        <div className="wbar">
          <Link to={`/course/${id}`} className="wback" aria-label="Back to the course">
            <img src="/icons/watch-back.svg" alt="" width="20" height="20" />
          </Link>
          <div className="wbar-txt">
            <div className="wbar-title">{course.title}</div>
            <div className="wbar-meta">
              <span><img src="/icons/watch-sect.svg" alt="" width="14" /> {SECTIONS.length} Sections</span>
              <span><img src="/icons/watch-lect.svg" alt="" width="13" /> {lectures} lectures</span>
              <span><img src="/icons/watch-clock.svg" alt="" width="12" /> {total}</span>
            </div>
          </div>
          <div className="wbar-acts">
            <button className="wbtn wbtn-white" type="button" onClick={() => { setReview(true); setMsg(null); }}>Write A Review</button>
            <button className="wbtn wbtn-purple" type="button">Next Lecture</button>
          </div>
        </div>

        <div className="wgrid">
          <div className="wmain">
            <div className="wvideo">
              {poster ? <img src={poster} alt="" className="wposter" /> : <div className="wposter ph" />}
              <div className="wprogress"><i style={{ width: '18%' }} /></div>
              <div className="wctrl">
                <button type="button" className="wico" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause' : 'Play'}>
                  <img src={playing ? '/icons/watch-pause.svg' : '/icons/watch-play.svg'} alt="" width="13" height="16" />
                </button>
                <button type="button" className="wico" aria-label="Skip back">
                  <img src="/icons/watch-skip.svg" alt="" width="13" height="16" style={{ transform: 'scaleX(-1)' }} />
                </button>
                <button type="button" className="wico" aria-label="Skip forward">
                  <img src="/icons/watch-skip.svg" alt="" width="13" height="16" />
                </button>
                <span className="wtime">1:25 / 9:15</span>
                <span className="wctrl-right">
                  <button type="button" className="wico" aria-label="Volume"><img src="/icons/watch-volume.svg" alt="" width="16" height="18" /></button>
                  <button type="button" className="wico" aria-label="Captions"><img src="/icons/watch-captions.svg" alt="" width="19" height="19" /></button>
                  <button type="button" className="wico" aria-label="Settings"><img src="/icons/watch-settings.svg" alt="" width="19" height="19" /></button>
                  <button type="button" className="wico" aria-label="Fullscreen"><img src="/icons/watch-full.svg" alt="" width="15" height="15" /></button>
                </span>
              </div>
            </div>

            <h1 className="wlesson">{lesson?.title || items[1] || course.title}</h1>

            <div className="wrow">
              <div className="wstudents">
                <span className="wavatars">
                  {['A', 'S', 'M', 'K', 'R'].map((ch, i) => (
                    <i key={ch} style={{ zIndex: 5 - i }}>{ch}</i>
                  ))}
                </span>
                <span className="wnum">{course.studentNumber ?? '—'}</span>
                <span className="wlabel">Students watching</span>
              </div>
              <div className="wstats">
                <span>Last updated: Oct 26, 2020</span>
                <span>Comments: 154</span>
              </div>
            </div>

            <div className="wtabs">
              <button type="button" className={tab === 'desc' ? 'on' : ''} onClick={() => setTab('desc')}>Description</button>
              <button type="button" className={tab === 'notes' ? 'on' : ''} onClick={() => setTab('notes')}>Lectures Notes</button>
              <button type="button" className={tab === 'files' ? 'on' : ''} onClick={() => setTab('files')}>
                Attach File <span className="wbadge">01</span>
              </button>
              <button type="button" className={tab === 'comments' ? 'on' : ''} onClick={() => setTab('comments')}>Comments</button>
            </div>

            <h2 className="wsec-h">{tab === 'desc' ? 'Lectures Description' : tab === 'notes' ? 'Lectures Notes' : tab === 'files' ? 'Attach File' : 'Comments'}</h2>
            {tab === 'desc' && <p className="wtext">{course.description || 'No description yet.'}</p>}
            {tab === 'notes' && (
              <ul className="wlist">
                {(course.files || []).map((f) => <li key={f.id}>{f.name}</li>)}
                {(!course.files || course.files.length === 0) && <li className="muted">No notes uploaded yet.</li>}
              </ul>
            )}
            {tab === 'files' && (
              <ul className="wlist">
                {(course.files || []).map((f) => <li key={f.id}>{f.name}</li>)}
                {(!course.files || course.files.length === 0) && <li className="muted">No files attached yet.</li>}
              </ul>
            )}
            {tab === 'comments' && <p className="wtext muted">Comments will appear here once students start discussing this lesson.</p>}
          </div>

          <aside className="wside">
            <div className="wside-head">
              <span className="wside-title">Course Contents</span>
              <span className="wside-done">15% Completed</span>
            </div>
            <div className="wside-bar"><i style={{ width: '15%' }} /></div>

            <div className="wcard">
              {SECTIONS.map((s, si) => {
                const isOpen = open === si;
                return (
                  <div className="wsec" key={s.name}>
                    <button type="button" className="wsec-head" onClick={() => setOpen(isOpen ? -1 : si)}>
                      <img src="/icons/watch-chev.svg" alt="" width="11" />
                      <span className="wsec-name">{s.name}</span>
                      <span className="wsec-meta">
                        <span><img src="/icons/watch-play-sm.svg" alt="" width="13" /> {s.lectures} lectures</span>
                        <span><img src="/icons/watch-clock.svg" alt="" width="12" /> {s.time}</span>
                        {s.finish && <span className="wfinish">{s.finish}</span>}
                      </span>
                    </button>
                    {isOpen && (
                      <ul className="witems">
                        {(si === 0 ? items : items.slice(0, 3)).map((t, i) => {
                          const on = si === 0 && i === active;
                          return (
                            <li key={`${t}-${i}`}>
                              <button type="button" className={'witem' + (on ? ' on' : '')} onClick={() => setActive(i)}>
                                <span className="wcheck" />
                                <span className="witem-title">{t}</span>
                                <span className="witem-time">
                                  {on ? <img src="/icons/watch-pause.svg" alt="" width="8" height="10" /> : <img src="/icons/watch-play-sm.svg" alt="" width="13" />}
                                  07:31
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
      <Footer />

      {review && (
        <div className="wmodal-veil" role="dialog" aria-modal="true" aria-label="Write a Review">
          <div className="wmodal">
            <div className="wmodal-head">
              <span>Write a Review</span>
              <button type="button" className="wclose" onClick={() => setReview(false)} aria-label="Close">×</button>
            </div>
            <div className="wmodal-body">
              <div className="wrate">
                <b>{stars}.0</b>
                <span>{stars >= 4 ? '(Good/Amazing)' : stars === 3 ? '(Good)' : '(Fair)'}</span>
              </div>
              <div className="wstars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" className={'wstar' + (n <= stars ? ' on' : '')} onClick={() => setStars(n)} aria-label={`${n} stars`}>
                    <span style={{ '--s': `url(${n <= stars ? '/icons/star.svg' : '/icons/star-outline.svg'})` }} />
                  </button>
                ))}
              </div>
              <label className="wflabel" htmlFor="wfeedback">Feedback</label>
              <textarea id="wfeedback" className="wfeedback" placeholder="Write down your feedback here..." value={feedback} onChange={(e) => setFeedback(e.target.value)} />
            </div>
            <div className="wmodal-foot">
              <button type="button" className="wbtn wbtn-cancel" onClick={() => setReview(false)}>Cancel</button>
              <button type="button" className="wbtn wbtn-submit" onClick={submitReview}>
                Submit Review
                <span className="warrow" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
