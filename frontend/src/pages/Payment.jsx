import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Loader from '../components/Loader.jsx';
import useFetch from '../lib/useFetch.js';
import { api, mediaUrl } from '../lib/api.js';
import { money, priceOf, reason } from '../lib/format.js';
import { IconCheck, IconPlay } from '../components/Icons.jsx';

const saved = [
  { id: 'visa', brand: 'VISA', line: '4855 **** **** 5795', holder: 'Mohamed Rayek' },
  { id: 'mc', brand: 'MC', line: '4855 **** **** 5795', holder: 'Mohamed Rayek' },
  { id: 'paypal', brand: 'P', line: 'mohamed@example.com', holder: 'PayPal' }
];

/** Checkout, rebuilt from the Payment frame. No card is charged in this build. */
export default function Payment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: course, loading, error } = useFetch(() => api.getCourse(id), [id]);
  const [method, setMethod] = useState('new');
  const [recipient, setRecipient] = useState({ name: '', email: '', gift: '' });
  const [card, setCard] = useState({ number: '', month: '', year: '', cvc: '' });
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading) return (<><Navbar /><Loader label="Loading order..." /></>);
  if (error) {
    return (
      <>
        <Navbar />
        <div className="container" style={{ padding: '60px 0' }}>
          <div className="alert alert-error">{reason(error)}</div>
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 16 }} onClick={() => navigate('/courses')}>Back to courses</button>
        </div>
      </>
    );
  }

  const price = priceOf(course);
  const subtotal = price.now;
  // No coupon is entered on this screen, so the discount line is 0 and the total is the
  // subtotal. Any discount already on the course price is inside `subtotal`, not on top.
  const discount = 0;
  const total = subtotal - discount;
  const image = mediaUrl(course.images?.[0]?.url);

  async function pay(e) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const intent = await api.createPaymentIntent(Number(id), `EDUQUEST course: ${course.title}`);
      setStatus({
        ok: true,
        message: intent?.clientSecret
          ? 'Payment intent created. The card form is not connected to a live processor in this build, so nothing was charged.'
          : 'Payment intent created. Nothing was charged in this build.'
      });
    } catch (err) {
      setStatus({ ok: false, message: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Navbar />
      <div className="container buy-wrap">
        <h1 className="buy-title">Buy the course</h1>
        <p className="crumbs">
          <Link to="/">Home</Link> / <Link to="/courses">Course</Link> / <span>{course.subject || 'Course'}</span> / <span>Buy</span>
        </p>

        <form className="buy-grid" onSubmit={pay}>
          <div className="buy-left">
            <h2 className="buy-h2">Payment</h2>

            <h3 className="buy-h3">Recipient&apos;s Information</h3>
            <label className="f-label">Recipient&apos;s Name</label>
            <input className="f-input" placeholder="Your name" value={recipient.name}
              onChange={(e) => setRecipient({ ...recipient, name: e.target.value })} />
            <label className="f-label">Recipient&apos;s Email:</label>
            <input className="f-input" type="email" placeholder="you@example.com" value={recipient.email}
              onChange={(e) => setRecipient({ ...recipient, email: e.target.value })} />
            <label className="f-label">Gift Message</label>
            <textarea className="f-input" rows={3} placeholder="Write a message (optional)" value={recipient.gift}
              onChange={(e) => setRecipient({ ...recipient, gift: e.target.value })} />

            <h3 className="buy-h3">Payment Method</h3>
            <div className="pm-list">
              {saved.map((m) => (
                <label className={`pm-row ${method === m.id ? 'on' : ''}`} key={m.id}>
                  <input type="radio" name="pm" checked={method === m.id} onChange={() => setMethod(m.id)} />
                  <span className={`pm-brand ${m.id}`}>{m.brand}</span>
                  <span className="pm-num">{m.line}</span>
                  <span className="pm-holder">{m.holder}</span>
                </label>
              ))}
              <label className={`pm-row new ${method === 'new' ? 'on' : ''}`}>
                <input type="radio" name="pm" checked={method === 'new'} onChange={() => setMethod('new')} />
                <span className="pm-num strong">New Payment Cards</span>
                {method === 'new' && <span className="pm-check"><IconCheck width={12} height={12} /></span>}
              </label>
            </div>

            {method === 'new' && (
              <div className="card-fields">
                <label className="f-label">Card Number</label>
                <input className="f-input" inputMode="numeric" placeholder="1234 5678 9012 3456" value={card.number}
                  onChange={(e) => setCard({ ...card, number: e.target.value })} />
                <div className="card-row">
                  <div>
                    <label className="f-label">Month</label>
                    <input className="f-input" placeholder="MM" value={card.month} onChange={(e) => setCard({ ...card, month: e.target.value })} />
                  </div>
                  <div>
                    <label className="f-label">Year</label>
                    <input className="f-input" placeholder="YY" value={card.year} onChange={(e) => setCard({ ...card, year: e.target.value })} />
                  </div>
                  <div>
                    <label className="f-label">CVC</label>
                    <input className="f-input" placeholder="CVC" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value })} />
                  </div>
                </div>
              </div>
            )}
          </div>

          <aside className="buy-right">
            <div className="sum-card">
              <h3 className="sum-h">Course</h3>
              <div className="sum-course">
                <div className="sum-thumb">
                  {image ? <img src={image} alt={course.title} /> : <div className="ph"><IconPlay width={16} height={16} /></div>}
                </div>
                <div className="sum-meta">
                  <p className="sum-by">Course by: {course.teacherName || course.teacher?.name || 'Instructor'}</p>
                  <p className="sum-title">{course.title}</p>
                  <p className="sum-price">{money(subtotal)}</p>
                </div>
              </div>
            </div>

            <div className="sum-card">
              <h3 className="sum-h">Order Summery</h3>
              <div className="sum-line"><span>Subtotal</span><b>{money(subtotal)}</b></div>
              <div className="sum-line"><span>Coupon Discount</span><b>{money(discount)}</b></div>
              <div className="sum-line total"><span>Total:</span><b>{money(total)}</b></div>
              <button className="btn-complete" type="submit" disabled={busy}>
                {busy ? 'Working...' : 'Complete Payment'}
              </button>
              {status && <p className={status.ok ? 'small ok' : 'small err'} style={{ marginTop: 12 }}>{status.message}</p>}
            </div>
          </aside>
        </form>
      </div>
    </>
  );
}
