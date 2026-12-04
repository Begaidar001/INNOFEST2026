'use client';

import React, { useState } from 'react';
import { Siren, MapPin, CheckCircle2, Building2, HeartHandshake } from 'lucide-react';

export default function SmartCitySOS() {
  const [sosSent, setSosSent] = useState(false);
  const [locationText, setLocationText] = useState<string>('Астана қ., Тәуелсіздік даңғ., 14 (Демо геопозиция)');
  const [sending, setSending] = useState(false);

  const handleSOS = () => {
    setSending(true);
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocationText(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)} (GPS)`);
          setSending(false);
          setSosSent(true);
        },
        () => {
          setSending(false);
          setSosSent(true);
        },
        { timeout: 3000 }
      );
    } else {
      setSending(false);
      setSosSent(true);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-red-50 text-red-600">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Ақылды қала (Smart City SOS)</h2>
            <p className="text-sm text-slate-500">Сөйлеусіз/естусіз жедел жәрдем шақыру</p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
          103 • Диспетчер
        </span>
      </div>

      {!sosSent ? (
        <button
          onClick={handleSOS}
          disabled={sending}
          className="w-full py-4 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-base flex items-center justify-center gap-2.5 shadow-md shadow-red-600/20 transition cursor-pointer"
        >
          <Siren className="w-6 h-6 animate-pulse" />
          {sending ? 'Геолокация анықталуда...' : 'SOS — Дәрігер / Жедел жәрдем шақыру'}
        </button>
      ) : (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
          <div className="flex items-center gap-2 text-emerald-800 font-bold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Дабыл қалалық диспетчерлік орталыққа жіберілді!
          </div>
          <p className="text-sm text-emerald-700">
            <strong>Хабарлама:</strong> «Есту қабілеті нашар ана, үйде нәресте бар. Шұғыл көмек қажет.»
          </p>
          <p className="text-xs text-emerald-700 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" />
            Мекенжай: {locationText}
          </p>
          <button
            onClick={() => setSosSent(false)}
            className="mt-2 text-xs font-semibold text-emerald-800 underline cursor-pointer"
          >
            Қалпына келтіру
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm">
          <div className="font-semibold text-slate-800 flex items-center gap-1.5">
            <HeartHandshake className="w-4 h-4 text-indigo-600" />
            Патронаждық мейірбике
          </div>
          <p className="text-xs text-slate-500 mt-1">№4 Қалалық емхана • Сурдоаудармашы қолдауы бар</p>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm">
          <div className="font-semibold text-slate-800 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-rose-600" />
            Жақын педиатрия бөлімі
          </div>
          <p className="text-xs text-slate-500 mt-1">1.2 км • Кезекші дәрігер 24/7</p>
        </div>
      </div>
    </div>
  );
}
