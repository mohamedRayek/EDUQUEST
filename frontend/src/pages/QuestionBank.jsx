import { reason } from '../lib/format.js';
import { useEffect, useState } from 'react';
import Loader from '../components/Loader.jsx';
import useFetch from '../lib/useFetch.js';
import { api } from '../lib/api.js';

/** Question Bank, from the Figma frame question-bank. */
const SUBJECTS = ['Math', 'English', 'Physics', 'Chemistry', 'Arabic', 'Biology', 'History', 'Computer Science'];

export default function QuestionBank() {
  const [subject, setSubject] = useState('Math');
  const { data, loading, error } = useFetch(() => api.questionBank(subject), [subject]);
  const questions = Array.isArray(data) ? data : [];

  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <div className="qb">
      <h2 className="qb-title">Question Bank</h2>
      <div className="qb-grid">
        {SUBJECTS.map((s) => (
          <button
            key={s}
            type="button"
            className={`qb-pill ${subject === s ? 'on' : ''}`}
            onClick={() => setSubject(s)}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="qb-body">
        {loading && <Loader label={`Loading ${subject} questions…`} />}
        {error && <div className="alert alert-error">{reason(error)}</div>}
        {!loading && !error && questions.length === 0 && (
          <p className="qb-empty">No questions stored for {subject} yet.</p>
        )}
        {questions.map((q, i) => (
          <div className="qb-q" key={q.id || i}>
            <span className="qb-num">{String(i + 1).padStart(2, '0')}</span>
            <span>{q.question || q.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
