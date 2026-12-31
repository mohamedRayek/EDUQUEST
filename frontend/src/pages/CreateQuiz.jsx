import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';

/** Create a new Quiz, from the Figma frame create-quiz. */
export default function CreateQuiz() {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([{ text: 'Example of question one ?', options: ['', '', '', ''], correct: 0 }]);
  const [status, setStatus] = useState(null);

  function patch(i, key, value) {
    setQuestions((list) => list.map((q, n) => (n === i ? { ...q, [key]: value } : q)));
  }
  function patchOption(i, oi, value) {
    setQuestions((list) => list.map((q, n) => {
      if (n !== i) return q;
      const options = [...q.options];
      options[oi] = value;
      return { ...q, options };
    }));
  }

  async function save() {
    try {
      await api.createQuiz('New quiz', 'Math');
      for (const q of questions) {
        await api.addQuestion({
          question: q.text,
          option1: q.options[0], option2: q.options[1], option3: q.options[2], option4: q.options[3],
          correctAnswer: q.options[q.correct]
        });
      }
      setStatus({ ok: true, text: 'Quiz saved.' });
    } catch (e) {
      setStatus({ ok: false, text: e.message });
    }
  }

  return (
    <div className="cq">
      <div className="cq-panel">
        <div className="cq-head">
          <span className="cq-hash">#</span>
          <span className="cq-title">Questions</span>
          <img src="/icons/quiz-trash.svg" alt="" width="13" />
        </div>
        <div className="cq-list">
          {questions.map((q, i) => (
            <div className="cq-item" key={i}>
              <span className="cq-num">{i + 1}.</span>
              <input className="cq-qtext" value={q.text} onChange={(e) => patch(i, 'text', e.target.value)} />
              <img src="/icons/quiz-edit.svg" alt="" width="12" />
              <img src="/icons/quiz-del.svg" alt="" width="12" />
            </div>
          ))}
        </div>

        <div className="cq-card">
          <input
            className="cq-cardtitle"
            value={questions[0].text}
            onChange={(e) => patch(0, 'text', e.target.value)}
          />
          {['A', 'B', 'C', 'D'].map((letter, oi) => (
            <div className={`cq-opt ${questions[0].correct === oi ? 'on' : ''}`} key={letter}>
              <span className="cq-letter">{letter}</span>
              <input
                placeholder=""
                value={questions[0].options[oi]}
                onChange={(e) => patchOption(0, oi, e.target.value)}
              />
              <span className="cq-mark" onClick={() => patch(0, 'correct', oi)} />
            </div>
          ))}
          <button type="button" className="cq-add">Add</button>
        </div>
      </div>

      <button type="button" className="cq-plus" onClick={() => setQuestions([...questions, { text: '', options: ['', '', '', ''], correct: 0 }])}>+</button>
      {status && <div className={`alert ${status.ok ? 'alert-ok' : 'alert-error'}`}>{status.text}</div>}
      <button type="button" className="cq-save" onClick={save}>Save</button>
      <div className="cq-links">
        <span>FAQs</span><span>Privacy Policy</span><span>Terms &amp; Condition</span>
      </div>
      <button type="button" hidden onClick={() => navigate('/teacher/quiz')} />
    </div>
  );
}
