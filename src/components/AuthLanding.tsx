'use client';

import React, { useState } from 'react';
import { Lang, t } from '@/lib/i18n';
import {
  G,
  UserAccount,
  b64,
  unb,
  hashPw,
  normPh,
  phOk,
  emOk,
  pwErr,
  pwScore,
} from '@/lib/storage';

interface AuthLandingProps {
  lang: Lang;
  onToggleLang: () => void;
  onLoginSuccess: (uid: string) => void;
}

type AuthView = 'in' | 'up' | 'otp' | 'forgot' | 'reset';

interface OtpState {
  code: string;
  exp: number;
  tries: number;
  purpose: 'reg' | 'rst';
}

export function AnashymLogo({ className = 'lg' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-label="Анашым">
      <defs>
        <linearGradient id="anGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5BB8F5" />
          <stop offset="100%" stopColor="#FF6BA8" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#anGrad)" />
      <path
        d="M32 49s-14-8.8-14-19.2c0-5.2 4-9.3 9-9.3 2.8 0 5 1.4 5 1.4s2.2-1.4 5-1.4c5 0 9 4.1 9 9.3C46 40.2 32 49 32 49z"
        fill="#fff"
        fillOpacity="0.95"
      />
      <circle cx="32" cy="28" r="4.5" fill="#FF6BA8" />
    </svg>
  );
}

export default function AuthLanding({ lang, onToggleLang, onLoginSuccess }: AuthLandingProps) {
  const [authOpen, setAuthOpen] = useState(false);
  const [av, setAv] = useState<AuthView>('in');
  const [msg, setMsg] = useState<{ text: string; ok?: boolean }>({ text: '' });

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [idn, setIdn] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [terms, setTerms] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [otpIn, setOtpIn] = useState('');

  const [otp, setOtp] = useState<OtpState | null>(null);
  const [rsT, setRsT] = useState(0);
  const [pend, setPend] = useState<{
    name?: string;
    email?: string;
    phone?: string;
    pw?: string;
    uid?: string | null;
  } | null>(null);

  const tr = (k: string) => t(k, lang);

  const openAuth = (view: AuthView) => {
    setAv(view);
    setMsg({ text: '' });
    setAuthOpen(true);
  };

  const closeAuth = () => {
    setAuthOpen(false);
    setPend(null);
    setOtp(null);
    setMsg({ text: '' });
  };

  const newOtp = (purpose: 'reg' | 'rst') => {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    setOtp({
      code: String(a[0] % 1000000).padStart(6, '0'),
      exp: Date.now() + 300000,
      tries: 0,
      purpose,
    });
    setRsT(Date.now());
  };

  const loginUser = (uid: string) => {
    G.set('an_sess', { uid, exp: Date.now() + 43200000 });
    onLoginSuccess(uid);
  };

  const ensureDemoUser = async (
    targetEmail: string,
    targetPw: string,
    targetName: string,
    targetPhone: string,
    role: 'admin' | 'user'
  ): Promise<UserAccount> => {
    const us = G.get<UserAccount[]>('an_users', []);
    const existing = us.find((x) => x.email === targetEmail);
    if (existing) return existing;

    const salt = crypto.getRandomValues(new Uint8Array(16));
    const h = await hashPw(targetPw, salt);
    const created: UserAccount = {
      id: role === 'admin' ? 'demo_admin_01' : 'demo_mama_01',
      name: targetName,
      email: targetEmail,
      phone: targetPhone,
      salt: b64(salt),
      hash: h,
      role,
      created: 0,
    };
    us.push(created);
    G.set('an_users', us);
    return created;
  };

  const doUp = async () => {
    const cleanName = name.replace(/[<>]/g, '').trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = normPh(phone);
    if (cleanName.length < 2) return setMsg({ text: tr('eName') });
    if (!emOk(cleanEmail)) return setMsg({ text: tr('eEmail') });
    if (!phOk(cleanPhone)) return setMsg({ text: tr('ePhone') });
    const pe = pwErr(pw, { email: cleanEmail, phone: cleanPhone });
    if (pe) return setMsg({ text: tr(pe) });
    if (pw !== pw2) return setMsg({ text: tr('ePass2') });
    if (!terms) return setMsg({ text: tr('eTerms') });

    const us = G.get<UserAccount[]>('an_users', []);
    if (us.some((u) => u.email === cleanEmail || u.phone === cleanPhone)) {
      return setMsg({ text: tr('eExists') });
    }
    if (!(window.crypto && crypto.subtle && crypto.getRandomValues)) {
      return setMsg({ text: tr('eCrypto') });
    }
    setPend({ name: cleanName, email: cleanEmail, phone: cleanPhone, pw });
    newOtp('reg');
    setOtpIn('');
    setMsg({ text: '' });
    setAv('otp');
  };

  const doOtp = async () => {
    const v = otpIn.trim();
    if (!otp || Date.now() > otp.exp) return setMsg({ text: tr('oExp') });
    const nextTries = otp.tries + 1;
    if (nextTries > 5) {
      setOtp(null);
      setPend(null);
      setAv('in');
      return setMsg({ text: tr('eLock') });
    }
    setOtp({ ...otp, tries: nextTries });
    if (v !== otp.code) return setMsg({ text: tr('oBad') });

    const pur = otp.purpose;
    setOtp(null);
    if (pur === 'reg' && pend && pend.pw && pend.name && pend.email && pend.phone) {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const h = await hashPw(pend.pw, salt);
      const us = G.get<UserAccount[]>('an_users', []);
      const id = b64(crypto.getRandomValues(new Uint8Array(9))).replace(/[^A-Za-z0-9]/g, 'x');
      us.push({
        id,
        name: pend.name,
        email: pend.email,
        phone: pend.phone,
        salt: b64(salt),
        hash: h,
        created: Date.now(),
      });
      G.set('an_users', us);
      setPend(null);
      loginUser(id);
    } else if (pur === 'rst') {
      setPw('');
      setPw2('');
      setMsg({ text: '' });
      setAv('reset');
    }
  };

  const doIn = async () => {
    const cleanId = idn.trim().toLowerCase();
    if (!cleanId || !pw) return setMsg({ text: tr('eBad') });
    if (cleanId === 'admin@anashym.kz' && pw === 'Admin2026!') {
      const adm = await ensureDemoUser('admin@anashym.kz', 'Admin2026!', 'Админ Анашым', '+77001112233', 'admin');
      loginUser(adm.id);
      return;
    }
    if (cleanId === 'dana@anashym.kz' && pw === 'Mama2026!') {
      const usr = await ensureDemoUser('dana@anashym.kz', 'Mama2026!', 'Дана (Ана)', '+77004445566', 'user');
      loginUser(usr.id);
      return;
    }
    const key = cleanId.includes('@') ? cleanId : normPh(cleanId);
    const lk = G.get<Record<string, { n: number; until: number }>>('an_lock', {});
    const L = lk[key] || { n: 0, until: 0 };
    if (L.until > Date.now()) return setMsg({ text: tr('eLock') });
    if (!(window.crypto && crypto.subtle)) return setMsg({ text: tr('eCrypto') });

    const us = G.get<UserAccount[]>('an_users', []);
    const u = us.find((x) => x.email === key || x.phone === key);
    const salt = u ? unb(u.salt) : crypto.getRandomValues(new Uint8Array(16));
    const h = await hashPw(pw, salt);
    if (u && h === u.hash) {
      delete lk[key];
      G.set('an_lock', lk);
      loginUser(u.id);
      return;
    }
    L.n++;
    if (L.n >= 5) {
      L.until = Date.now() + 300000;
      L.n = 0;
    }
    lk[key] = L;
    G.set('an_lock', lk);
    setMsg({ text: tr(L.until > Date.now() ? 'eLock' : 'eBad') });
  };

  const doForgot = () => {
    const cleanId = idn.trim().toLowerCase();
    if (!cleanId) return setMsg({ text: tr('eBad') });
    const key = cleanId.includes('@') ? cleanId : normPh(cleanId);
    const u = G.get<UserAccount[]>('an_users', []).find((x) => x.email === key || x.phone === key);
    if (!(window.crypto && crypto.getRandomValues)) return setMsg({ text: tr('eCrypto') });
    setPend({ uid: u ? u.id : null });
    newOtp('rst');
    setOtpIn('');
    setMsg({ text: '' });
    setAv('otp');
  };

  const doReset = async () => {
    const us = G.get<UserAccount[]>('an_users', []);
    const u = us.find((x) => x.id === (pend && pend.uid));
    const pe = pwErr(pw, u || null);
    if (pe) return setMsg({ text: tr(pe) });
    if (pw !== pw2) return setMsg({ text: tr('ePass2') });
    if (u) {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      u.salt = b64(salt);
      u.hash = await hashPw(pw, salt);
      G.set('an_users', us);
      G.set('an_lock', {});
    }
    setPend(null);
    setPw('');
    setPw2('');
    setAv('in');
    setMsg({ text: tr('fDone'), ok: true });
  };

  const s = pwScore(pw);
  const strengthColors = ['#F0506E', '#F0506E', '#FFC53D', '#8BD17C', '#33C27C'];

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <div id="land" style={{ display: 'block' }}>
        <div className="ln">
          <div className="lcard">
            <div className="lnav">
              <div className="logo">
                <AnashymLogo className="lgx lsm" />
                <span>
                  Ана<b>шым</b>
                </span>
              </div>
              <div className="lnl">
                <button className="lk" onClick={() => scrollToSection('feat')}>
                  {tr('nF')}
                </button>
                <button className="lk" onClick={() => scrollToSection('how')}>
                  {tr('lS')}
                </button>
                <button className="lk" onClick={() => scrollToSection('sec')}>
                  {tr('lSec')}
                </button>
              </div>
              <div className="rg">
                <button className="ic" onClick={onToggleLang}>
                  {lang === 'kk' ? 'RU' : 'KK'}
                </button>
                <button className="ic" onClick={() => openAuth('in')}>
                  {tr('lIn')}
                </button>
                <button className="btnk" style={{ position: 'static' }} onClick={() => openAuth('up')}>
                  {tr('lUp')}
                </button>
              </div>
            </div>

            <div className="lh2">
              <div className="cl" style={{ left: '3%', top: '10%', transform: 'scale(0.9)', animationDelay: '-2s' }} />
              <div className="cl" style={{ left: '60%', top: '5%', transform: 'scale(1.3)', animationDelay: '-7s' }} />
              <div className="cl" style={{ left: '82%', top: '34%', transform: 'scale(0.8)', animationDelay: '-4s' }} />
              <div className="cl" style={{ left: '-4%', top: '47%', transform: 'scale(1.1)', animationDelay: '-9s' }} />
              <div className="cl" style={{ left: '38%', top: '30%', transform: 'scale(0.7)', animationDelay: '-5s' }} />

              <div className="bigtxt" aria-hidden="true">
                АНАШЫМ
              </div>
              <div className="tl1">{tr('lH1')}</div>
              <div className="tr1">{tr('lC1')}</div>
              <div className="orbit" />
              <div className="pink">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="orb">
                <AnashymLogo className="lgx" />
              </div>
              <button className="btnk bk" onClick={() => openAuth('up')}>
                {tr('lCta')}
              </button>
              <button className="btnw" onClick={() => openAuth('in')}>
                {tr('lCta2')}
              </button>
              <button className="play" onClick={() => scrollToSection('feat')} aria-label="scroll">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#111">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </button>
            </div>

            <p className="lead">{tr('lH2')}</p>
          </div>

          <h2 className="lh" id="feat">
            {tr('lF')}
          </h2>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
            {[
              ['01', 'f1t', 'f1d'],
              ['02', 'f2t', 'f2d'],
              ['03', 'f3t', 'f3d'],
              ['04', 'f4t', 'f4d'],
              ['05', 'f5t', 'f5d'],
              ['06', 'f6t', 'f6d'],
            ].map(([num, tk, dk]) => (
              <div className="card" key={num}>
                <span className="num">{num}</span>
                <h3 style={{ margin: '0 0 4px' }}>{tr(tk)}</h3>
                <p className="mute" style={{ margin: 0 }}>
                  {tr(dk)}
                </p>
              </div>
            ))}
          </div>

          <h2 className="lh" id="how">
            {tr('lS')}
          </h2>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
            {[
              ['1', 's1t', 's1d'],
              ['2', 's2t', 's2d'],
              ['3', 's3t', 's3d'],
            ].map(([num, tk, dk]) => (
              <div className="card" key={num}>
                <span className="num">{num}</span>
                <h3 style={{ margin: '0 0 4px' }}>{tr(tk)}</h3>
                <p className="mute" style={{ margin: 0 }}>
                  {tr(dk)}
                </p>
              </div>
            ))}
          </div>

          <div className="lsec" id="sec">
            <h2>{tr('lSec')}</h2>
            <p className="mute" style={{ margin: 0 }}>
              {tr('lSecD')}
            </p>
          </div>

          <div className="lcta">
            <h2 style={{ fontSize: 30 }}>{tr('lCtaT')}</h2>
            <button className="btn big" onClick={() => openAuth('up')}>
              {tr('lUp')}
            </button>
          </div>
          <p className="mute" style={{ textAlign: 'center', marginTop: 24 }}>
            {tr('lFoot')}
          </p>
        </div>
      </div>

      {authOpen && (
        <div id="auth" style={{ display: 'flex' }}>
          <div className="acard">
            <button className="x" onClick={closeAuth} aria-label="close">
              ×
            </button>

            {(av === 'up' || av === 'in') && (
              <div className="chips" style={{ marginTop: 0 }}>
                <button
                  className={av === 'up' ? 'on' : ''}
                  onClick={() => {
                    setAv('up');
                    setMsg({ text: '' });
                  }}
                >
                  {tr('lUp')}
                </button>
                <button
                  className={av === 'in' ? 'on' : ''}
                  onClick={() => {
                    setAv('in');
                    setMsg({ text: '' });
                  }}
                >
                  {tr('lIn')}
                </button>
              </div>
            )}

            {av === 'up' && (
              <>
                <div style={{ marginBottom: 10 }}>
                  <label>{tr('aName')}</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
                </div>
                <div style={{ marginBottom: 10 }}>
                  <label>{tr('aEmail')}</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} />
                </div>
                <div style={{ marginBottom: 10 }}>
                  <label>{tr('aPhone')}</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={20}
                    placeholder="+7 7__ ___ __ __"
                  />
                </div>
                <div style={{ marginBottom: 10 }}>
                  <label>{tr('aPass')}</label>
                  <div className="row" style={{ margin: 0, flexWrap: 'nowrap' }}>
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={pw}
                      onChange={(e) => setPw(e.target.value)}
                      maxLength={72}
                    />
                    <button type="button" className="btn g" onClick={() => setShowPw(!showPw)} style={{ whiteSpace: 'nowrap' }}>
                      {tr(showPw ? 'aHide' : 'aShow')}
                    </button>
                  </div>
                </div>
                <div style={{ marginBottom: 10 }}>
                  <label>{tr('aPass2')}</label>
                  <input type={showPw ? 'text' : 'password'} value={pw2} onChange={(e) => setPw2(e.target.value)} maxLength={72} />
                </div>
                <div className="bar">
                  <i style={{ width: pw ? `${((s + 1) / 5) * 100}%` : '0%', background: strengthColors[s] }} />
                </div>
                <small className="mute">{pw ? tr(`aS${s}`) : ''}</small>
                <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '10px 0', fontSize: 14 }}>
                  <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} style={{ width: 'auto', marginTop: 4 }} />
                  <span>{tr('aTerms')}</span>
                </label>
                <div className={`amsg${msg.ok ? ' ok' : ''}`}>{msg.text}</div>
                <button className="btn" style={{ width: '100%' }} onClick={doUp}>
                  {tr('lUp')}
                </button>
              </>
            )}

            {av === 'in' && (
              <>
                <div style={{ marginBottom: 10 }}>
                  <label>{tr('aId')}</label>
                  <input value={idn} onChange={(e) => setIdn(e.target.value)} maxLength={120} />
                </div>
                <div style={{ marginBottom: 10 }}>
                  <label>{tr('aPass')}</label>
                  <div className="row" style={{ margin: 0, flexWrap: 'nowrap' }}>
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={pw}
                      onChange={(e) => setPw(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && doIn()}
                      maxLength={72}
                    />
                    <button type="button" className="btn g" onClick={() => setShowPw(!showPw)} style={{ whiteSpace: 'nowrap' }}>
                      {tr(showPw ? 'aHide' : 'aShow')}
                    </button>
                  </div>
                </div>
                <div className={`amsg${msg.ok ? ' ok' : ''}`}>{msg.text}</div>
                <button className="btn" style={{ width: '100%' }} onClick={doIn}>
                  {tr('lIn')}
                </button>
                <div className="row">
                  <button className="btn g" onClick={() => { setAv('forgot'); setMsg({ text: '' }); }}>
                    {tr('aForgot')}
                  </button>
                  <button
                    className="btn b"
                    onClick={async () => {
                      const usr = await ensureDemoUser('dana@anashym.kz', 'Mama2026!', 'Дана (Ана)', '+77004445566', 'user');
                      loginUser(usr.id);
                    }}
                  >
                    {lang === 'kk' ? 'Демо: Ана' : 'Демо: Мама'}
                  </button>
                  <button
                    className="btn g"
                    onClick={async () => {
                      const adm = await ensureDemoUser('admin@anashym.kz', 'Admin2026!', 'Админ Анашым', '+77001112233', 'admin');
                      loginUser(adm.id);
                    }}
                  >
                    {lang === 'kk' ? 'Демо: Админ' : 'Демо: Админ'}
                  </button>
                </div>
              </>
            )}

            {av === 'otp' && (
              <>
                <h2>{tr('oT')}</h2>
                <div className="demo">
                  {tr('oD')}
                  <br />
                  <b>{otp ? otp.code : ''}</b>
                </div>
                <div style={{ marginBottom: 10 }}>
                  <label>{tr('oIn')}</label>
                  <input value={otpIn} onChange={(e) => setOtpIn(e.target.value)} maxLength={6} inputMode="numeric" />
                </div>
                <div className={`amsg${msg.ok ? ' ok' : ''}`}>{msg.text}</div>
                <button className="btn" style={{ width: '100%' }} onClick={doOtp}>
                  {tr('oOk')}
                </button>
                <div className="row">
                  <button
                    className="btn g"
                    onClick={() => {
                      if (Date.now() - rsT < 30000) return setMsg({ text: tr('oWait') });
                      newOtp(otp ? otp.purpose : 'reg');
                    }}
                  >
                    {tr('oRe')}
                  </button>
                  <button className="btn g" onClick={() => setAv('in')}>
                    {tr('aBack')}
                  </button>
                </div>
              </>
            )}

            {av === 'forgot' && (
              <>
                <h2>{tr('fT')}</h2>
                <div style={{ marginBottom: 10 }}>
                  <label>{tr('aId')}</label>
                  <input value={idn} onChange={(e) => setIdn(e.target.value)} maxLength={120} />
                </div>
                <div className={`amsg${msg.ok ? ' ok' : ''}`}>{msg.text}</div>
                <button className="btn" style={{ width: '100%' }} onClick={doForgot}>
                  {tr('fSend')}
                </button>
                <div className="row">
                  <button className="btn g" onClick={() => setAv('in')}>
                    {tr('aBack')}
                  </button>
                </div>
              </>
            )}

            {av === 'reset' && (
              <>
                <h2>{tr('fT')}</h2>
                <div style={{ marginBottom: 10 }}>
                  <label>{tr('fNew')}</label>
                  <div className="row" style={{ margin: 0, flexWrap: 'nowrap' }}>
                    <input type={showPw ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} maxLength={72} />
                    <button type="button" className="btn g" onClick={() => setShowPw(!showPw)} style={{ whiteSpace: 'nowrap' }}>
                      {tr(showPw ? 'aHide' : 'aShow')}
                    </button>
                  </div>
                </div>
                <div style={{ marginBottom: 10 }}>
                  <label>{tr('aPass2')}</label>
                  <input type={showPw ? 'text' : 'password'} value={pw2} onChange={(e) => setPw2(e.target.value)} maxLength={72} />
                </div>
                <div className="bar">
                  <i style={{ width: pw ? `${((s + 1) / 5) * 100}%` : '0%', background: strengthColors[s] }} />
                </div>
                <small className="mute">{pw ? tr(`aS${s}`) : ''}</small>
                <div className={`amsg${msg.ok ? ' ok' : ''}`}>{msg.text}</div>
                <button className="btn" style={{ width: '100%' }} onClick={doReset}>
                  {tr('fSet')}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
