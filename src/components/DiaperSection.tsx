'use client';

import React, { useState, useEffect } from 'react';
import { Lang, t, DIAPER_SIZES, SIZE_KK } from '@/lib/i18n';
import { DiaperState } from '@/lib/storage';

interface DiaperSectionProps {
  lang: Lang;
  diaper: DiaperState | null;
  setDiaper: (d: DiaperState | null) => void;
  months: number;
  setMonths: (m: number) => void;
}

const fmt = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const p2 = (n: number) => String(n).padStart(2, '0');

export default function DiaperSection({
  lang,
  diaper,
  setDiaper,
  months,
  setMonths,
}: DiaperSectionProps) {
  const [totalIn, setTotalIn] = useState('40');
  const [hrsIn, setHrsIn] = useState('3');
  const [now, setNow] = useState(0);

  useEffect(() => {
    queueMicrotask(() => setNow(Date.now()));
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const tr = (k: string) => t(k, lang);

  let leftText = '—';
  let nextText = '—';
  let daysText = '—';
  let pbWidth = '0%';
  let alertMsg = '';

  if (diaper) {
    const iv = diaper.hrs * 3600000;
    const el = Math.max(0, now - diaper.t0);
    const auto = Math.floor(el / iv);
    const left = Math.max(0, diaper.total - diaper.used - auto);
    leftText = String(left);
    nextText = left ? fmt(iv - (el % iv)) : '—';
    daysText = ((left * diaper.hrs) / 24).toFixed(1);
    pbWidth = `${(left / Math.max(1, diaper.total)) * 100}%`;
    if (left === 0) {
      alertMsg =
        lang === 'kk'
          ? ' Жөргек таусылды! Маркеттен тапсырыс беріңіз.'
          : ' Подгузники закончились! Закажите в маркете.';
    } else if (auto > 0) {
      alertMsg =
        lang === 'kk' ? ' Жөргекті ауыстыратын уақыт болды!' : ' Пора менять подгузник!';
    }
  }

  const sizeIdx = Math.max(
    0,
    DIAPER_SIZES.findIndex((s) => months >= s[0] && months < s[1])
  );
  const curSize = DIAPER_SIZES[sizeIdx];
  const szName = (i: number) => (lang === 'kk' ? `${SIZE_KK[i]} жөргек` : `размер ${i + 1}`);

  return (
    <>
      <div className="card">
        <h2>{tr('dT')}</h2>
        <div className="grid">
          <div>
            <label>{tr('dTot')}</label>
            <input type="number" min={1} value={totalIn} onChange={(e) => setTotalIn(e.target.value)} />
          </div>
          <div>
            <label>{tr('dHrs')}</label>
            <input type="number" min={0.5} step={0.5} value={hrsIn} onChange={(e) => setHrsIn(e.target.value)} />
          </div>
        </div>
        <div className="row">
          <button
            className="btn"
            onClick={() =>
              setDiaper({
                total: +totalIn || 1,
                hrs: +hrsIn || 3,
                t0: Date.now(),
                used: 0,
              })
            }
          >
            {tr('dStart')}
          </button>
          <button
            className="btn b"
            onClick={() => {
              if (!diaper) {
                setDiaper({
                  total: +totalIn || 40,
                  hrs: +hrsIn || 3,
                  t0: Date.now(),
                  used: 1,
                });
                return;
              }
              setDiaper({ ...diaper, used: diaper.used + 1, t0: Date.now() });
            }}
          >
            {tr('dChg')}
          </button>
          <button className="btn g" onClick={() => setDiaper(null)}>
            {tr('dRst')}
          </button>
        </div>
        {alertMsg && (
          <div className="alert" style={{ display: 'block', margin: '12px 0 0' }}>
            {alertMsg}
          </div>
        )}
      </div>

      <div className="grid">
        <div className="stat">
          <span>{leftText}</span>
          <small>{tr('dLeft')}</small>
        </div>
        <div className="stat">
          <span>{nextText}</span>
          <small>{tr('dNext')}</small>
        </div>
        <div className="stat">
          <span>{daysText}</span>
          <small>{tr('dDays')}</small>
        </div>
      </div>

      <div className="bar">
        <i style={{ width: pbWidth }} />
      </div>
      <p className="mute">{tr('dAuto')}</p>

      <div className="card">
        <h2>{tr('szT')}</h2>
        <div className="row" style={{ marginTop: 0 }}>
          <button className="btn g" onClick={() => setMonths(months - 1)}>
            −
          </button>
          <b style={{ fontSize: 22 }}>{p2(months)}</b>
          <button className="btn g" onClick={() => setMonths(months + 1)}>
            +
          </button>
          <span className="mute">{tr('sMo')}</span>
        </div>
        <div style={{ fontWeight: 800, fontSize: 18, color: 'var(--pink)', marginTop: 10 }}>
          {tr('szNow')}: {szName(sizeIdx)} ({curSize[2]} кг)
          {DIAPER_SIZES[sizeIdx + 1] ? `. ${tr('szNext')}: ${curSize[1] - months} ${tr('sMo')}` : ''}
        </div>
        <div className="chips">
          {DIAPER_SIZES.map((x, j) => (
            <span key={j} className={j === sizeIdx ? 'on' : ''}>
              {szName(j)} · {x[0]}–{x[1] > 90 ? '∞' : x[1]} {tr('sMo')}
            </span>
          ))}
        </div>
        <p className="mute">{tr('szN')}</p>
      </div>
    </>
  );
}
