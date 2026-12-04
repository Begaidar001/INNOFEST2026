'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Lang, t } from '@/lib/i18n';

interface CryDetectorSectionProps {
  lang: Lang;
  cryActive: boolean;
  clogs: string[];
  onRaiseCry: (src: string, force: boolean, reasonLabel?: string, aiPrompt?: string) => void;
  onAskAI: (prompt: string) => void;
}

export interface CryReason {
  code: string;
  kk: string;
  ru: string;
  risk: 'low' | 'medium' | 'high';
  riskKk: string;
  riskRu: string;
  promptKk: string;
  promptRu: string;
}

const CRY_REASONS: CryReason[] = [
  {
    code: 'hu',
    kk: 'Қарны ашты (hu)',
    ru: 'Проголодался (hu)',
    risk: 'medium',
    riskKk: 'Орташа риск — Тамақтандыру уақытын тексеріңіз',
    riskRu: 'Средний риск — Проверьте время кормления',
    promptKk: 'Балам қарны ашқан сияқты жылап жатыр (hu). Не істеуім керек?',
    promptRu: 'Малыш плачет, похоже проголодался (hu). Что мне делать?',
  },
  {
    code: 'bp',
    kk: 'Іші ауырып тұр / Колик (bp)',
    ru: 'Болит животик / Колики (bp)',
    risk: 'high',
    riskKk: 'Жоғары риск — Қатты жайсыздық / Дәрігер бақылауы қажет болуы мүмкін',
    riskRu: 'Высокий риск — Сильный дискомфорт / Может потребоваться врач',
    promptKk: 'Баламның іші ауырып / колик болып жылап жатқан сияқты (bp). Қалай көмектесемін?',
    promptRu: 'Похоже у малыша болит животик / колики (bp). Как помочь?',
  },
  {
    code: 'ti',
    kk: 'Ұйқысы келді (ti)',
    ru: 'Хочет спать (ti)',
    risk: 'low',
    riskKk: 'Төмен риск — Қалыпты жағдай, тыныш орта жасаңыз',
    riskRu: 'Низкий риск — Нормально, создайте спокойную обстановку',
    promptKk: 'Нәрестенің ұйқысы келіп мазасызданып жылап жатыр (ti). Қалай тыныштандырамын?',
    promptRu: 'Малыш капризничает и плачет от усталости (ti). Как уложить?',
  },
  {
    code: 'dc',
    kk: 'Жайсыздық / Жөргек (dc)',
    ru: 'Дискомфорт / Подгузник (dc)',
    risk: 'low',
    riskKk: 'Төмен риск — Жөргегі мен киімін тексеріңіз',
    riskRu: 'Низкий риск — Проверьте подгузник и одежду',
    promptKk: 'Балам жайсыздықтан жылап жатыр (dc). Нені тексеруім керек?',
    promptRu: 'Малыш плачет от дискомфорта (dc). Что проверить?',
  },
  {
    code: 'bu',
    kk: 'Кекіруі керек (bu)',
    ru: 'Нужно срыгнуть (bu)',
    risk: 'medium',
    riskKk: 'Орташа риск — Баланы тік күйде ұстаңыз',
    riskRu: 'Средний риск — Подержите малыша столбиком',
    promptKk: 'Тамақтандырғаннан кейін балам кекіре алмай жылап жатыр (bu). Не істеймін?',
    promptRu: 'После кормления малыш плачет, нужно срыгнуть (bu). Что делать?',
  },
  {
    code: 'ch',
    kk: 'Ыстықтады / Тоңды (ch)',
    ru: 'Жарко / Холодно (ch)',
    risk: 'high',
    riskKk: 'Жоғары риск — Дене қызуын (температура) өлшеңіз',
    riskRu: 'Высокий риск — Измерьте температуру тела',
    promptKk: 'Балам ыстықтап немесе тоңып жылап жатқан сияқты (ch). Температураны қалай тексеремін?',
    promptRu: 'Малыш плачет, возможно ему жарко или холодно (ch). Как проверить температуру?',
  },
];

function classifyCryFromAcoustics(peakHz: number, cryBandAvg: number, harmAvg: number): CryReason {
  if (peakHz >= 520 && harmAvg >= 62) return CRY_REASONS[1];
  if (cryBandAvg >= 120 && peakHz >= 410) return CRY_REASONS[0];
  if (harmAvg >= 70 && peakHz >= 450) return CRY_REASONS[5];
  if (cryBandAvg < 98 && peakHz < 420) return CRY_REASONS[2];
  if (peakHz >= 380 && peakHz < 440) return CRY_REASONS[4];
  return CRY_REASONS[3];
}

export default function CryDetectorSection({
  lang,
  cryActive,
  clogs,
  onRaiseCry,
  onAskAI,
}: CryDetectorSectionProps) {
  const [on, setOn] = useState(false);
  const [lvl, setLvl] = useState(0);
  const [adultPct, setAdultPct] = useState(0);
  const [cryPct, setCryPct] = useState(0);
  const [harmPct, setHarmPct] = useState(0);
  const [cryProgress, setCryProgress] = useState(0);
  const [detectedHz, setDetectedHz] = useState(0);
  const [adultFiltered, setAdultFiltered] = useState(false);
  const [denMsg, setDenMsg] = useState('');
  const [lastPrompt, setLastPrompt] = useState('');
  const [lastRisk, setLastRisk] = useState<{ level: 'low' | 'medium' | 'high'; text: string } | null>(null);
  const [playingSample, setPlayingSample] = useState<number | null>(null);
  const [notifMsg, setNotifMsg] = useState('');

  const acRef = useRef<AudioContext | null>(null);
  const anRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const cryFramesRef = useRef(0);

  const tr = (k: string) => t(k, lang);

  const stopMic = useCallback(() => {
    setOn(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    try {
      streamRef.current?.getTracks().forEach((x) => x.stop());
      acRef.current?.close();
    } catch {
      // ignore
    }
    streamRef.current = null;
    acRef.current = null;
    anRef.current = null;
    setLvl(0);
    setAdultPct(0);
    setCryPct(0);
    setHarmPct(0);
    setCryProgress(0);
    setDetectedHz(0);
    setAdultFiltered(false);
    cryFramesRef.current = 0;
  }, []);

  useEffect(() => {
    return () => stopMic();
  }, [stopMic]);

  const startMic = async () => {
    setDenMsg('');
    if (on) {
      stopMic();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      streamRef.current = stream;
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ac = new Ctx();
      acRef.current = ac;
      const an = ac.createAnalyser();
      an.fftSize = 4096;
      an.smoothingTimeConstant = 0.45;
      ac.createMediaStreamSource(stream).connect(an);
      anRef.current = an;
      setOn(true);

      const d = new Uint8Array(an.frequencyBinCount);
      const binHz = ac.sampleRate / an.fftSize;

      const bandAvg = (lo: number, hi: number) => {
        const b0 = Math.max(1, Math.floor(lo / binHz));
        const b1 = Math.min(d.length - 1, Math.ceil(hi / binHz));
        let s = 0;
        for (let i = b0; i <= b1; i++) s += d[i];
        return s / Math.max(1, b1 - b0 + 1);
      };

      const loop = () => {
        if (!anRef.current) return;
        anRef.current.getByteFrequencyData(d);

        const adultAvg = bandAvg(85, 275);
        const cryAvg = bandAvg(340, 850);
        const harmAvg = bandAvg(900, 2400);

        setLvl(Math.min(100, Math.round((Math.max(adultAvg, cryAvg) / 85) * 100)));
        setAdultPct(Math.min(100, Math.round((adultAvg / 85) * 100)));
        setCryPct(Math.min(100, Math.round((cryAvg / 80) * 100)));
        setHarmPct(Math.min(100, Math.round((harmAvg / 65) * 100)));

        // Peak pitch with subharmonic check to eliminate adult octave errors
        const s0 = Math.max(1, Math.floor(85 / binHz));
        const s1 = Math.min(d.length - 1, Math.ceil(1000 / binHz));
        let pkVal = 0;
        let pkBin = s0;
        for (let i = s0; i <= s1; i++) {
          if (d[i] > pkVal) {
            pkVal = d[i];
            pkBin = i;
          }
        }
        let peakHz = pkBin * binHz;
        if (peakHz >= 320) {
          const halfBin = Math.round(pkBin / 2);
          let subMax = 0;
          for (let b = Math.max(1, halfBin - 2); b <= Math.min(d.length - 1, halfBin + 2); b++) {
            if (d[b] > subMax) subMax = d[b];
          }
          if (subMax > pkVal * 0.45 && subMax > 55) {
            peakHz = halfBin * binHz;
          }
        }

        // Spectral crest (tonality) in 340-1800 Hz
        const c0 = Math.floor(340 / binHz);
        const c1 = Math.min(d.length - 1, Math.ceil(1800 / binHz));
        let cMax = 0;
        let cSum = 0;
        for (let i = c0; i <= c1; i++) {
          cSum += d[i];
          if (d[i] > cMax) cMax = d[i];
        }
        const crest = cMax / Math.max(1, cSum / Math.max(1, c1 - c0 + 1));

        setDetectedHz(pkVal > 45 ? Math.round(peakHz) : 0);

        // Adult speech filter
        const isAdult = pkVal > 45 && (peakHz < 320 || adultAvg >= cryAvg * 0.82);
        setAdultFiltered(isAdult);

        // Maximum sensitivity by default while keeping adult-speech rejection
        const minCry = 24;
        const targetFrames = 18;
        const isBabyCry =
          !isAdult &&
          peakHz >= 325 &&
          peakHz <= 950 &&
          cryAvg > minCry &&
          harmAvg > 14 &&
          cryAvg > adultAvg * 1.15 &&
          crest >= 1.75;

        if (isBabyCry) {
          cryFramesRef.current += 1;
          setCryProgress(Math.min(100, Math.round((cryFramesRef.current / targetFrames) * 100)));
          if (cryFramesRef.current >= targetFrames) {
            cryFramesRef.current = 0;
            setCryProgress(0);
            const reason = classifyCryFromAcoustics(peakHz, cryAvg, harmAvg);
            const label = lang === 'kk' ? reason.kk : reason.ru;
            const prompt = lang === 'kk' ? reason.promptKk : reason.promptRu;
            setLastPrompt(prompt);
            setLastRisk({ level: reason.risk, text: lang === 'kk' ? reason.riskKk : reason.riskRu });
            onRaiseCry(`mic (${Math.round(peakHz)} Hz)`, false, label, prompt);
          }
        } else {
          cryFramesRef.current = Math.max(0, cryFramesRef.current - 2);
          setCryProgress(Math.round((cryFramesRef.current / targetFrames) * 100));
        }

        rafRef.current = requestAnimationFrame(loop);
      };

      loop();
    } catch {
      setDenMsg(tr('cDen'));
      setOn(false);
    }
  };

  let statusText = on ? tr('cOn') : tr('cOff');
  if (cryActive) statusText = tr('cDet');
  else if (denMsg) statusText = denMsg;
  else if (on && adultFiltered) {
    statusText =
      lang === 'kk'
        ? `Ересек дауысы сүзілді (${detectedHz} Hz)`
        : `Речь взрослого отфильтрована (${detectedHz} Hz)`;
  }

  return (
    <div className="card">
      <h2>{tr('cT')}</h2>
      <p className="mute">{tr('cD')}</p>

      <div>
        <span className={`dot ${cryActive ? 'cry' : on ? 'on' : ''}`} />
        <b>{statusText}</b>
        {on && detectedHz > 0 && (
          <span className="mute" style={{ marginLeft: 8 }}>
            · {detectedHz} Hz
          </span>
        )}
      </div>

      <div className="bar">
        <i style={{ width: `${lvl}%` }} />
      </div>

      <div className="grid" style={{ marginBottom: 10 }}>
        <div>
          <label>{lang === 'kk' ? `Ересек (85–275 Hz): ${adultPct}%` : `Взрослый (85–275 Hz): ${adultPct}%`}</label>
          <div className="bar" style={{ height: 10, margin: '4px 0' }}>
            <i style={{ width: `${adultPct}%`, background: 'var(--blue)' }} />
          </div>
        </div>
        <div>
          <label>{lang === 'kk' ? `Сәби F0 (340–850 Hz): ${cryPct}%` : `Малыш F0 (340–850 Hz): ${cryPct}%`}</label>
          <div className="bar" style={{ height: 10, margin: '4px 0' }}>
            <i style={{ width: `${cryPct}%`, background: 'var(--pink)' }} />
          </div>
        </div>
        <div>
          <label>{lang === 'kk' ? `Гармоника (900–2400 Hz): ${harmPct}%` : `Гармоники (900–2400 Hz): ${harmPct}%`}</label>
          <div className="bar" style={{ height: 10, margin: '4px 0' }}>
            <i style={{ width: `${harmPct}%`, background: 'var(--mid)' }} />
          </div>
        </div>
      </div>

      {cryProgress > 0 && (
        <div style={{ marginBottom: 8 }}>
          <label style={{ color: 'var(--pink)' }}>
            {lang === 'kk' ? `Сәби жылауын растау: ${cryProgress}%` : `Подтверждение плача: ${cryProgress}%`}
          </label>
          <div className="bar" style={{ height: 10, margin: '4px 0' }}>
            <i style={{ width: `${cryProgress}%`, background: 'var(--bad)' }} />
          </div>
        </div>
      )}

      <div className="row">
        <button className="btn" onClick={startMic}>
          {on ? tr('cStop') : tr('cMic')}
        </button>
        <button
          className="btn g"
          onClick={() => {
            const picked = CRY_REASONS[Math.floor(Math.random() * CRY_REASONS.length)];
            const label = lang === 'kk' ? picked.kk : picked.ru;
            const prompt = lang === 'kk' ? picked.promptKk : picked.promptRu;
            setLastPrompt(prompt);
            setLastRisk({ level: picked.risk, text: lang === 'kk' ? picked.riskKk : picked.riskRu });
            onRaiseCry('demo', true, label, prompt);
          }}
        >
          {tr('cDemo')}
        </button>
        {[1, 2, 3, 4].map((num) => (
          <button
            key={num}
            className="btn g"
            style={{ fontSize: 12, padding: '8px 10px' }}
            onClick={() => {
              setPlayingSample(num);
              const audio = new Audio(`/audio/cry${num}.mp3`);
              audio.play().catch(() => {});
              const picked = CRY_REASONS[(num - 1) % CRY_REASONS.length];
              const label = lang === 'kk' ? picked.kk : picked.ru;
              const prompt = lang === 'kk' ? picked.promptKk : picked.promptRu;
              setLastPrompt(prompt);
              setLastRisk({ level: picked.risk, text: lang === 'kk' ? picked.riskKk : picked.riskRu });
              setCryPct(88);
              setHarmPct(76);
              setAdultPct(18);
              setDetectedHz(445 + num * 25);
              onRaiseCry(`audio #${num}`, true, label, prompt);
              audio.onended = () => setPlayingSample(null);
            }}
          >
            {playingSample === num ? '🔊 ' : '▶ '}
            {lang === 'kk' ? `Сәби #${num}` : `Малыш #${num}`}
          </button>
        ))}
        <button
          className="btn b"
          onClick={async () => {
            try {
              if ('Notification' in window) {
                const perm = await Notification.requestPermission();
                setNotifMsg(
                  perm === 'granted'
                    ? lang === 'kk'
                      ? '✓ Хабарламалар қосылды!'
                      : '✓ Уведомления включены!'
                    : lang === 'kk'
                      ? 'Хабарламаға рұқсат берілмеді'
                      : 'Уведомления отклонены'
                );
                setTimeout(() => setNotifMsg(''), 3000);
              }
            } catch {
              // ignore
            }
          }}
        >
          {tr('cNot')}
        </button>
      </div>
      {notifMsg && (
        <div className="mute" style={{ marginTop: 6, fontWeight: 700, color: 'var(--ok)' }}>
          {notifMsg}
        </div>
      )}

      {cryActive && (
        <div
          className="alert"
          style={{
            display: 'block',
            margin: '12px 0 0',
            borderColor: lastRisk?.level === 'high' ? 'var(--bad)' : 'var(--pink)',
            background: lastRisk?.level === 'high' ? '#FFE4E8' : 'var(--pink2)',
          }}
        >
          <div>{tr('cAl')}</div>
          {lastRisk && (
            <div
              style={{
                marginTop: 6,
                fontSize: 13,
                color: lastRisk.level === 'high' ? 'var(--bad)' : lastRisk.level === 'medium' ? '#92400e' : '#166534',
              }}
            >
              {lastRisk.text}
            </div>
          )}
          {lastPrompt && (
            <button
              className="btn b"
              style={{ marginTop: 8, padding: '6px 12px', fontSize: 13 }}
              onClick={() => onAskAI(lastPrompt)}
            >
              {lang === 'kk' ? 'AI көмекшіден кеңес сұрау' : 'Спросить совет у AI'}
            </button>
          )}
        </div>
      )}

      <b style={{ display: 'block', marginTop: 12 }}>{tr('cLog')}</b>
      <ul className="log">
        {clogs.length ? clogs.map((x, i) => <li key={i}>{x}</li>) : <li>{tr('cNone')}</li>}
      </ul>
      <p className="mute">{tr('cWarn')}</p>
    </div>
  );
}
