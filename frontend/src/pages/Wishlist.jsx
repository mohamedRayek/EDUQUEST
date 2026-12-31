import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../components/Loader.jsx';
import Empty from '../components/Empty.jsx';
import useFetch from '../lib/useFetch.js';
import { api } from '../lib/api.js';
import { readWishlist } from '../lib/wishlist.js';
import { money, priceOf, reason } from '../lib/format.js';

/** Wishlist, from the Figma frame 14_Student_Wishlist. */
export default function Wishlist() {
  const { data, loading, error } = useFetch(() => api.listCourses(), []);
  const [ids, setIds] = useState([]);

  useEffect(() => { setIds(readWishlist()); }, []);

  const courses = (Array.isArray(data) ? data : []).filter((c) => ids.includes(Number(c.id)));

  return (
    <div className="wish">
      <h2 className="wish-title">Wishlist ({courses.length})</h2>

      {loading && <Loader label="Loading your wishlist…" />}

      {error && (
        <div className="alert alert-error">
          The wishlist could not be loaded: {reason(error)}.
        </div>
      )}

      {!loading && courses.length === 0 && (
        <Empty
          title="Your wishlist is empty"
          hint="Open any course and press Save to keep it here."
          action={<Link to="/courses" className="btn btn-primary btn-sm">Browse courses</Link>}
        />
      )}

      {courses.length > 0 && (
        <div className="wish-card">
          <div className="wish-head">
            <span>Course</span>
            <span>Prices</span>
            <span>Action</span>
          </div>
          {courses.map((c) => {
            const p = priceOf(c);
            return (
              <div className="wish-row" key={c.id}>
                <div className="wish-course">
                  <div className="wish-thumb">
                    {c.image ? <img src={c.image} alt="" /> : <span>Course photo</span>}
                  </div>
                  <div className="wish-info">
                    <span className="wish-rate">
                      <img src="/icons/star.svg" alt="" width="10" />
                      {c.rating ?? '4.6'} <span className="wish-reviews">({c.reviews ?? '451,444'} Review)</span>
                    </span>
                    <Link to={`/course/${c.id}`} className="wish-name">{c.title}</Link>
                    <span className="wish-by">Course by: {c.teacherName || c.teacher?.name || 'Instructor'}</span>
                  </div>
                </div>
                <div className="wish-price">
                  <b>{money(p.now)}</b> {p.was && <s>{money(p.was)}</s>}
                </div>
                <div className="wish-actions">
                  <Link to={`/course/${c.id}/payment`} className="wish-buy">Buy Now</Link>
                  <Link to={`/course/${c.id}/payment`} className="wish-cart">Add To Cart</Link>
                  <span className="wish-heart"><img src="/icons/wl-heart.svg" alt="" width="16" /></span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
