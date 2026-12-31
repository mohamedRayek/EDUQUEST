import { useEffect, useState } from 'react';
import Loader from '../components/Loader.jsx';
import Empty from '../components/Empty.jsx';
import useFetch from '../lib/useFetch.js';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { IconCheck, IconPlus } from '../components/Icons.jsx';
import Navbar from '../components/Navbar.jsx';

export default function Quiz() {
  const { isTeacher } = useAuth();
  const [mode, setMode] = useState('take');
  const [answers, setAnswers] = useState({});
  const [idx, setIdx] = useState(0);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const quiz = useFetch(() => api.activeQuiz(), []);
  const questions = useFetch(() => api.quizQuestions(), []);

  const list = Array.isArray(questions.data) ? questions.data : [];

  function choose(qid, value) {
    setAnswers((prev) => ({ ...prev, [qid]: value }));
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const payload = list.map((q) => ({
        questionId: q.id,
        studentAnswer: answers[q.id] ?? ''
      }));
      const res = await api.submitQuiz(payload);
      setResult(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    <Navbar />
    <div className="container quiz-page col gap-24">
      <div className="between wrap gap-12">
        <div>
          <h2 className="section-title">Quiz</h2>
          <p className="small muted">
            {quiz.data?.name ? `${quiz.data.name}${quiz.data.subject ? ` · ${quiz.data.subject}` : ''}` : 'The active quiz'}
          </p>
        </div>
        {isTeacher && (
          <div className="row gap-8">
            <button className={`chip ${mode === 'take' ? 'active' : ''}`} onClick={() => setMode('take')}>Take quiz</button>
            <button className={`chip ${mode === 'create' ? 'active' : ''}`} onClick={() => setMode('create')}>Create quiz</button>
          </div>
        )}
      </div>

      {mode === 'create' ? (
        <CreateQuiz onCreated={() => { quiz.reload(); questions.reload(); setMode('take'); }} />
      ) : (
        <>
          {(quiz.loading || questions.loading) && <Loader label="Loading the quiz…" />}

          {(quiz.error || questions.error) && (
            <div className="card center col gap-12" style={{ padding: 32 }}>
              <div className="alert alert-error">{(quiz.error || questions.error).message}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => { quiz.reload(); questions.reload(); }}>
                Try again
              </button>
            </div>
          )}

          {!quiz.loading && !questions.loading && !quiz.error && list.length === 0 && (
            <Empty title="No active quiz" hint="A teacher has to create a quiz before questions show up here." />
          )}

          {result && (
            <div className="card">
              <h3 style={{ fontSize: 18 }}>Your score</h3>
              <div className="row gap-24 mt-16 wrap">
                <div className="stat" style={{ flex: 1, minWidth: 140 }}>
                  <p className="label">Correct</p>
                  <p className="value" style={{ color: 'var(--green)' }}>{result.correctAnswers ?? result.correct ?? 0}</p>
                </div>
                <div className="stat" style={{ flex: 1, minWidth: 140 }}>
                  <p className="label">Wrong</p>
                  <p className="value" style={{ color: 'var(--red)' }}>{result.wrongAnswers ?? result.wrong ?? 0}</p>
                </div>
                <div className="stat" style={{ flex: 1, minWidth: 140 }}>
                  <p className="label">Score</p>
                  <p className="value">{result.score ?? result.totalScore ?? '—'}</p>
                </div>
              </div>
              {result.message && <p className="small muted mt-16">{result.message}</p>}
            </div>
          )}

          {list.length > 0 && !result && (() => {
            const q = list[Math.min(idx, list.length - 1)];
            const choices = q?.choices || q?.options || [];
            return (
              <div className="quiz-take">
                <h2 className="quiz-q">{q?.question || q?.text || `Question ${idx + 1}`}</h2>
                <div className="quiz-opts">
                  {choices.map((c, ci) => {
                    const value = typeof c === 'string' ? c : c.choice || c.text || c.value;
                    const picked = answers[q.id] === value;
                    return (
                      <button
                        key={ci}
                        type="button"
                        className={'quiz-opt' + (picked ? ' on' : '')}
                        onClick={() => choose(q.id, value)}
                      >
                        <span className="ql">{'ABCDEFGH'[ci] || ci + 1}.</span>
                        <span className="qv">{value}</span>
                      </button>
                    );
                  })}
                  {choices.length === 0 && (
                    <input
                      className="quiz-opt"
                      placeholder="Your answer"
                      value={answers[q.id] || ''}
                      onChange={(e) => choose(q.id, e.target.value)}
                    />
                  )}
                </div>
                {error && <div className="alert alert-error">{error}</div>}
                <div className="quiz-acts">
                  <button
                    type="button"
                    className="qback"
                    onClick={() => setIdx((i) => Math.max(0, i - 1))}
                    disabled={idx === 0}
                  >Back</button>
                  <button
                    type="button"
                    className="qcheck"
                    onClick={() => (idx < list.length - 1 ? setIdx(idx + 1) : submit())}
                    disabled={busy}
                  >Check</button>
                </div>
              </div>
            );
          })()}
        </>
      )}
    </div>
    </>
  );
}

function CreateQuiz({ onCreated }) {
  const [form, setForm] = useState({ name: '', subject: '' });
  const [question, setQuestion] = useState({ question: '', choice1: '', choice2: '', choice3: '', choice4: '', rightChoice: '' });
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      await api.createQuiz(form.name.trim(), form.subject.trim());
      setStatus({ ok: true, text: 'Quiz created. You can add questions now.' });
      onCreated?.();
    } catch (err) {
      setStatus({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function addQuestion(e) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      await api.addQuestion({
        question: question.question.trim(),
        choice1: question.choice1,
        choice2: question.choice2,
        choice3: question.choice3,
        choice4: question.choice4,
        rightChoice: question.rightChoice
      });
      setStatus({ ok: true, text: 'Question added.' });
      setQuestion({ question: '', choice1: '', choice2: '', choice3: '', choice4: '', rightChoice: '' });
    } catch (err) {
      setStatus({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="col gap-24">
      {status && <div className={`alert ${status.ok ? 'alert-ok' : 'alert-error'}`}>{status.text}</div>}

      <form className="card" onSubmit={create}>
        <h3 style={{ fontSize: 16 }}>1. Create the quiz</h3>
        <div className="form-grid mt-16">
          <div className="field">
            <label>Quiz name</label>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Algebra midterm" />
          </div>
          <div className="field">
            <label>Subject</label>
            <input className="input" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Math" />
          </div>
        </div>
        <button className="btn btn-primary mt-16" disabled={busy}>
          <IconPlus width={15} height={15} /> Create quiz
        </button>
      </form>

      <form className="card" onSubmit={addQuestion}>
        <h3 style={{ fontSize: 16 }}>2. Add questions to the active quiz</h3>
        <div className="col gap-16 mt-16">
          <div className="field">
            <label>Question</label>
            <input className="input" required value={question.question} onChange={(e) => setQuestion({ ...question, question: e.target.value })} placeholder="What is the derivative of x²?" />
          </div>
          <div className="form-grid">
            {['choice1', 'choice2', 'choice3', 'choice4'].map((k, i) => (
              <div className="field" key={k}>
                <label>Choice {i + 1}</label>
                <input className="input" required value={question[k]} onChange={(e) => setQuestion({ ...question, [k]: e.target.value })} />
              </div>
            ))}
            <div className="field full">
              <label>Correct answer</label>
              <select className="select" required value={question.rightChoice} onChange={(e) => setQuestion({ ...question, rightChoice: e.target.value })}>
                <option value="">Pick the right choice</option>
                {['choice1', 'choice2', 'choice3', 'choice4'].map((k, i) => (
                  question[k] && <option key={k} value={question[k]}>Choice {i + 1}: {question[k]}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <button className="btn btn-navy mt-16" disabled={busy}>Add question</button>
      </form>
    </div>
  );
}
