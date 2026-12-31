import { Link } from 'react-router-dom';
import { IconStar } from './Icons.jsx';
import { mediaUrl } from '../lib/api.js';

/** "300LE" - the price format used across the Figma screens. */
export function priceLabel(value, currency = 'LE') {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 'Free';
  return `${Number.isInteger(n) ? n : n.toFixed(2)}${currency}`;
}

/** The frame's footer splits the count from the word: "265.7K" then "students". */
export function studentCount(count) {
  const n = Number(count) || 0;
  if (n >= 1000) {
    const k = n / 1000;
    return `${k >= 100 ? Math.round(k) : k.toFixed(1)}K`;
  }
  return `${n}`;
}

export function studentLabel(count) {
  const n = Number(count) || 0;
  if (n >= 1000) {
    const k = n / 1000;
    return `${k >= 100 ? Math.round(k) : k.toFixed(1)}K students`;
  }
  return `${n} students`;
}

export default function CourseCard({ course }) {
  // The API exposes the cover as imageUrl and as the images array; either works.
  const image = mediaUrl(course?.imageUrl || course?.images?.[0]?.url);
  const price = Number(course?.price ?? 0);
  const discount = Number(course?.discount ?? 0);
  const shown = discount > 0 && discount < price ? price - discount : price;

  return (
    <Link to={`/course/${course.id}`} className="course-card">
      <div className="course-thumb">
        {image ? <img src={image} alt={course.title} loading="lazy" /> : <div className="ph">Course photo</div>}
      </div>
      <div className="course-body">
        <div className="course-top">
          <span className="subject-tag">{course.subject || 'General'}</span>
          <span className="course-price">{priceLabel(shown)}</span>
        </div>
        <h3 className="course-title">{course.title}</h3>
        <div className="course-foot">
          <span className="rating">
            <IconStar filled style={{ width: 13, height: 13 }} />
            {Number(course.rate || 0).toFixed(1)}
          </span>
          <span className="students">
            {studentCount(course.studentNumber)}<em>students</em>
          </span>
        </div>
      </div>
    </Link>
  );
}
