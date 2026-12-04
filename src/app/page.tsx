'use client';

import React, { useState } from 'react';
import { Baby, Activity, Clock, ShieldCheck, Layers } from 'lucide-react';
import CryDetector from '@/components/CryDetector';
import AnashymChatbot, { ExternalChatPrompt } from '@/components/AnashymChatbot';
import SmartCitySOS from '@/components/SmartCitySOS';

interface CryLog {
  id: number;
  time: string;
  reason: string;
  confidence: number;
}

const DAILY_STATS = [
  { label: '08:00', count: 1 },
  { label: '10:00', count: 2 },
  { label: '12:00', count: 1 },
  { label: '14:00', count: 3 },
  { label: '16:00', count: 1 },
];

export default function Home() {
  const [logs, setLogs] = useState<CryLog[]>([
    { id: 1, time: '14:20', reason: 'Қарны ашты (Hungry — hu)', confidence: 92 },
    { id: 2, time: '11:05', reason: 'Ұйқысы келді (Tired — ti)', confidence: 88 },
  ]);
  const [externalPrompt, setExternalPrompt] = useState<ExternalChatPrompt | null>(null);

  const handleCryDetected = (reason: string, confidence: number) => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('kk-KZ', { hour: '2-digit', minute: '2-digit' });
    setLogs((prev) => [{ id: Date.now(), time: timeStr, reason, confidence }, ...prev]);
  };

  const handleAskAI = (promptText: string) => {
    setExternalPrompt({ id: Date.now(), text: promptText });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-rose-500 flex items-center justify-center text-white shadow-sm">
              <Baby className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Анашым AI</h1>
              <p className="text-xs text-slate-500">Ақылды қаланың цифрлық сервистері • INNOFEST 2026</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
              <ShieldCheck className="w-3.5 h-3.5" />
              Есту қабілеті нашар аналарға арналған
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Cry Detector, SOS, Stats */}
        <div className="lg:col-span-7 space-y-6">
          <CryDetector onCryDetected={handleCryDetected} onAskAI={handleAskAI} />
          <SmartCitySOS />

          {/* Mother's Dashboard / Cry History & Mini Chart */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Activity className="w-5 h-5 text-indigo-600" />
                <h2 className="text-lg font-bold text-slate-900">Ананың жеке кабинеті (Жылау статистикасы)</h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">Бүгін: {logs.length} оқиға</span>
            </div>

            {/* Hourly Frequency Chart */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
              <p className="text-xs font-semibold text-slate-500 mb-3">Күндізгі жылау жиілігі (сағат бойынша)</p>
              <div className="flex items-end justify-between gap-2 h-20">
                {DAILY_STATS.map((item) => (
                  <div key={item.label} className="flex-1 flex flex-col items-center gap-1.5">
                    <div className="w-full bg-indigo-100 rounded-t-md flex items-end justify-center h-14 overflow-hidden">
                      <div
                        className="w-full bg-indigo-600 rounded-t-md transition-all"
                        style={{ height: `${Math.min(100, item.count * 32)}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                      {log.time}
                    </span>
                    <span className="text-slate-700 font-medium truncate">{log.reason}</span>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md shrink-0">
                    {log.confidence}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* INNOFEST Architecture Attribution Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 text-xs text-slate-600 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Layers className="w-4 h-4 text-indigo-600" />
              Жүйе архитектурасы (INNOFEST 2026 талаптарына сай)
            </div>
            <p>
              <strong>Дайын ЖИ және датасеттер:</strong> Donate-a-Cry Corpus / CryCeleb2023 жіктеу стандарттары,
              Groq LLM (openai/gpt-oss-120b).
            </p>
            <p>
              <strong>Команда жасаған бөлік:</strong> Ересек дауысынан қорғайтын нақты уақыттағы акустикалық F0 +
              гармоника сүзгісі, «Кіріс қоңырау» стиліндегі жарқыл+діріл дабылы, Smart City SOS геолокация модулі және
              есту қабілеті нашар аналарға бейімделген қазақша UX.
            </p>
          </div>
        </div>

        {/* Right Column: AI Chatbot */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <AnashymChatbot externalPrompt={externalPrompt} />
          </div>
        </div>
      </main>
    </div>
  );
}
