import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';

/** Create a new course, from the Figma frames 27 / 28 / 29. */
const STEPS = [
  { label: 'Basic Information', icon: '/icons/step1.svg' },
  { label: 'Advance Information', icon: '/icons/step2.svg' },
  { label: 'Curriculum', icon: '/icons/step3.svg' },
  { label: 'Publish Course', icon: '/icons/step4.svg' }
];

export default function UploadCourse() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const [step, setStep] = useState(() => Number(new URLSearchParams(search).get('step') || 0));
  const [form, setForm] = useState({
    title: '', subTitle: '', category: '', subCategory: '', topic: '', level: '', duration: '', unit: 'Day',
    description: '', price: '', goals: ['', '']
  });
  const [files, setFiles] = useState({ images: [], videos: [], files: [] });
  const [sections, setSections] = useState([{ title: 'Section name', lectures: ['', ''] }]);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit() {
    setBusy(true);
    setStatus(null);
    try {
      const body = new FormData();
      body.append('title', form.title.trim());
      body.append('subTitle', form.subTitle.trim());
      body.append('description', form.description.trim());
      if (form.category) body.append('subject', form.category.trim());
      if (form.price) body.append('price', form.price);
      if (form.level) body.append('level', form.level);
      if (form.duration) body.append('duration', form.duration);
      form.goals.map((g) => g.trim()).filter(Boolean).forEach((g) => body.append('goals', g));
      files.images.forEach((f) => body.append('images', f));
      files.videos.forEach((f) => body.append('videos', f));
      files.files.forEach((f) => body.append('files', f));

      const created = await api.createCourse(body);
      setStatus({ ok: true, text: 'Course published.' });
      if (created?.id) setTimeout(() => navigate(`/course/${created.id}`), 800);
    } catch (e) {
      setStatus({ ok: false, text: e.message });
    } finally {
      setBusy(false);
    }
  }

  const upload = (kind, label, accept, icon) => (
    <label className="cc-upload">
      <img src={icon} alt="" width="13" /> {label}
      <input type="file" accept={accept} multiple style={{ display: 'none' }}
        onChange={(e) => setFiles({ ...files, [kind]: Array.from(e.target.files || []) })} />
    </label>
  );

  return (
    <div className="cc">
      <div className="cc-stepper">
        {STEPS.map((s, i) => (
          <div key={s.label} className={`cc-step ${i === step ? 'on' : ''} ${i < step ? 'done' : ''}`}>
            {i < step
              ? <img src="/icons/step-ok.svg" alt="" width="13" />
              : <img src={s.icon} alt="" width="12" />}
            <span>{s.label}</span>
          </div>
        ))}
        <div className="cc-steptools">
          <button type="button" className="cc-ghost">Save</button>
          <button type="button" className="cc-ghost">Save &amp; Preview</button>
        </div>
      </div>

      {status && <div className={`alert ${status.ok ? 'alert-ok' : 'alert-error'}`}>{status.text}</div>}

      {step === 0 && (
        <>
          <h3 className="cc-title">Basic Information</h3>
          <div className="cc-field">
            <div className="cc-label"><span>Title</span><span>{(form.title || '').length}/80</span></div>
            <input className="cc-input" maxLength={80} placeholder="You course title" value={form.title} onChange={set('title')} />
          </div>
          <div className="cc-field">
            <div className="cc-label"><span>Subtitle</span><span>{(form.subTitle || '').length}/120</span></div>
            <input className="cc-input" maxLength={120} placeholder="You course subtitle" value={form.subTitle} onChange={set('subTitle')} />
          </div>
          <div className="cc-two">
            <div className="cc-field">
              <label className="cc-label">Course Category</label>
              <select className="cc-input" value={form.category} onChange={set('category')}>
                <option value="">Select...</option>
                <option>Math</option><option>Physics</option><option>Chemistry</option>
                <option>English</option><option>Arabic</option><option>Computer Science</option>
              </select>
            </div>
            <div className="cc-field">
              <label className="cc-label">Course Sub-category</label>
              <select className="cc-input" value={form.subCategory} onChange={set('subCategory')}>
                <option value="">Select...</option>
                <option>Algebra</option><option>Calculus</option><option>Mechanics</option>
              </select>
            </div>
          </div>
          <div className="cc-field">
            <label className="cc-label">Course Topic</label>
            <input className="cc-input" placeholder="What is primarily taught in your course?" value={form.topic} onChange={set('topic')} />
          </div>
          <div className="cc-two">
            <div className="cc-field">
              <label className="cc-label">Course Level</label>
              <select className="cc-input" value={form.level} onChange={set('level')}>
                <option value="">Select...</option>
                <option value="1">Beginner</option><option value="2">Intermediate</option><option value="3">Advanced</option>
              </select>
            </div>
            <div className="cc-field">
              <label className="cc-label">Durations</label>
              <div className="cc-dur">
                <input className="cc-input" placeholder="Course durations" value={form.duration} onChange={set('duration')} />
                <select className="cc-input" value={form.unit} onChange={set('unit')}>
                  <option>Day</option><option>Week</option><option>Month</option>
                </select>
              </div>
            </div>
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <h3 className="cc-title">Advance Informations</h3>
          <div className="cc-media">
            <div className="cc-media-block">
              <label className="cc-label">Course Thumbnail</label>
              <div className="cc-drop">
                <div className="cc-drop-icon">
                  <img src="/icons/step1.svg" alt="" width="26" />
                </div>
                <div className="cc-drop-text">
                  <p>Upload your course Thumbnail here. <b>Important</b> guidelines: 1200x800 pixels or 12:8 Ratio. Supported format: <b>jpg, jpeg, or png</b></p>
                  {upload('images', 'Upload Image', 'image/*', '/icons/set-upload.svg')}
                </div>
              </div>
            </div>
            <div className="cc-media-block">
              <label className="cc-label">Course Trailer</label>
              <div className="cc-drop">
                <div className="cc-drop-icon cc-play">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#876A9A" strokeWidth="1.2"><circle cx="12" cy="12" r="10" /><path d="M10 8.5l6 3.5-6 3.5z" /></svg>
                </div>
                <div className="cc-drop-text">
                  <p>Students who watch a well-made promo video are 5X more likely to enroll in your course. We've seen that statistic go up to 10X for exceptionally awesome videos.</p>
                  {upload('videos', 'Upload Video', 'video/*', '/icons/set-upload.svg')}
                </div>
              </div>
            </div>
          </div>

          <div className="cc-field">
            <label className="cc-label">Course Descriptions</label>
            <div className="cc-editor">
              <textarea className="cc-area" placeholder="Enter your course descriptions" value={form.description} onChange={set('description')} />
              <img className="cc-toolbar" src="/icons/edtool.svg" alt="" />
            </div>
          </div>

          <div className="cc-field">
            <div className="cc-label">
              <span>What you will teach in this course ({form.goals.filter(Boolean).length}/{form.goals.length})</span>
              <button type="button" className="cc-add" onClick={() => setForm({ ...form, goals: [...form.goals, ''] })}>+ Add new</button>
            </div>
            {form.goals.map((g, i) => (
              <div className="cc-goal" key={i}>
                <span className="cc-num">{String(i + 1).padStart(2, '0')}</span>
                <div className="cc-goal-body">
                  <input className="cc-input" maxLength={120} placeholder="What you will teach in this course..." value={g}
                    onChange={(e) => {
                      const next = [...form.goals];
                      next[i] = e.target.value;
                      setForm({ ...form, goals: next });
                    }} />
                  <span className="cc-count">{(g || '').length}/120</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h3 className="cc-title">Course Curriculum</h3>
          <div className="cc-sec">
            <div className="cc-sechead">
              <span className="cc-sechash">#</span>
              <span className="cc-seclabel">Sections 01</span>
              <input className="cc-secinput" value={sections[0].title}
                onChange={(e) => { const n = [...sections]; n[0].title = e.target.value; setSections(n); }} />
              <span className="cc-secicons">
                <img src="/icons/chose-edit.svg" alt="" width="12" />
                <img src="/icons/chose-del.svg" alt="" width="12" />
              </span>
            </div>
            {sections[0].lectures.map((l, li) => (
              <div className="cc-lect" key={li}>
                <img src="/icons/chose-drag.svg" alt="" width="9" />
                <input className="cc-lectinput" placeholder="Lecture name" value={l}
                  onChange={(e) => {
                    const n = [...sections];
                    n[0].lectures[li] = e.target.value;
                    setSections(n);
                  }} />
                <select className="cc-contents">
                  <option>Contents</option><option>Video</option><option>Attach File</option><option>Text</option>
                </select>
                <img src="/icons/chose-edit.svg" alt="" width="12" />
                <img src="/icons/chose-del.svg" alt="" width="12" />
              </div>
            ))}
            <button type="button" className="cc-addsec"
              onClick={() => { const n = [...sections]; n[0].lectures.push(''); setSections(n); }}>
              Add Sections
            </button>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h3 className="cc-title">Publish Course</h3>
          <div className="cc-two">
            <div className="cc-field">
              <label className="cc-label">Message</label>
              <input className="cc-input" placeholder="Enter course starting message here..." />
            </div>
            <div className="cc-field">
              <label className="cc-label">Congratulations Message</label>
              <input className="cc-input" placeholder="Enter your course completed message here..." />
            </div>
          </div>
          <div className="cc-field">
            <div className="cc-label">
              <span>Add Instructor (02)</span>
            </div>
            <div className="cc-search">
              <img src="/icons/hdr-search.svg" alt="" width="12" />
              <input placeholder="Search by username" />
            </div>
            <div className="cc-instructors">
              {[1, 2].map((n) => (
                <span className="cc-chip" key={n}>
                  <span className="cc-chip-av">U</span>
                  <span className="col" style={{ gap: 1 }}>
                    <b>Username</b>
                    <i>UI/UX Designer</i>
                  </span>
                  <span className="cc-chip-x">×</span>
                </span>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="cc-footer">
        <button type="button" className="cc-ghost" onClick={() => (step === 0 ? navigate('/teacher/courses') : setStep(step - 1))}>
          {step === 0 ? 'Cancel' : 'Previous'}
        </button>
        <button type="button" className="cc-next" disabled={busy}
          onClick={() => (step === 3 ? submit() : setStep(step + 1))}>
          {step === 3 ? (busy ? 'Publishing…' : 'Submit') : 'Save & Next'}
        </button>
      </div>
    </div>
  );
}
