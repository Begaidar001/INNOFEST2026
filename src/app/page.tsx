'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Lang, TabId, t } from '@/lib/i18n';
import {
  G,
  lsGet,
  lsSet,
  UserAccount,
  SessionData,
  DiaperState,
  ChildProfile,
  ContactsConfig,
  MarketProduct,
  TrustedContact,
} from '@/lib/storage';
import AuthLanding, { AnashymLogo } from '@/components/AuthLanding';
import DiaperSection from '@/components/DiaperSection';
import CryDetectorSection from '@/components/CryDetectorSection';
import StatSection from '@/components/StatSection';
import ProfileSection, { calcBdMonths } from '@/components/ProfileSection';
import MarketSection from '@/components/MarketSection';
import AnashymChatSection, { ExternalChatPrompt } from '@/components/AnashymChatSection';
import SosSection from '@/components/SosSection';
import AdminSection from '@/components/AdminSection';

const dayKey = (d: number) => new Date(d).toDateString();

export default function Home() {
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(0);
  const [lang, setLang] = useState<Lang>('kk');
  const [uid, setUid] = useState<string | null>(null);
  const [curUser, setCurUser] = useState<UserAccount | null>(null);
  const [tab, setTab] = useState<TabId>('diaper');

  // Per-user app state
  const [diaper, setDiaperState] = useState<DiaperState | null>(null);
  const [months, setMonthsState] = useState<number>(0);
  const [cries, setCriesState] = useState<number[]>([]);
  const [child, setChildState] = useState<ChildProfile>({ name: '', bd: '', photos: {} });
  const [fakeBd, setFakeBd] = useState(false);
  const [contacts, setContactsState] = useState<ContactsConfig>({ wait: 5, ring: 25, list: [] });
  const [customProducts, setCustomProductsState] = useState<MarketProduct[]>([]);
  const [prodPhotos, setProdPhotosState] = useState<Record<number, string>>({});
  const [cart, setCart] = useState<Record<number, number>>({});

  // Cry alert, vibration, siren & escalation state
  const [cryActive, setCryActive] = useState(false);
  const [ovOpen, setOvOpen] = useState(false);
  const [ovStep, setOvStep] = useState(0);
  const [ovList, setOvList] = useState<TrustedContact[]>([]);
  const [clogs, setClogs] = useState<string[]>([]);
  const [externalPrompt, setExternalPrompt] = useState<ExternalChatPrompt | null>(null);

  const lastEpRef = useRef(0);
  const vibTRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sirTRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const escTRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chTRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const cryActiveRef = useRef(false);

  useEffect(() => {
    cryActiveRef.current = cryActive;
  }, [cryActive]);

  const loadUser = useCallback((userId: string) => {
    const us = G.get<UserAccount[]>('an_users', []);
    const found = us.find((u) => u.id === userId) || null;
    if (!found) {
      G.del('an_sess');
      setUid(null);
      setCurUser(null);
      return;
    }
    setUid(userId);
    setCurUser(found);
    setDiaperState(lsGet<DiaperState | null>(userId, 'an_d', null));
    setMonthsState(lsGet<number>(userId, 'an_m', 0));
    setCriesState(lsGet<number[]>(userId, 'an_cry', []));
    setChildState(lsGet<ChildProfile>(userId, 'an_c', { name: '', bd: '', photos: {} }));
    setContactsState(lsGet<ContactsConfig>(userId, 'an_t', { wait: 5, ring: 25, list: [] }));
    setCustomProductsState(lsGet<MarketProduct[]>(userId, 'an_p', []));
    setProdPhotosState(lsGet<Record<number, string>>(userId, 'an_ph', {}));
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      setNow(Date.now());
      const savedLang = G.get<Lang>('an_l', 'kk');
      setLang(savedLang);
      const sess = G.get<SessionData | null>('an_sess', null);
      if (sess && sess.exp >= Date.now()) {
        loadUser(sess.uid);
      } else if (sess) {
        G.del('an_sess');
      }
      setReady(true);
    });
  }, [loadUser]);

  const tr = useCallback((k: string) => t(k, lang), [lang]);

  const toggleLang = () => {
    const next: Lang = lang === 'kk' ? 'ru' : 'kk';
    setLang(next);
    G.set('an_l', next);
  };

  // State setters synced to localStorage
  const setDiaper = (d: DiaperState | null) => {
    setDiaperState(d);
    if (uid) lsSet(uid, 'an_d', d);
  };
  const setMonths = (m: number) => {
    const clamped = Math.max(0, Math.min(96, m));
    setMonthsState(clamped);
    if (uid) lsSet(uid, 'an_m', clamped);
  };
  const setCries = (c: number[]) => {
    const sliced = c.slice(-600);
    setCriesState(sliced);
    if (uid) lsSet(uid, 'an_cry', sliced);
  };
  const setChild = (c: ChildProfile) => {
    setChildState(c);
    if (uid) lsSet(uid, 'an_c', c);
  };
  const setContacts = (c: ContactsConfig) => {
    setContactsState(c);
    if (uid) lsSet(uid, 'an_t', c);
  };
  const setCustomProducts = (p: MarketProduct[]) => {
    setCustomProductsState(p);
    if (uid) lsSet(uid, 'an_p', p);
  };
  const setProdPhotos = (p: Record<number, string>) => {
    setProdPhotosState(p);
    if (uid) lsSet(uid, 'an_ph', p);
  };

  const addLog = useCallback((txt: string) => {
    setClogs((prev) => [`${new Date().toLocaleTimeString()} — ${txt}`, ...prev].slice(0, 30));
  }, []);

  // Audio & vibration helpers
  const actx = () => {
    try {
      if (!ctxRef.current) {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ctxRef.current = new Ctx();
      }
      if (ctxRef.current.state === 'suspended') ctxRef.current.resume();
    } catch {
      // ignore
    }
    return ctxRef.current;
  };

  const beep = useCallback((f = 660) => {
    try {
      const c = actx();
      if (!c) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.connect(g);
      g.connect(c.destination);
      o.frequency.value = f;
      g.gain.value = 0.15;
      o.start();
      o.stop(c.currentTime + 0.35);
    } catch {
      // ignore
    }
  }, []);

  const stopVib = useCallback(() => {
    if (vibTRef.current) clearInterval(vibTRef.current);
    vibTRef.current = null;
    try {
      navigator.vibrate?.(0);
    } catch {
      // ignore
    }
  }, []);

  const startVib = useCallback(
    (strong = false) => {
      stopVib();
      const pt = strong ? [900, 120, 900, 120, 900] : [500, 200, 500];
      const fire = () => {
        try {
          navigator.vibrate?.(pt);
        } catch {
          // ignore
        }
      };
      fire();
      vibTRef.current = setInterval(fire, strong ? 3200 : 1300);
    },
    [stopVib]
  );

  const stopSiren = useCallback(() => {
    if (sirTRef.current) clearInterval(sirTRef.current);
    sirTRef.current = null;
  }, []);

  const startSiren = useCallback(() => {
    stopSiren();
    const c = actx();
    if (!c) return;
    let hi = false;
    const fire = () => {
      try {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'square';
        o.frequency.value = hi ? 1000 : 650;
        hi = !hi;
        g.gain.value = 0.8;
        o.connect(g);
        g.connect(c.destination);
        o.start();
        o.stop(c.currentTime + 0.28);
      } catch {
        // ignore
      }
    };
    fire();
    sirTRef.current = setInterval(fire, 300);
  }, [stopSiren]);

  const doneAlert = useCallback(
    (msg: string) => {
      setCryActive(false);
      setOvOpen(false);
      if (escTRef.current) clearTimeout(escTRef.current);
      if (chTRef.current) clearTimeout(chTRef.current);
      stopVib();
      stopSiren();
      addLog(msg);
    },
    [addLog, stopSiren, stopVib]
  );

  const callAtIndexRef = useRef<(idx: number, list: TrustedContact[], ringSec: number) => void>(() => {});
  const callAtIndex = useCallback(
    (idx: number, list: TrustedContact[], ringSec: number) => {
      if (!cryActiveRef.current || !list.length) return;
      const k = idx % list.length;
      const c = list[k];
      setOvStep(k);
      addLog(`${tr('tCall')} ${c.name || c.phone}`);

      const clean = c.phone.replace(/[^+\d]/g, '');
      if (clean.length >= 10) {
        fetch('/api/sos-call', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ to: clean, name: c.name }),
        })
          .then((r) => r.json())
          .then((d) => {
            if (d?.ok && d?.mode === 'twilio') {
              addLog(`✓ Авто-қоңырау жіберілді (${c.phone})`);
            }
          })
          .catch(() => {});
      }

      if (chTRef.current) clearTimeout(chTRef.current);
      chTRef.current = setTimeout(() => {
        callAtIndexRef.current(idx + 1, list, ringSec);
      }, Math.max(10, ringSec || 25) * 1000);
    },
    [addLog, tr]
  );
  useEffect(() => {
    callAtIndexRef.current = callAtIndex;
  }, [callAtIndex]);

  const escalate = useCallback(() => {
    const valid = contacts.list.filter((c) => c.phone.trim());
    setOvList(valid);
    setOvOpen(true);
    startVib(true);
    startSiren();
    if (escTRef.current) clearTimeout(escTRef.current);
    if (chTRef.current) clearTimeout(chTRef.current);
    if (!valid.length) return;
    cryActiveRef.current = true;
    callAtIndex(0, valid, contacts.ring || 25);
  }, [callAtIndex, contacts, startSiren, startVib]);

  const raiseCry = useCallback(
    (src: string, force = false, reasonLabel?: string) => {
      if (cryActiveRef.current && !force) return;
      const n = Date.now();
      if (force || n - lastEpRef.current > 120000) {
        setCries([...cries, n]);
        lastEpRef.current = n;
      }
      setCryActive(true);
      cryActiveRef.current = true;
      startVib(false);
      beep();
      addLog(`${tr('cDet')} (${src}${reasonLabel ? ` · ${reasonLabel}` : ''})`);
      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('Анашым', { body: tr('cAl') });
        }
      } catch {
        // ignore
      }
      if (escTRef.current) clearTimeout(escTRef.current);
      const waitMs = Math.max(0.2, contacts.wait || 5) * 60000;
      escTRef.current = setTimeout(escalate, waitMs);
    },
    [addLog, beep, contacts.wait, cries, escalate, setCries, startVib, tr]
  );

  const handleLogout = () => {
    G.del('an_sess');
    setUid(null);
    setCurUser(null);
  };

  const handleDeleteAccount = () => {
    if (!uid) return;
    const us = G.get<UserAccount[]>('an_users', []);
    G.set(
      'an_users',
      us.filter((u) => u.id !== uid)
    );
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(`a_${uid}_`))
        .forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore
    }
    handleLogout();
  };

  if (!ready) return null;

  if (!curUser) {
    return (
      <AuthLanding
        lang={lang}
        onToggleLang={toggleLang}
        onLoginSuccess={(newUid) => loadUser(newUid)}
      />
    );
  }

  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const criesToday = cries.filter((x) => dayKey(x) === dayKey(now)).length;

  let diaperStatus = lang === 'kk' ? 'іске қосылмаған' : 'не запущен';
  if (diaper) {
    const auto = Math.floor(Math.max(0, now - diaper.t0) / (diaper.hrs * 3600000));
    const left = Math.max(0, diaper.total - diaper.used - auto);
    diaperStatus = `${left} / ${diaper.total} (әр ${diaper.hrs} сағ сайын)`;
  }

  const isBirthdayToday = (() => {
    if (fakeBd) return true;
    if (!child.bd) return false;
    const b = new Date(child.bd);
    const n = new Date();
    return b.getMonth() === n.getMonth() && b.getDate() === n.getDate();
  })();
  const ageNow = (() => {
    const m = calcBdMonths(child.bd);
    return m === null ? 0 : Math.floor(m / 12);
  })();
  const showBirthdayBanner = isBirthdayToday && !child.photos[fakeBd ? ageNow + 1 : ageNow];

  const currentContact = ovList.length ? ovList[ovStep % ovList.length] : null;
  const cleanPhone = currentContact ? currentContact.phone.replace(/[^+\d]/g, '') : '';

  return (
    <div id="app" style={{ display: 'block' }}>
      <header>
        <div className="logo">
          <AnashymLogo className="lg" />
          <span>
            Ана<b>шым</b>
          </span>
        </div>
        <nav id="nav">
          {(
            [
              ['diaper', 'nD'],
              ['cry', 'nC'],
              ['stat', 'nS'],
              ['prof', 'nP'],
              ['shop', 'nM'],
              ['bot', 'nB'],
              ['sos', 'nT'],
              ['demo', 'nDm'],
              ...(curUser.role === 'admin' || curUser.email === 'admin@anashym.kz'
                ? ([['admin', 'nA']] as Array<[TabId, string]>)
                : []),
            ] as Array<[TabId, string]>
          ).map(([id, key]) => (
            <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
              {tr(key)}
              {id === 'shop' && (
                <span
                  style={{
                    background: 'var(--pink)',
                    color: '#fff',
                    borderRadius: 99,
                    padding: '0 7px',
                    marginLeft: 6,
                  }}
                >
                  {cartCount}
                </span>
              )}
            </button>
          ))}
          <span className="mute" style={{ fontWeight: 700 }}>
            {tr('aHi')} {curUser.name.split(' ')[0]}
          </span>
          <button id="lg" onClick={toggleLang}>
            {lang === 'kk' ? 'RU' : 'KK'}
          </button>
          <button onClick={handleLogout}>{tr('aOut')}</button>
        </nav>
      </header>

      <main>
        {showBirthdayBanner && (
          <div className="alert" style={{ display: 'block' }}>
            {tr('pBdMsg')}
          </div>
        )}

        <div className="hero">
          <div>
            <h1>{tr('hT')}</h1>
            <p>{tr('hS')}</p>
          </div>
          <AnashymLogo className="hlogo" />
        </div>

        <div style={{ display: tab === 'diaper' ? 'block' : 'none' }}>
          <DiaperSection
            lang={lang}
            diaper={diaper}
            setDiaper={setDiaper}
            months={months}
            setMonths={setMonths}
          />
        </div>

        <div style={{ display: tab === 'cry' ? 'block' : 'none' }}>
          <CryDetectorSection
            lang={lang}
            cryActive={cryActive}
            clogs={clogs}
            onRaiseCry={raiseCry}
            onAskAI={(promptText) => {
              setTab('bot');
              setExternalPrompt({ id: Date.now(), text: promptText });
            }}
          />
        </div>

        <div style={{ display: tab === 'stat' ? 'block' : 'none' }}>
          <StatSection
            lang={lang}
            months={months}
            setMonths={setMonths}
            cries={cries}
            onAddCry={() => setCries([...cries, Date.now()])}
            onClearCries={() => setCries([])}
          />
        </div>

        <div style={{ display: tab === 'prof' ? 'block' : 'none' }}>
          <ProfileSection
            lang={lang}
            child={child}
            setChild={setChild}
            fakeBd={fakeBd}
            setFakeBd={setFakeBd}
            onSyncMonths={setMonths}
            onLogout={handleLogout}
            onDeleteAccount={handleDeleteAccount}
          />
        </div>

        <div style={{ display: tab === 'shop' ? 'block' : 'none' }}>
          <MarketSection
            lang={lang}
            customProducts={customProducts}
            setCustomProducts={setCustomProducts}
            photos={prodPhotos}
            setPhotos={setProdPhotos}
            cart={cart}
            setCart={setCart}
          />
        </div>

        <div style={{ display: tab === 'bot' ? 'block' : 'none' }}>
          <AnashymChatSection
            lang={lang}
            babyMonths={months}
            criesToday={criesToday}
            diaperStatus={diaperStatus}
            externalPrompt={externalPrompt}
          />
        </div>

        <div style={{ display: tab === 'sos' ? 'block' : 'none' }}>
          <SosSection
            lang={lang}
            contacts={contacts}
            setContacts={setContacts}
            onTestCall={() => {
              setCryActive(true);
              cryActiveRef.current = true;
              escalate();
            }}
            onLostPhone={() => {
              setCryActive(true);
              cryActiveRef.current = true;
              startVib(false);
              escalate();
            }}
          />
        </div>

        <div style={{ display: tab === 'demo' ? 'block' : 'none' }}>
          <div className="card">
            <h2>{lang === 'kk' ? 'Жүйенің толық MVP демонстрациясы' : 'Полная MVP-демонстрация системы'}</h2>
            <p className="mute">
              {lang === 'kk'
                ? '«Анашым» — есту қабілеті нашар аналарға арналған 4 негізгі модульден тұратын экожүйе:'
                : '«Анашым» — экосистема для слабослышащих мам, состоящая из 4 ключевых модулей:'}
            </p>
            <div className="grid">
              <div className="stat">
                <span>1</span>
                <small>{lang === 'kk' ? 'Audio AI (340–2400 Hz сүзгісі)' : 'Audio AI (фильтр 340–2400 Hz)'}</small>
              </div>
              <div className="stat">
                <span>2</span>
                <small>{lang === 'kk' ? 'Кіріс қоңырау + Діріл дабылы' : 'Входящий звонок + Вибросигнал'}</small>
              </div>
              <div className="stat">
                <span>3</span>
                <small>{lang === 'kk' ? 'Groq AI Педиатр-көмекші' : 'Groq AI Педиатр-помощник'}</small>
              </div>
              <div className="stat">
                <span>4</span>
                <small>{lang === 'kk' ? 'Жөргек, Галерея және Маркет' : 'Подгузники, Галерея и Маркет'}</small>
              </div>
            </div>
            <div className="row" style={{ marginTop: 14 }}>
              <button className="btn" onClick={() => setTab('cry')}>
                {lang === 'kk' ? 'Жылау дабылын тексеру' : 'Проверить датчик плача'}
              </button>
              <button className="btn b" onClick={() => setTab('bot')}>
                {lang === 'kk' ? 'AI Чат-ботты ашу' : 'Открыть AI Чат-бот'}
              </button>
              <button className="btn g" onClick={() => setTab('shop')}>
                {lang === 'kk' ? 'Маркетке өту' : 'Перейти в Маркет'}
              </button>
            </div>
          </div>
        </div>

        {(curUser.role === 'admin' || curUser.email === 'admin@anashym.kz') && (
          <div style={{ display: tab === 'admin' ? 'block' : 'none' }}>
            <AdminSection lang={lang} currentUser={curUser} />
          </div>
        )}
      </main>

      {cryActive && (
        <div id="bar">
          <span>{tr('barT')}</span>
          <button className="btn" onClick={() => doneAlert(tr('tOk'))}>
            {tr('ack')}
          </button>
        </div>
      )}

      {ovOpen && (
        <div id="ov">
          <div style={{ maxWidth: 440, width: '100%' }}>
            <svg className="ringi" viewBox="0 0 24 24" width="76" height="76" fill="#fff" style={{ margin: '0 auto' }}>
              <path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1z" />
            </svg>
            <h2 style={{ fontSize: 26 }}>{currentContact ? tr('tCall') : tr('tNo')}</h2>
            {!currentContact && (
              <a href="tel:103" style={{ margin: '10px 0' }}>
                📞 103 — {lang === 'kk' ? 'Жедел жәрдем шақыру' : 'Вызвать скорую (103)'}
              </a>
            )}
            {currentContact && (
              <>
                <div style={{ fontWeight: 800 }}>
                  {tr('tStep')} {(ovStep % ovList.length) + 1}/{ovList.length}
                </div>
                <div style={{ fontSize: 26, fontWeight: 800, margin: '8px 0' }}>
                  {currentContact.name || ''}
                </div>
                <a href={`tel:${cleanPhone}`}>
                  {tr('tDo')} {currentContact.phone}
                </a>
                <a
                  href={`https://wa.me/${cleanPhone.replace(/\+/g, '')}?text=${encodeURIComponent(
                    lang === 'kk'
                      ? 'Анашым дабылы! Бала жылап жатыр, шұғыл қараңыз!'
                      : 'Тревога Анашым! Малыш плачет, срочно проверьте!'
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: 16 }}
                >
                  💬 WhatsApp {lang === 'kk' ? 'хабарлама жіберу' : 'отправить сообщение'}
                </a>
                <a
                  href={`sms:${cleanPhone}?body=${encodeURIComponent(
                    lang === 'kk'
                      ? 'Анашым дабылы! Бала жылап жатыр, шұғыл қараңыз!'
                      : 'Тревога Анашым! Малыш плачет, срочно проверьте!'
                  )}`}
                  style={{ fontSize: 16 }}
                >
                  ✉️ SMS {lang === 'kk' ? 'жіберу' : 'отправить'}
                </a>
              </>
            )}
            <div className="row" style={{ justifyContent: 'center' }}>
              <button
                className="btn"
                style={{ fontSize: 16 }}
                onClick={() =>
                  doneAlert(
                    `${tr('tAnL')} ${currentContact ? currentContact.name || currentContact.phone : ''}`
                  )
                }
              >
                {tr('tAns')}
              </button>
              <button
                className="btn"
                style={{ fontSize: 16 }}
                onClick={() => {
                  if (ovList.length) callAtIndex(ovStep + 1, ovList, contacts.ring || 25);
                }}
              >
                {tr('tNoA')}
              </button>
            </div>
            <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}>
              <button className="btn" onClick={() => doneAlert(tr('tOk'))}>
                {tr('ack')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
