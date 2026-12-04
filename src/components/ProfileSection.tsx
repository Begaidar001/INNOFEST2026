'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Lang, t } from '@/lib/i18n';
import { ChildProfile, shrinkImage } from '@/lib/storage';

interface ProfileSectionProps {
  lang: Lang;
  child: ChildProfile;
  setChild: (c: ChildProfile) => void;
  fakeBd: boolean;
  setFakeBd: (v: boolean) => void;
  onSyncMonths: (m: number) => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
}

const p2 = (n: number) => String(n).padStart(2, '0');

export function calcBdMonths(bd: string): number | null {
  if (!bd) return null;
  const b = new Date(bd);
  const n = new Date();
  let m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth();
  if (n.getDate() < b.getDate()) m--;
  return Math.max(0, m);
}

export default function ProfileSection({
  lang,
  child,
  setChild,
  fakeBd,
  setFakeBd,
  onSyncMonths,
  onLogout,
  onDeleteAccount,
}: ProfileSectionProps) {
  const [nameIn, setNameIn] = useState(child.name);
  const [bdIn, setBdIn] = useState(child.bd);
  const [savedNotice, setSavedNotice] = useState('');
  const [photoMsg, setPhotoMsg] = useState('');
  const [ageSel, setAgeSel] = useState('0');
  const [selectedKey, setSelectedKey] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [delArm, setDelArm] = useState(0);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const tr = (k: string) => t(k, lang);

  const ks = Object.keys(child.photos || {})
    .map(Number)
    .sort((a, b) => a - b);

  const activeKey =
    selectedKey !== null && child.photos[selectedKey]
      ? selectedKey
      : ks.length
        ? ks[ks.length - 1]
        : null;

  useEffect(() => {
    if (!playing || ks.length < 2) return;
    let idx = 0;
    const id = setInterval(() => {
      idx = (idx + 1) % ks.length;
      setSelectedKey(ks[idx]);
    }, 1200);
    return () => clearInterval(id);
  }, [playing, ks]);

  let pinfoText = '';
  if (child.bd) {
    const b = new Date(child.bd);
    const n = new Date();
    const t0 = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    const nx = new Date(n.getFullYear(), b.getMonth(), b.getDate());
    if (nx < t0) nx.setFullYear(n.getFullYear() + 1);
    const m = calcBdMonths(child.bd) ?? 0;
    pinfoText = `${child.name || ''} · ${p2(m)} ${tr('sMo')}. ${tr('pLeft')} ${Math.round((nx.getTime() - t0.getTime()) / 864e5)}`;
  }

  const handleSave = () => {
    const updated: ChildProfile = { ...child, name: nameIn.trim(), bd: bdIn };
    setChild(updated);
    const m = calcBdMonths(bdIn);
    if (m !== null) {
      onSyncMonths(m);
      setAgeSel(String(Math.floor(m / 12)));
    }
    setSavedNotice(tr('pSaved'));
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const processFile = (f?: File | null) => {
    if (!f) {
      setPhotoMsg(tr('pPick'));
      return;
    }
    shrinkImage(f, (dataUrl) => {
      const next: ChildProfile = {
        ...child,
        photos: { ...child.photos, [ageSel]: dataUrl },
      };
      setChild(next);
      setSelectedKey(Number(ageSel));
      setPhotoMsg(lang === 'kk' ? 'Сурет сәтті қосылды!' : 'Фото успешно добавлено!');
      setTimeout(() => setPhotoMsg(''), 3000);
      if (fileRef.current) fileRef.current.value = '';
    });
  };

  const handleDeleteClick = () => {
    if (Date.now() - delArm > 5000) {
      setDelArm(Date.now());
      setTimeout(() => setDelArm(0), 5000);
      return;
    }
    onDeleteAccount();
  };

  return (
    <>
      <div className="card">
        <h2>{tr('pT')}</h2>
        <div className="grid">
          <div>
            <label>{tr('pName')}</label>
            <input value={nameIn} onChange={(e) => setNameIn(e.target.value)} />
          </div>
          <div>
            <label>{tr('pBd')}</label>
            <input type="date" value={bdIn} onChange={(e) => setBdIn(e.target.value)} />
          </div>
        </div>
        <div className="row">
          <button className="btn" onClick={handleSave}>
            {tr('pSave')}
          </button>
          <button className="btn g" onClick={() => setFakeBd(!fakeBd)}>
            {tr('pTest')}
          </button>
        </div>
        <p className="mute">
          {pinfoText} {savedNotice}
        </p>
      </div>

      <div className="card">
        <h2>{tr('pPh')}</h2>
        <p className="mute" style={{ marginTop: 0 }}>
          {tr('pPhD')}
        </p>
        <div className="grid">
          <div>
            <label>{tr('pAge')}</label>
            <select value={ageSel} onChange={(e) => setAgeSel(e.target.value)}>
              {Array.from({ length: 19 }, (_, i) => (
                <option key={i} value={i}>
                  {i === 0 ? tr('pBorn') : `${i} ${tr('pY')}`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>{tr('pFile')}</label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) processFile(f);
              }}
            />
          </div>
        </div>
        <div className="row">
          <button className="btn" onClick={() => processFile(fileRef.current?.files?.[0])}>
            {tr('pAdd')}
          </button>
          {photoMsg && <span style={{ fontWeight: 700, color: 'var(--ok)', fontSize: 14 }}>{photoMsg}</span>}
        </div>
      </div>

      <div className="card">
        <h2>{tr('pGrow')}</h2>
        {activeKey !== null && child.photos[activeKey] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="big" src={child.photos[activeKey]} alt="" />
        ) : (
          <div className="big" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--mute)', fontWeight: 700 }}>
            {tr('pNo')}
          </div>
        )}
        <div style={{ textAlign: 'center', fontWeight: 800 }}>
          {activeKey !== null
            ? `${activeKey === 0 ? tr('pBorn') : `${activeKey} ${tr('pY')}`}${child.name ? ` · ${child.name}` : ''}`
            : tr('pNo')}
        </div>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button
            className="btn b"
            onClick={() => {
              if (ks.length < 2) {
                setPhotoMsg(lang === 'kk' ? 'Слайдшоу үшін кемінде 2 сурет қосыңыз' : 'Добавьте минимум 2 фото для слайдшоу');
                return;
              }
              setPlaying((p) => !p);
            }}
          >
            {playing ? tr('pPause') : tr('pPlay')}
          </button>
        </div>
        <div className="tl" style={{ marginTop: 12 }}>
          {ks.map((k) => (
            <figure key={k} onClick={() => setSelectedKey(k)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={child.photos[k]} alt="" />
              <figcaption>{k === 0 ? tr('pBorn') : `${k} ${tr('pY')}`}</figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>{tr('aAcc')}</h2>
        <div className="row" style={{ marginTop: 0 }}>
          <button className="btn g" onClick={onLogout}>
            {tr('aOut')}
          </button>
          <button className="btn" onClick={handleDeleteClick} style={{ background: 'var(--bad)' }}>
            {delArm > 0 ? tr('aDel2') : tr('aDel')}
          </button>
        </div>
        <p className="mute">{tr('aDelN')}</p>
      </div>
    </>
  );
}
