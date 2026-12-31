import { reason } from '../lib/format.js';
import { useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import useFetch from '../lib/useFetch.js';
import { api } from '../lib/api.js';

/**
 * "Chose lecture", rebuilt from the Figma frame 07-watch-course-2.
 * Slate panel 1240x506 at 1920 (x0.75 here), heading centred, then the lecture rows.
 * The frame shows one row carrying edit and delete marks; those live in the row and
 * appear on hover, as the frame draws them on the row it is pointing at.
 */
export default function ChoseLecture() {
  const [params] = useSearchParams();
  const id = params.get('course');
  const { data: course, error } = useFetch(() => (id ? api.getCourse(id) : Promise.resolve(null)), [id]);
  const videos = course?.videos || [];
  const rows = videos.length ? videos.map((v) => v.title || 'Lecture name') : Array.from({ length: 8 }, () => 'Lecture name');

  return (
    <>
    <Navbar />
    <div className="chose">
      <div className="chose-panel">
        <h2 className="chose-title">Chose lecture</h2>
        {error && (
          <div className="alert alert-error" style={{ margin: '0 0 10px' }}>
            This course could not be loaded: {reason(error)}.
          </div>
        )}
        <ul className="chose-list">
          {rows.map((t, i) => (
            <li key={i} className="chose-row">
              <img src="/icons/chose-drag.svg" alt="" width="10" height="12" className="chose-drag" />
              <span className="chose-name">{t}</span>
              <span className="chose-acts">
                <img src="/icons/chose-edit.svg" alt="Edit" width="13" height="13" />
                <img src="/icons/chose-del.svg" alt="Delete" width="13" height="13" />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
    </>
  );
}
