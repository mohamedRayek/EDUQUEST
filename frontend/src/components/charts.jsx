import { useState } from 'react';

/**
 * Charts drawn from API data.
 *
 * Every chart takes an array of { label, value } points and draws only those
 * points: no stored path, no sample series. When the array is empty or every
 * value is zero the chart says so instead of drawing a shape that means
 * nothing.
 *
 * The look follows the Figma dashboard frames: navy line with a soft gradient
 * fill, grey track behind each bar, log-ish compact y labels, a dark tooltip
 * that follows the pointer.
 */

const NAVY = '#27374D';
const PURPLE = '#84609C';
const ORANGE = '#FF6636';
const GRID = '#EEF1F6';
const TRACK = '#E9EAF0';

/** 500000 -> "500k", 1284 -> "1.3k", 250 -> "250". */
export function compact(n) {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  if (abs >= 1_000_000) {
    const m = v / 1_000_000;
    return `${m >= 10 ? Math.round(m) : m.toFixed(1)}m`;
  }
  if (abs >= 1_000) {
    const k = v / 1_000;
    return `${k >= 100 ? Math.round(k) : k.toFixed(1)}k`;
  }
  return `${Math.round(v * 10) / 10}`;
}

/** Four round tick values from 0 to just past the maximum. */
function ticks(max) {
  if (max <= 0) return [0];
  const raw = max / 3;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = Math.ceil(raw / mag) * mag;
  const out = [];
  for (let v = 0; v <= max + step * 0.001; v += step) out.push(v);
  if (out[out.length - 1] < max) out.push(out[out.length - 1] + step);
  return out;
}

/** Catmull-Rom through the points, written as cubic beziers. */
function smoothPath(pts) {
  if (!pts.length) return '';
  if (pts.length === 1) return `M${pts[0].x},${pts[0].y}`;
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
  }
  return d;
}

function hasData(points) {
  return Array.isArray(points) && points.length > 0 && points.some((p) => Number(p.value) > 0);
}

function Empty({ height, error }) {
  if (error) {
    return (
      <p className="chart-error" style={{ height }}>
        Could not load this chart: {error}
      </p>
    );
  }
  return (
    <p className="chart-empty" style={{ height }}>
      No data yet
    </p>
  );
}

/** Line with a gradient fill under it, y ticks on the left, a tooltip on hover. */
export function AreaChart({ error = null, points = [], width = 360, height = 170, color = NAVY, format = compact }) {
  const [hover, setHover] = useState(null);
  if (!hasData(points)) return <Empty height={height} error={error} />;

  const padL = 40;
  const padR = 8;
  const padT = 12;
  const padB = 22;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const max = Math.max(...points.map((p) => Number(p.value) || 0));
  const scale = ticks(max);
  const top = scale[scale.length - 1] || max;
  const x = (i) => padL + (points.length === 1 ? innerW / 2 : (innerW * i) / (points.length - 1));
  const y = (v) => padT + innerH - (innerH * (Number(v) || 0)) / (top || 1);
  const pts = points.map((p, i) => ({ x: x(i), y: y(p.value) }));
  const line = smoothPath(pts);
  const area = `${line} L${pts[pts.length - 1].x},${padT + innerH} L${pts[0].x},${padT + innerH} Z`;
  const gid = `area-${color.replace('#', '')}`;

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Chart">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.18" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {scale.map((t) => (
          <g key={t}>
            <line x1={padL} x2={width - padR} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth="1" />
            <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize="8" fill="#9AA3B2">{format(t)}</text>
          </g>
        ))}
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
        {hover != null && (
          <g>
            <line x1={pts[hover].x} x2={pts[hover].x} y1={padT} y2={padT + innerH} stroke="#B9C0CC" strokeDasharray="3 3" />
            <circle cx={pts[hover].x} cy={pts[hover].y} r="3" fill={color} />
          </g>
        )}
        {points.map((p, i) => (
          <text
            key={p.label}
            x={x(i)}
            y={height - 6}
            textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}
            fontSize="8"
            fill="#9AA3B2"
          >
            {points.length > 5 && i % 2 === 1 ? '' : p.label}
          </text>
        ))}
        {points.map((p, i) => (
          <rect
            key={`hit-${p.label}`}
            x={x(i) - innerW / (points.length * 2)}
            y={padT}
            width={Math.max(innerW / points.length, 8)}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          />
        ))}
      </svg>
      {hover != null && (
        <span className="chart-tip" style={{ left: `${(pts[hover].x / width) * 100}%`, top: `${(pts[hover].y / height) * 100}%` }}>
          <b>{format(points[hover].value)}</b>
          <i>{points[hover].label}</i>
        </span>
      )}
    </div>
  );
}

/** Bars with a grey full-height track behind them, like the frame's Profile View. */
export function BarChart({ error = null, points = [], width = 360, height = 170, format = compact }) {
  const [hover, setHover] = useState(null);
  if (!hasData(points)) return <Empty height={height} error={error} />;

  const padL = 32;
  const padR = 8;
  const padT = 12;
  const padB = 22;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const max = Math.max(...points.map((p) => Number(p.value) || 0));
  const scale = ticks(max);
  const top = scale[scale.length - 1] || max;
  const slot = innerW / points.length;
  const barW = Math.min(10, slot * 0.55);

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Chart">
        {scale.map((t) => (
          <g key={t}>
            <line x1={padL} x2={width - padR} y1={padT + innerH - (innerH * t) / (top || 1)} y2={padT + innerH - (innerH * t) / (top || 1)} stroke={GRID} />
            <text x={padL - 6} y={padT + innerH - (innerH * t) / (top || 1) + 3} textAnchor="end" fontSize="8" fill="#9AA3B2">{format(t)}</text>
          </g>
        ))}
        {points.map((p, i) => {
          const cx = padL + slot * i + slot / 2;
          const h = (innerH * (Number(p.value) || 0)) / (top || 1);
          return (
            <g key={p.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={cx - barW / 2} y={padT} width={barW} height={innerH} fill={TRACK} rx="2" />
              <rect x={cx - barW / 2} y={padT + innerH - h} width={barW} height={h} fill={hover === i ? ORANGE : NAVY} rx="2" />
            </g>
          );
        })}
        {points.map((p, i) => (
          <text
            key={`l-${p.label}`}
            x={padL + slot * i + slot / 2}
            y={height - 6}
            textAnchor="middle"
            fontSize="8"
            fill="#9AA3B2"
          >
            {points.length > 7 && i % 3 !== 0 ? '' : p.label}
          </text>
        ))}
      </svg>
      {hover != null && (
        <span className="chart-tip" style={{ left: `${((padL + slot * hover + slot / 2) / width) * 100}%`, top: '14%' }}>
          <b>{format(points[hover].value)}</b>
          <i>{points[hover].label}</i>
        </span>
      )}
    </div>
  );
}

/** Small line, no axes: the frame's rating sparkline. */
export function Sparkline({ error = null, points = [], width = 180, height = 60, color = PURPLE }) {
  if (!hasData(points)) return <Empty height={height} error={error} />;
  const pad = 6;
  const values = points.map((p) => Number(p.value) || 0);
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => ({
    x: pad + ((width - pad * 2) * (values.length === 1 ? 0.5 : i)) / Math.max(values.length - 1, 1),
    y: pad + (height - pad * 2) * (1 - (v - min) / span)
  }));
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Rating trend">
      <path d={smoothPath(pts)} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Two series over the same categories: the frame's Course Overview.
 *
 * The two series have their own scales (students are counts, revenue is money),
 * so each gets its own axis: navy on the left, orange on the right. Drawing
 * both against one axis would flatten the smaller series to a straight line.
 */
export function TwoLine({ error = null, seriesA = [], seriesB = [], width = 520, height = 190, format = compact, formatB = compact, labelA = 'Students', labelB = 'Revenue (EGP)' }) {
  const [hover, setHover] = useState(null);
  const points = seriesA.length ? seriesA : seriesB;
  if (!hasData(seriesA) && !hasData(seriesB)) return <Empty height={height} error={error} />;

  const padL = 42;
  const padR = 44;
  const padT = 14;
  const padB = 42;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const maxA = Math.max(...seriesA.map((p) => Number(p.value) || 0), 1);
  const maxB = Math.max(...seriesB.map((p) => Number(p.value) || 0), 1);
  const scaleA = ticks(maxA);
  const scaleB = ticks(maxB);
  const topA = scaleA[scaleA.length - 1] || 1;
  const topB = scaleB[scaleB.length - 1] || 1;
  const x = (i) => padL + (points.length === 1 ? innerW / 2 : (innerW * i) / (points.length - 1));
  const yA = (v) => padT + innerH - (innerH * (Number(v) || 0)) / topA;
  const yB = (v) => padT + innerH - (innerH * (Number(v) || 0)) / topB;
  const pathA = smoothPath(seriesA.map((p, i) => ({ x: x(i), y: yA(p.value) })));
  const pathB = smoothPath(seriesB.map((p, i) => ({ x: x(i), y: yB(p.value) })));

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Course overview">
        {scaleA.map((t) => (
          <g key={`a-${t}`}>
            <line x1={padL} x2={width - padR} y1={yA(t)} y2={yA(t)} stroke={GRID} />
            <text x={padL - 6} y={yA(t) + 3} textAnchor="end" fontSize="8" fill="#9AA3B2">{format(t)}</text>
          </g>
        ))}
        {scaleB.map((t) => (
          <text key={`b-${t}`} x={width - padR + 6} y={yB(t) + 3} textAnchor="start" fontSize="8" fill="#C7B2CE">{formatB(t)}</text>
        ))}
        <path d={pathA} fill="none" stroke={NAVY} strokeWidth="2" strokeLinecap="round" />
        <path d={pathB} fill="none" stroke={ORANGE} strokeWidth="2" strokeLinecap="round" />
        {points.map((p, i) => (
          <g key={p.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <rect x={x(i) - 12} y={padT} width="24" height={innerH} fill="transparent" />
            <text x={x(i)} y={height - 24} textAnchor="middle" fontSize="8" fill="#9AA3B2">{p.label}</text>
          </g>
        ))}
        <g transform={`translate(${padL}, ${height - 8})`}>
          <rect x="0" y="-6" width="8" height="8" rx="2" fill={NAVY} />
          <text x="12" y="1" fontSize="8" fill="#526D82">{labelA}</text>
          <rect x={18 + labelA.length * 4.6} y="-6" width="8" height="8" rx="2" fill={ORANGE} />
          <text x={30 + labelA.length * 4.6} y="1" fontSize="8" fill="#526D82">{labelB}</text>
        </g>
      </svg>
      {hover != null && (
        <span className="chart-tip" style={{ left: `${(x(hover) / width) * 100}%`, top: '10%' }}>
          <b>{seriesA[hover] ? format(seriesA[hover].value) : '0'} / {seriesB[hover] ? formatB(seriesB[hover].value) : '0'}</b>
          <i>{points[hover].label}</i>
        </span>
      )}
    </div>
  );
}
