'use client';

import React from 'react';
import { Lang, t, CRY_BANDS } from '@/lib/i18n';

interface StatSectionProps {
  lang: Lang;
  months: number;
  setMonths: (m: number) => void;
  cries: number[];
  onAddCry: () => void;
  onClearCries: () => void;
}

const p2 = (n: number) => String(n).padStart(2, '0');
const dayKey = (d: number) => new Date(d).toDateString();

function levelFor(c: number, b: [number, number, number, number]): [string, string] {
  return c <= b[2] ? ['var(--ok)', 'sG1'] : c <= b[3] ? ['var(--mid)', 'sY'] : ['var(--bad)', 'sR'];
}

export default function StatSection({
  lang,
  months,
  setMonths,
  cries,
  onAddCry,
  onClearCries,
}: StatSectionProps) {
  const [now, setNow] = React.useState(0);
  React.useEffect(() => {
    queueMicrotask(() => setNow(Date.now()));
  }, []);
  const tr = (k: string) => t(k, lang);
  const b = CRY_BANDS.find((x) => months >= x[0] && months < x[1]) || CRY_BANDS[0];
  const todayCount = cries.filter((x) => dayKey(x) === dayKey(now)).length;
  const [col, key] = levelFor(todayCount, b);

  const days = Array.from({ length: 7 }, (_, idx) => {
    const i = 6 - idx;
    const d = new Date(now - i * 864e5);
    const count = cries.filter((x) => dayKey(x) === d.toDateString()).length;
    return { d, count };
  });
  const mx = Math.max(6, ...days.map((x) => x.count));

  return (
    <>
      <div className="card">
        <h2>{tr('sT')}</h2>
        <div className="row" style={{ marginTop: 0 }}>
          <label style={{ margin: 0 }}>{tr('sAge')}</label>
          <button className="btn g" onClick={() => setMonths(months - 1)}>
            −
          </button>
          <b style={{ fontSize: 22 }}>{p2(months)}</b>
          <button className="btn g" onClick={() => setMonths(months + 1)}>
            +
          </button>
          <span className="mute">{tr('sMo')}</span>
        </div>

        <div className="grid" style={{ marginTop: 12 }}>
          <div className="stat">
            <span>{todayCount}</span>
            <small>{tr('sToday')}</small>
          </div>
          <div className="stat">
            <span>&le;{b[2]}</span>
            <small>{tr('sNorm')}</small>
          </div>
        </div>

        <div
          className="rate"
          style={{
            background: col,
            color: key === 'sY' ? '#4a3600' : '#fff',
          }}
        >
          {tr('sTd')} {todayCount} {tr('sTm')}. {tr(key)}
          {key === 'sR' ? '!' : ''}
        </div>

        <div className="row">
          <button className="btn" onClick={onAddCry}>
            {tr('sAdd')}
          </button>
          <button className="btn g" onClick={onClearCries}>
            {tr('sClr')}
          </button>
        </div>

        <b style={{ display: 'block', marginTop: 14 }}>{tr('sWeek')}</b>
        <div className="days">
          {days.map(({ d, count }, idx) => (
            <div key={idx}>
              <b>{count}</b>
              <i style={{ height: `${(count / mx) * 85}%`, background: levelFor(count, b)[0] }} />
              {d.getDate()}.{p2(d.getMonth() + 1)}
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>{tr('sG')}</h2>
        <div>
          {CRY_BANDS.map((x, idx) => (
            <div className="row" key={idx} style={{ margin: '4px 0', alignItems: 'center' }}>
              <b style={{ minWidth: 90 }}>
                {p2(x[0])}–{x[1] > 99 ? '+' : p2(x[1])} {tr('sMo')}
              </b>
              <span style={{ background: 'var(--ok)', color: '#fff', borderRadius: 8, padding: '2px 8px' }}>
                &le;{x[2]}
              </span>
              <span style={{ background: 'var(--mid)', borderRadius: 8, padding: '2px 8px' }}>
                {x[2] + 1}–{x[3]}
              </span>
              <span style={{ background: 'var(--bad)', color: '#fff', borderRadius: 8, padding: '2px 8px' }}>
                &gt;{x[3]}
              </span>
            </div>
          ))}
        </div>
        <p className="mute">{tr('sGn')}</p>
      </div>
    </>
  );
}
