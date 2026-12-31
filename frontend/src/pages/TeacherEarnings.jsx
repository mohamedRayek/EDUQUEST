import { useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../components/Loader.jsx';
import useFetch from '../lib/useFetch.js';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { priceOf, reason } from '../lib/format.js';
import { IconWallet, IconBook, IconUsers, IconPlus } from '../components/Icons.jsx';

function Statistic({ rows, error }) {
  // Drawn at the size the card actually renders, so the labels keep their px.
  const w = 470, h = 200, pad = { l: 56, r: 10, t: 14, b: 26 };
  const inner = { w: w - pad.l - pad.r, h: h - pad.t - pad.b };
  const values = rows.map((r) => r.total);
  const max = Math.max(...values, 1);
  const step = rows.length > 1 ? inner.w / (rows.length - 1) : inner.w;
  const pts = values.map((v, i) => [pad.l + i * step, pad.t + inner.h - (v / max) * inner.h]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${pad.l + inner.w},${pad.t + inner.h} L${pad.l},${pad.t + inner.h} Z`;
  const ticks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label="Revenue per course">
      <defs>
        <linearGradient id="revfill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#876a9a" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#876a9a" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {ticks.map((t, i) => {
        const y = pad.t + inner.h * (1 - t);
        return (
          <g key={i}>
            <line x1={pad.l} y1={y} x2={w - pad.r} y2={y} stroke="#E9EAF0" strokeWidth="1" />
            <text x={pad.l - 8} y={y + 3} textAnchor="end" fontSize="8" fill="#8496A8">
              {Math.round(max * t).toLocaleString()}
            </text>
          </g>
        );
      })}
      {rows.length === 0 && !error && (
        <>
          <line x1={pad.l} y1={pad.t + inner.h} x2={w - pad.r} y2={pad.t + inner.h} stroke="#876A9A" strokeWidth="2" />
          <text x={pad.l + inner.w / 2} y={pad.t + inner.h / 2} textAnchor="middle" fontSize="11" fill="#8496A8">
            No revenue yet - this account has no courses with sales.
          </text>
        </>
      )}
      {rows.length === 0 && error && (
        <text x={pad.l + inner.w / 2} y={pad.t + inner.h / 2} textAnchor="middle" fontSize="11" fill="#B4443C">
          Could not load revenue: {error}
        </text>
      )}
      {rows.length === 1 && (
        <line x1={pad.l} y1={pts[0][1]} x2={w - pad.r} y2={pts[0][1]} stroke="#876A9A" strokeWidth="2" />
      )}
      {rows.length > 1 && <path d={area} fill="url(#revfill)" />}
      {rows.length > 1 && <path d={line} fill="none" stroke="#876A9A" strokeWidth="2" strokeLinejoin="round" />}
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3" fill="#876A9A" />)}
      {rows.map((r, i) => (
        <text
          key={i}
          x={pad.l + i * step}
          y={h - 8}
          textAnchor={rows.length === 1 ? 'middle' : i === 0 ? 'start' : i === rows.length - 1 ? 'end' : 'middle'}
          fontSize="9"
          fill="#8496A8"
        >
          {r.short}
        </text>
      ))}
      {rows.length === 0 && (
        <text x={w / 2} y={h / 2} textAnchor="middle" fontSize="11" fill="#8496A8">No revenue yet</text>
      )}
    </svg>
  );
}

/** Instructor Earnings, rebuilt from the Instructor_Earning Figma frame. */
const egp = (n) => `${Math.round(Number(n) || 0).toLocaleString('en-US')} EGP`;

export default function TeacherEarnings() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch(() => api.listCourses(), []);
  const mine = (Array.isArray(data) ? data : []).filter(
    (c) => Number(c.teacherId ?? c.teacher?.id) === Number(user?.userId)
  );

  const rows = mine.map((c) => ({
    id: c.id,
    title: c.title,
    short: (c.title || 'Course').split(' ').slice(0, 2).join(' ').replace(/[^A-Za-z0-9)]+$/, ''),
    students: c.studentNumber || 0,
    price: priceOf(c).now,
    total: priceOf(c).now * (c.studentNumber || 0)
  }));
  const total = rows.reduce((n, r) => n + r.total, 0);

  // Money and cards come from /wallet: balance is payments minus withdrawals.
  const { data: walletData, error: walletError } = useFetch(() => api.wallet(), []);
  const { data: historyData, error: historyError } = useFetch(() => api.withdrawals(), []);
  const wallet = walletData || null;
  // Nothing here is allowed to look like a real number when the request failed:
  // money reads "—" and the reason is printed.
  const money = (v) => (walletError || v == null ? '—' : egp(v));
  const history = Array.isArray(historyData) ? historyData : [];
  const cards = wallet && Array.isArray(wallet.cards) ? wallet.cards : [];
  const balance = wallet && !walletError ? wallet.balance : null;

  const [amount, setAmount] = useState('');
  const [cardForm, setCardForm] = useState({ brand: 'VISA', last4: '', expMonth: '', expYear: '', holder: '' });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [refresh, setRefresh] = useState(0);

  const doWithdraw = async () => {
    const value = Number(amount);
    if (!value || value <= 0) { setNote({ kind: 'error', text: 'Enter an amount to withdraw.' }); return; }
    setBusy(true);
    try {
      await api.withdraw(value, 'CARD');
      setAmount('');
      setNote({ kind: 'ok', text: 'Withdrawal requested. It is listed below as pending.' });
      setRefresh((n) => n + 1);
      window.location.reload();
    } catch (e) {
      setNote({ kind: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const doAddCard = async () => {
    setBusy(true);
    try {
      await api.addCard({
        brand: cardForm.brand,
        last4: cardForm.last4,
        expMonth: Number(cardForm.expMonth),
        expYear: Number(cardForm.expYear),
        holder: cardForm.holder
      });
      setCardForm({ brand: 'VISA', last4: '', expMonth: '', expYear: '', holder: '' });
      setNote({ kind: 'ok', text: 'Card saved.' });
      window.location.reload();
    } catch (e) {
      setNote({ kind: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="col gap-24">
      <div className="page-head">
        <p className="tiny muted">Good Morning</p>
        <h2 className="page-title" style={{ fontSize: 19 }}>Earning</h2>
      </div>

      {loading && <Loader label="Calculating..." />}
      {error && <div className="alert alert-error">{reason(error)}</div>}
      {walletError && (
        <div className="alert alert-error">
          The wallet could not be loaded: {reason(walletError)}. Revenue, balance and
          withdrawals show "—" rather than a number nobody can trust.
        </div>
      )}
      {historyError && !walletError && (
        <div className="alert alert-error">
          The withdrawal history could not be loaded: {reason(historyError)}.
        </div>
      )}

      <div className="earn-tiles">
        {[
          { icon: IconWallet, tint: '#FFEEE8', color: '#FF6636', value: money(wallet?.totalEarned), label: 'Total Revenue' },
          { icon: IconBook, tint: '#EBEBFF', color: '#6B5BD2', value: money(wallet?.balance), label: 'Current Balance' },
          { icon: IconUsers, tint: '#FFF0F0', color: '#E2574C', value: money(wallet?.withdrawn), label: 'Total Withdrawals' },
          { icon: IconPlus, tint: '#E1F7E3', color: '#2F9E44', value: money(wallet?.todayRevenue), label: 'Today Revenue' }
        ].map((t) => (
          <div className="earn-tile" key={t.label}>
            <span className="ico" style={{ background: t.tint, color: t.color }}><t.icon width={26} height={26} /></span>
            <div>
              <p className="num">{t.value}</p>
              <p className="lbl">{t.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="earn-grid">
        <div className="card earn-panel">
          <div className="between">
            <h3>Statistic</h3>
            <span className="tiny muted">Revenue per course</span>
          </div>
          <Statistic rows={rows} error={error ? reason(error) : null} />
        </div>

        <div className="card earn-panel">
          <div className="between">
            <h3>Cards</h3>
            <span className="tiny muted">Saved</span>
          </div>
          {walletError && <p className="chart-error">Cards could not be loaded: {reason(walletError)}.</p>}
          {!walletError && cards.length === 0 && (
            <p className="tiny muted" style={{ margin: '10px 0 6px' }}>No card saved yet.</p>
          )}
          {cards.map((c) => (
            <div className="pay-row" key={c.id} style={{ marginTop: 8 }}>
              <span className="pm">{c.brand}</span>
              <span className="small">•••• {c.last4}</span>
              <span className="tiny muted">{String(c.expMonth).padStart(2, '0')}/{String(c.expYear).slice(-2)}</span>
              <button
                type="button"
                className="cc-chip-x"
                style={{ marginLeft: 'auto' }}
                aria-label={`Remove card ending ${c.last4}`}
                onClick={async () => { await api.deleteCard(c.id); window.location.reload(); }}
              >
                ×
              </button>
            </div>
          ))}
          <div className="card-add" style={{ marginTop: 10, display: 'grid', gap: 6 }}>
            <div className="row gap-8">
              <input
                className="cc-input"
                placeholder="Brand (VISA)"
                value={cardForm.brand}
                onChange={(e) => setCardForm({ ...cardForm, brand: e.target.value })}
                aria-label="Card brand"
              />
              <input
                className="cc-input"
                placeholder="Last 4"
                maxLength={4}
                value={cardForm.last4}
                onChange={(e) => setCardForm({ ...cardForm, last4: e.target.value.replace(/\D/g, '') })}
                aria-label="Last four digits"
              />
            </div>
            <div className="row gap-8">
              <input
                className="cc-input"
                placeholder="MM"
                maxLength={2}
                value={cardForm.expMonth}
                onChange={(e) => setCardForm({ ...cardForm, expMonth: e.target.value.replace(/\D/g, '') })}
                aria-label="Expiry month"
              />
              <input
                className="cc-input"
                placeholder="YYYY"
                maxLength={4}
                value={cardForm.expYear}
                onChange={(e) => setCardForm({ ...cardForm, expYear: e.target.value.replace(/\D/g, '') })}
                aria-label="Expiry year"
              />
            </div>
            <button type="button" className="add-card" onClick={doAddCard} disabled={busy}>
              <IconPlus width={16} height={16} /> Add new card
            </button>
          </div>
        </div>
      </div>

      <div className="earn-grid2">
        <div className="card earn-panel">
          <h3>Withdraw your money</h3>
          <p className="tiny muted" style={{ marginTop: 6 }}>Payment method:</p>
          <div className="pay-row">
            <span className="pm">{cards[0] ? cards[0].brand : 'VISA'}</span>
            <span className="tiny muted">
              {walletError ? 'Card details unavailable' : cards[0] ? `•••• ${cards[0].last4}` : 'No card on file — add one above'}
            </span>
          </div>
          <div className="withdraw-box">
            <div>
              <p className="num">{money(balance)}</p>
              <p className="tiny muted">Current Balance</p>
            </div>
            <div className="row gap-8">
              <input
                className="cc-input"
                style={{ width: 120 }}
                placeholder="Amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
                aria-label="Withdrawal amount"
              />
              <button type="button" className="btn btn-purple" onClick={doWithdraw} disabled={busy || balance == null || balance <= 0}>
                Withdraw Money
              </button>
            </div>
          </div>
          <p className="tiny muted" style={{ marginTop: 10 }}>
            A withdrawal is recorded against your balance and shows below as pending.
          </p>
          {note && <p className={note.kind === 'error' ? 'alert alert-error' : 'small'} style={{ marginTop: 8 }}>{note.text}</p>}
        </div>

        <div className="card earn-panel">
          <h3>Withdraw History</h3>
          <table className="table" style={{ marginTop: 14 }}>
            <thead>
              <tr><th>Date</th><th>Method</th><th>Amount</th><th>Status</th><th style={{ width: 40 }} /></tr>
            </thead>
            <tbody>
              {historyError && (
                <tr>
                  <td colSpan={5} className="small muted" style={{ padding: '22px 12px', textAlign: 'center' }}>
                    Could not load the history: {reason(historyError)}.
                  </td>
                </tr>
              )}
              {!historyError && history.length === 0 && (
                <tr>
                  <td colSpan={5} className="small muted" style={{ padding: '22px 12px', textAlign: 'center' }}>
                    No withdrawals yet.
                  </td>
                </tr>
              )}
              {history.map((w) => (
                <tr key={w.id}>
                  <td>{w.requestedAt ? new Date(w.requestedAt).toLocaleDateString('en-GB') : '—'}</td>
                  <td>{w.method}</td>
                  <td>{egp(w.amount)}</td>
                  <td>{w.status}</td>
                  <td />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="row gap-24" style={{ justifyContent: 'center', fontSize: 11.5, color: 'var(--slate)', paddingTop: 4 }}>
        <Link to="/courses">FAQs</Link>
        <Link to="/courses">Privacy Policy</Link>
        <Link to="/courses">Terms &amp; Condition</Link>
      </div>
    </div>
  );
}
