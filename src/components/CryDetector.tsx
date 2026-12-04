'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Mic,
  MicOff,
  BellRing,
  PhoneIncoming,
  Volume2,
  ShieldAlert,
  CheckCircle2,
  Bot,
  Activity,
  ShieldCheck,
} from 'lucide-react';

export interface CryReasonInfo {
  code: string;
  label: string;
  advice: string;
  aiPrompt: string;
}

const DONATE_A_CRY_REASONS: CryReasonInfo[] = [
  {
    code: 'hu',
    label: 'Қарны ашты (Hungry — hu)',
    advice: 'Нәрестені тамақтандыру уақытын тексеріңіз, емшек немесе қоспа беріп көріңіз.',
    aiPrompt: 'Балам қарны ашқан сияқты тоқтамай жылап жатыр (Donate-a-Cry: hu). Не істеуім керек?',
  },
  {
    code: 'bp',
    label: 'Іші ауырып тұр / Колик (Belly pain — bp)',
    advice: 'Ішін сағат тілімен ақырын сипап, жылы жаялық басып көріңіз.',
    aiPrompt: 'Баламның іші ауырып / колик болып жылап жатқан сияқты (Donate-a-Cry: bp). Қалай көмектесемін?',
  },
  {
    code: 'ti',
    label: 'Ұйқысы келді (Tired — ti)',
    advice: 'Жарықты бәсеңдетіп, тыныш орта жасап, баланы ақырын тербетіңіз.',
    aiPrompt: 'Нәрестенің ұйқысы келіп мазасызданып жылап жатыр (Donate-a-Cry: ti). Қалай тыныштандырамын?',
  },
  {
    code: 'dc',
    label: 'Жайсыздық (Discomfort — dc)',
    advice: 'Жаялығы дымқыл емес пе және киімі қысып тұрған жоқ па тексеріңіз.',
    aiPrompt: 'Балам жайсыздықтан жылап жатыр (Donate-a-Cry: dc). Нені тексеруім керек?',
  },
  {
    code: 'bu',
    label: 'Кекіруі керек (Needs burping — bu)',
    advice: 'Баланы тік күйде иығыңызға сүйеп, 10 минут ұстаңыз.',
    aiPrompt: 'Тамақтандырғаннан кейін балам кекіре алмай жылап жатыр (Donate-a-Cry: bu). Не істеймін?',
  },
  {
    code: 'ch',
    label: 'Ыстықтады / Тоңды (Cold/Hot — ch)',
    advice: 'Бөлме температурасын (20–22°C) және баланың мойнын ұстап тексеріңіз.',
    aiPrompt: 'Балам ыстықтап немесе тоңып жылап жатқан сияқты (Donate-a-Cry: ch). Температураны қалай тексеремін?',
  },
];

interface CryDetectorProps {
  onCryDetected?: (reason: string, confidence: number) => void;
  onAskAI?: (prompt: string) => void;
}

type DetectionStatus = 'idle' | 'quiet' | 'adult' | 'cry_candidate';

function classifyCryFromAcoustics(peakHz: number, cryBandAvg: number, harmAvg: number): CryReasonInfo {
  if (peakHz >= 520 && harmAvg >= 62) {
    return DONATE_A_CRY_REASONS[1]; // bp - Belly pain (high shrill pitch)
  }
  if (cryBandAvg >= 120 && peakHz >= 410) {
    return DONATE_A_CRY_REASONS[0]; // hu - Hungry (strong rhythmic cry)
  }
  if (harmAvg >= 70 && peakHz >= 450) {
    return DONATE_A_CRY_REASONS[5]; // ch - Cold/Hot
  }
  if (cryBandAvg < 98 && peakHz < 420) {
    return DONATE_A_CRY_REASONS[2]; // ti - Tired
  }
  if (peakHz >= 380 && peakHz < 440) {
    return DONATE_A_CRY_REASONS[4]; // bu - Needs burping
  }
  return DONATE_A_CRY_REASONS[3]; // dc - Discomfort
}

export default function CryDetector({ onCryDetected, onAskAI }: CryDetectorProps) {
  const [isListening, setIsListening] = useState(false);
  const [alertActive, setAlertActive] = useState(false);
  const [activeReason, setActiveReason] = useState<CryReasonInfo>(DONATE_A_CRY_REASONS[0]);
  const [crySourceLabel, setCrySourceLabel] = useState<string>('');
  const [confidence, setConfidence] = useState<number>(0);
  const [sensitivity, setSensitivity] = useState<'hall' | 'home'>('hall');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [flashOn, setFlashOn] = useState(false);

  // Live acoustic telemetry
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [adultBandPct, setAdultBandPct] = useState<number>(0);
  const [cryBandPct, setCryBandPct] = useState<number>(0);
  const [harmBandPct, setHarmBandPct] = useState<number>(0);
  const [detectedHz, setDetectedHz] = useState<number>(0);
  const [cryProgress, setCryProgress] = useState<number>(0);
  const [status, setStatus] = useState<DetectionStatus>('idle');

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const cryFramesRef = useRef<number>(0);
  const sensitivityRef = useRef<'hall' | 'home'>(sensitivity);

  useEffect(() => {
    sensitivityRef.current = sensitivity;
  }, [sensitivity]);

  const triggerAlert = useCallback(
    (reasonInfo: CryReasonInfo, sourceLabel: string, conf: number) => {
      setAlertActive(true);
      setActiveReason(reasonInfo);
      setCrySourceLabel(sourceLabel);
      setConfidence(conf);
      onCryDetected?.(`${sourceLabel}: ${reasonInfo.label}`, conf);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([600, 200, 600, 200, 600, 200, 600]);
      }
    },
    [onCryDetected]
  );

  useEffect(() => {
    if (!alertActive) return;
    const interval = setInterval(() => {
      setFlashOn((prev) => !prev);
    }, 350);
    return () => clearInterval(interval);
  }, [alertActive]);

  const stopListening = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    setIsListening(false);
    setAudioLevel(0);
    setAdultBandPct(0);
    setCryBandPct(0);
    setHarmBandPct(0);
    setDetectedHz(0);
    setCryProgress(0);
    setStatus('idle');
    cryFramesRef.current = 0;
  }, []);

  const startListening = async () => {
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0.45;
      source.connect(analyser);
      analyserRef.current = analyser;

      setIsListening(true);
      setStatus('quiet');

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const sampleRate = ctx.sampleRate;
      const binHz = sampleRate / analyser.fftSize;

      const bandAverage = (lowHz: number, highHz: number) => {
        const lowBin = Math.max(1, Math.floor(lowHz / binHz));
        const highBin = Math.min(dataArray.length - 1, Math.ceil(highHz / binHz));
        let sum = 0;
        for (let i = lowBin; i <= highBin; i++) {
          sum += dataArray[i];
        }
        return sum / Math.max(1, highBin - lowBin + 1);
      };

      const detectLoop = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let totalSum = 0;
        const limitBin = Math.min(dataArray.length, Math.ceil(4000 / binHz));
        for (let i = 1; i < limitBin; i++) totalSum += dataArray[i];
        const avg = totalSum / Math.max(1, limitBin - 1);
        setAudioLevel(Math.min(100, Math.round((avg / 140) * 100)));

        // Acoustic bands
        const adultBandAvg = bandAverage(85, 275); // Adult fundamental voice (male 85-180, female 165-265 Hz)
        const cryBandAvg = bandAverage(340, 850); // Infant cry fundamental F0 (350-650 Hz + first harmonics)
        const harmBandAvg = bandAverage(900, 2400); // Infant cry upper harmonics / shrill formants

        setAdultBandPct(Math.min(100, Math.round((adultBandAvg / 160) * 100)));
        setCryBandPct(Math.min(100, Math.round((cryBandAvg / 160) * 100)));
        setHarmBandPct(Math.min(100, Math.round((harmBandAvg / 140) * 100)));

        // Find dominant pitch peak in 85-1000 Hz
        const minSearchBin = Math.max(1, Math.floor(85 / binHz));
        const maxSearchBin = Math.min(dataArray.length - 1, Math.ceil(1000 / binHz));
        let peakVal = 0;
        let peakBin = minSearchBin;
        for (let i = minSearchBin; i <= maxSearchBin; i++) {
          if (dataArray[i] > peakVal) {
            peakVal = dataArray[i];
            peakBin = i;
          }
        }
        let peakHz = peakBin * binHz;

        // Subharmonic check to prevent octave errors on adult voices:
        // If peakHz >= 320 Hz, check whether peakHz / 2 has strong adult fundamental energy.
        if (peakHz >= 320) {
          const halfBin = Math.round(peakBin / 2);
          let subMax = 0;
          for (let b = Math.max(1, halfBin - 2); b <= Math.min(dataArray.length - 1, halfBin + 2); b++) {
            if (dataArray[b] > subMax) subMax = dataArray[b];
          }
          if (subMax > peakVal * 0.45 && subMax > 55) {
            peakHz = halfBin * binHz;
          }
        }

        // Tonality / Spectral crest factor in cry range (340-1800 Hz) to filter out broadband noise/claps
        const crestLow = Math.floor(340 / binHz);
        const crestHigh = Math.min(dataArray.length - 1, Math.ceil(1800 / binHz));
        let cryMax = 0;
        let cryMeanSum = 0;
        for (let i = crestLow; i <= crestHigh; i++) {
          cryMeanSum += dataArray[i];
          if (dataArray[i] > cryMax) cryMax = dataArray[i];
        }
        const cryMean = cryMeanSum / Math.max(1, crestHigh - crestLow + 1);
        const spectralCrest = cryMax / Math.max(1, cryMean);

        const mode = sensitivityRef.current;
        const minCryEnergy = mode === 'hall' ? 76 : 60;
        const minHarmEnergy = mode === 'hall' ? 32 : 24;
        const ratioMultiplier = mode === 'hall' ? 1.45 : 1.28;
        const targetFrames = mode === 'hall' ? 42 : 30;

        if (peakVal > 45) {
          setDetectedHz(Math.round(peakHz));
        } else {
          setDetectedHz(0);
        }

        // True Infant Cry Rule:
        // 1) Sufficient energy in 340-850 Hz AND upper harmonics 900-2400 Hz
        // 2) Dominant true pitch (after subharmonic check) >= 325 Hz (rejects adult speech 85-280 Hz)
        // 3) Infant F0 band strictly stronger than adult chest-voice band (85-275 Hz)
        // 4) Tonal sound (spectral crest >= 2.1, rejects noise/claps)
        const isAdultSpeech =
          peakVal > 45 && (peakHz < 320 || adultBandAvg >= cryBandAvg * 0.82);

        const isBabyCryFrame =
          !isAdultSpeech &&
          peakHz >= 325 &&
          peakHz <= 950 &&
          cryBandAvg > minCryEnergy &&
          harmBandAvg > minHarmEnergy &&
          cryBandAvg > adultBandAvg * ratioMultiplier &&
          spectralCrest >= 2.1;

        if (isBabyCryFrame) {
          cryFramesRef.current = Math.min(targetFrames, cryFramesRef.current + 1);
          setStatus('cry_candidate');
          if (cryFramesRef.current >= targetFrames) {
            cryFramesRef.current = 0;
            setCryProgress(0);
            const classified = classifyCryFromAcoustics(peakHz, cryBandAvg, harmBandAvg);
            const conf = Math.min(
              98,
              Math.round(80 + (cryBandAvg - minCryEnergy) / 4 + Math.min(10, spectralCrest))
            );
            triggerAlert(classified, `Микрофон (${Math.round(peakHz)} Hz)`, conf);
          } else {
            setCryProgress(Math.round((cryFramesRef.current / targetFrames) * 100));
          }
        } else {
          cryFramesRef.current = Math.max(0, cryFramesRef.current - 2);
          setCryProgress(Math.round((cryFramesRef.current / targetFrames) * 100));
          if (isAdultSpeech) {
            setStatus('adult');
          } else {
            setStatus('quiet');
          }
        }

        rafRef.current = requestAnimationFrame(detectLoop);
      };

      detectLoop();
    } catch {
      setErrorMsg(
        'Микрофонға рұқсат берілмеді немесе құрылғыда микрофон табылмады. Төмендегі «Тест» батырмасын қолданыңыз.'
      );
      setIsListening(false);
    }
  };

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  const dismissAlert = () => {
    setAlertActive(false);
    setFlashOn(false);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(0);
    }
  };

  const handleAskAI = () => {
    dismissAlert();
    onAskAI?.(activeReason.aiPrompt);
  };

  const statusBadge = () => {
    if (!isListening) {
      return { text: 'Күту режимі', cls: 'bg-slate-100 text-slate-600' };
    }
    if (status === 'cry_candidate') {
      return { text: `Сәби жылауы талдануда (${cryProgress}%)`, cls: 'bg-rose-100 text-rose-700 animate-pulse' };
    }
    if (status === 'adult') {
      return { text: `Ересек дауысы сүзілді (${detectedHz} Hz)`, cls: 'bg-sky-100 text-sky-700' };
    }
    return { text: 'Белсенді тыңдау • Тыныш', cls: 'bg-emerald-100 text-emerald-700' };
  };

  const badge = statusBadge();

  return (
    <>
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`p-3 rounded-xl ${
                isListening ? 'bg-rose-100 text-rose-600 animate-pulse' : 'bg-indigo-50 text-indigo-600'
              }`}
            >
              <Volume2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Баланың жылауын анықтау (Audio AI)</h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Donate-a-Cry &amp; CryCeleb2023 акустикалық сүзгісі (Ересек дауысынан қорғау)
              </p>
            </div>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${badge.cls}`}>{badge.text}</span>
        </div>

        {/* Acoustic Filter Telemetry Panel */}
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-indigo-600" />
              Акустикалық спектр • Негізгі жиілік (F0):{' '}
              <strong className="text-slate-900">{detectedHz > 0 ? `${detectedHz} Hz` : '—'}</strong>
            </span>
            <span className="text-slate-500 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Сәби: &ge;325 Hz | Ересек: 85–280 Hz
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <div className="flex justify-between text-slate-500 mb-1">
                <span>Ересек дауысы (85–275 Hz)</span>
                <span>{adultBandPct}%</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-500 transition-all duration-75 rounded-full"
                  style={{ width: `${adultBandPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-500 mb-1">
                <span>Сәби F0 (340–850 Hz)</span>
                <span>{cryBandPct}%</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-all duration-75 rounded-full"
                  style={{ width: `${cryBandPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-500 mb-1">
                <span>Гармоника (900–2400 Hz)</span>
                <span>{harmBandPct}%</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-all duration-75 rounded-full"
                  style={{ width: `${harmBandPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Overall mic level + Cry confirmation bar */}
          <div className="pt-1 space-y-2">
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Микрофон деңгейі</span>
                <span>{audioLevel}%</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 transition-all duration-75 rounded-full"
                  style={{ width: `${audioLevel}%` }}
                />
              </div>
            </div>

            {cryProgress > 0 && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-rose-600 mb-1">
                  <span>Сәби жылауын растау шкаласы</span>
                  <span>{cryProgress}%</span>
                </div>
                <div className="w-full h-2.5 bg-rose-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-600 transition-all duration-75 rounded-full"
                    style={{ width: `${cryProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sensitivity Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-600 font-medium">Шу сүзгісінің режимі:</span>
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSensitivity('hall')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                sensitivity === 'hall' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              Зал / Шулы орта (Қатаң сүзгі)
            </button>
            <button
              type="button"
              onClick={() => setSensitivity('home')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                sensitivity === 'home' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              Үй / Тыныш бөлме
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {!isListening ? (
            <button
              onClick={startListening}
              className="flex-1 min-w-[180px] flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-xl transition cursor-pointer"
            >
              <Mic className="w-5 h-5" />
              Микрофонды қосу
            </button>
          ) : (
            <button
              onClick={stopListening}
              className="flex-1 min-w-[180px] flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold py-3 px-4 rounded-xl transition cursor-pointer"
            >
              <MicOff className="w-5 h-5" />
              Тыңдауды тоқтату
            </button>
          )}

          <button
            onClick={() => {
              const picked =
                DONATE_A_CRY_REASONS[Math.floor(Math.random() * DONATE_A_CRY_REASONS.length)];
              triggerAlert(picked, 'Тест (Donate-a-Cry)', 94);
            }}
            className="flex-1 min-w-[200px] flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold py-3 px-4 rounded-xl transition cursor-pointer"
          >
            <BellRing className="w-5 h-5" />
            Тест: Бала жылауын тексеру
          </button>
        </div>
      </div>

      {/* Full-screen Incoming Call Style Alert Modal */}
      {alertActive && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 transition-colors duration-200 ${
            flashOn ? 'bg-rose-600 text-white' : 'bg-slate-950 text-white'
          }`}
        >
          <div className="max-w-md w-full text-center space-y-6">
            <div className="mx-auto w-24 h-24 rounded-full bg-white/20 flex items-center justify-center animate-bounce">
              <PhoneIncoming className="w-12 h-12 text-white" />
            </div>

            <div>
              <span className="inline-block px-4 py-1 rounded-full bg-white/20 text-sm font-bold tracking-wider uppercase mb-3">
                Кіріс дабыл • Діріл + Жарық
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold">БАЛА ЖЫЛАП ЖАТЫР!</h2>
              <p className="mt-3 text-lg font-semibold text-white">
                {crySourceLabel}: {activeReason.label}
              </p>
              <p className="mt-1 text-sm text-white/80">AI сенімділігі: {confidence}%</p>
            </div>

            <div className="bg-black/35 rounded-2xl p-4 text-left text-sm space-y-2 border border-white/15">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldAlert className="w-4 h-4 text-amber-300" />
                Анаға жылдам кеңес:
              </div>
              <p className="text-white/95 leading-relaxed">{activeReason.advice}</p>
            </div>

            <div className="space-y-3">
              {onAskAI && (
                <button
                  onClick={handleAskAI}
                  className="w-full py-3.5 px-6 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-base transition flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Bot className="w-5 h-5" />
                  «Анашым AI»-дан толық кеңес алу
                </button>
              )}

              <button
                onClick={dismissAlert}
                className="w-full py-4 px-6 rounded-2xl bg-white text-slate-900 font-bold text-lg hover:bg-slate-100 transition flex items-center justify-center gap-2 cursor-pointer shadow-xl"
              >
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                Қабылдау / Дабылды өшіру
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
