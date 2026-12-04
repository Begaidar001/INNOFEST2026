'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Lang, t } from '@/lib/i18n';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface ExternalChatPrompt {
  id: number;
  text: string;
}

interface AnashymChatSectionProps {
  lang: Lang;
  babyMonths: number;
  criesToday: number;
  diaperStatus: string;
  externalPrompt?: ExternalChatPrompt | null;
}

function renderInline(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} style={{ background: 'rgba(0,0,0,0.08)', padding: '1px 5px', borderRadius: 6, fontSize: 13 }}>
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function renderFormatted(text: string) {
  const segments = text.split(/(```[\s\S]*?```)/g);
  return segments.map((seg, idx) => {
    if (seg.startsWith('```') && seg.endsWith('```')) {
      const code = seg.replace(/^```[a-zA-Z0-9_-]*\n?/, '').replace(/```$/, '').trim();
      return (
        <pre
          key={idx}
          style={{
            margin: '8px 0',
            padding: '10px 12px',
            borderRadius: 12,
            background: '#1e293b',
            color: '#f8fafc',
            overflowX: 'auto',
            fontSize: 12,
          }}
        >
          <code>{code}</code>
        </pre>
      );
    }
    const lines = seg.split('\n');
    return (
      <React.Fragment key={idx}>
        {lines.map((rawLine, li) => {
          const line = rawLine.trimEnd();
          if (line.startsWith('### ') || line.startsWith('## ')) {
            return (
              <div key={li} style={{ fontWeight: 800, marginTop: 6 }}>
                {renderInline(line.replace(/^#{2,3}\s+/, ''))}
              </div>
            );
          }
          return (
            <React.Fragment key={li}>
              {renderInline(line)}
              {li < lines.length - 1 && <br />}
            </React.Fragment>
          );
        })}
      </React.Fragment>
    );
  });
}

export default function AnashymChatSection({
  lang,
  babyMonths,
  criesToday,
  diaperStatus,
  externalPrompt,
}: AnashymChatSectionProps) {
  const tr = (k: string) => t(k, lang);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { role: 'assistant', text: t('bHi', lang) },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [aiStatus, setAiStatus] = useState('AI • Онлайн');

  const chatBoxRef = useRef<HTMLDivElement | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  const lastExtIdRef = useRef<number | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [messages, busy]);

  const ask = useCallback(
    async (textOverride?: string) => {
      const q = (textOverride ?? input).trim();
      if (!q || busy) return;

      const historyPayload = messagesRef.current.slice(-10).map((m) => ({
        role: m.role,
        content: m.text,
      }));

      setMessages((prev) => [...prev, { role: 'user', text: q }]);
      if (!textOverride) setInput('');
      setBusy(true);

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: q,
            history: historyPayload,
            context: {
              babyMonths,
              criesToday,
              diaperStatus,
            },
          }),
        });
        const data = await res.json();
        if (data.source === 'groq') setAiStatus('Groq AI • Қосулы');
        else if (data.source === 'gemini') setAiStatus('Gemini AI • Қосулы');
        else if (data.source === 'openai') setAiStatus('OpenAI • Қосулы');

        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: data.reply || 'Жауап алу мүмкін болмады.' },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text:
              lang === 'kk'
                ? 'Желіге қосылу кезінде қате кетті. Қайталап көріңіз.'
                : 'Ошибка сети. Попробуйте ещё раз.',
          },
        ]);
      } finally {
        setBusy(false);
      }
    },
    [input, busy, babyMonths, criesToday, diaperStatus, lang]
  );

  useEffect(() => {
    if (externalPrompt && externalPrompt.id !== lastExtIdRef.current) {
      lastExtIdRef.current = externalPrompt.id;
      ask(externalPrompt.text);
    }
  }, [externalPrompt, ask]);

  const quickChips =
    lang === 'kk'
      ? ['Балам неге жылап жатыр?', 'Іші кеуіп кеткен сияқты', 'Жөргекті қашан ауыстырамын?']
      : ['Почему малыш плачет?', 'Болит животик (колики)', 'Когда менять подгузник?'];

  return (
    <div className="card">
      <div className="row" style={{ marginTop: 0, justifyContent: 'space-between', marginBottom: 8 }}>
        <h2 style={{ margin: 0 }}>{tr('bT')}</h2>
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            padding: '4px 10px',
            borderRadius: 99,
            background: 'var(--blue2)',
            color: 'var(--ink)',
          }}
        >
          {aiStatus}
        </span>
      </div>

      <div className="chips">
        {quickChips.map((chip) => (
          <button key={chip} onClick={() => ask(chip)} disabled={busy}>
            {chip}
          </button>
        ))}
      </div>

      <div className="chat" ref={chatBoxRef}>
        {messages.map((m, idx) => (
          <div key={idx} className={`m ${m.role === 'user' ? 'me' : 'bot'}`}>
            {renderFormatted(m.text)}
          </div>
        ))}
        {busy && <div className="m bot">{tr('bThink')}</div>}
      </div>

      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && ask()}
          placeholder={tr('bPh')}
        />
        <button className="btn" onClick={() => ask()} disabled={busy || !input.trim()}>
          {tr('bSend')}
        </button>
      </div>
    </div>
  );
}
