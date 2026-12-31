import { useNavigate } from 'react-router-dom';

/** The score card, from the Figma frame the-score. */
export default function Score() {
  const navigate = useNavigate();
  const score = Number(new URLSearchParams(window.location.search).get('score') || 4);

  return (
    <div className="score-wrap">
      <div className="score-card">
        <div className="score-art">
          <span className="score-hill a" /><span className="score-hill b" />
          <span className="score-dot d1" /><span className="score-dot d2" /><span className="score-dot d3" />
        </div>
        <div className="score-ball">
          <span className="score-label">Your score</span>
          <span className="score-value">{score}</span>
        </div>
        <button type="button" className="score-done" onClick={() => navigate('/student/courses')}>Complete</button>
      </div>
    </div>
  );
}
