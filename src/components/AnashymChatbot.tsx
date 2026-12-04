'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Bot, User, Sparkles, RotateCcw } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

export interface ExternalChatPrompt {
  id: number;
  text: string;
}

interface AnashymChatbotProps {
  externalPrompt?: ExternalChatPrompt | null;
}

const INITIAL_MESSAGE: Message = {
  role: 'assistant',
  text: 'Сәлеметсіз бе! Мен **«Анашым» AI көмекшісімін**.\n\nБала күтімі, дыбыс тану дабылдары, Ақылды қала (SOS) қызметтері немесе кез келген басқа сұрағыңыз бойынша көмектесуге дайынмын!',
};

const QUICK_PROMPTS = [
  'Балам неге жылап жатыр?',
  'Іші кеуіп кеткен сияқты (колик)',
  'Қызуы көтерілсе не істеймін?',
  'Сурдоаудармашы қалай шақырамын?',
];

function renderInlineParts(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="px-1.5 py-0.5 rounded bg-black/10 font-mono text-xs">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function renderFormattedText(text: string) {
  const segments = text.split(/(```[\s\S]*?```)/g);
  return segments.map((segment, segIdx) => {
    if (segment.startsWith('```') && segment.endsWith('```')) {
      const codeContent = segment.replace(/^```[a-zA-Z0-9_-]*\n?/, '').replace(/```$/, '').trim();
      return (
        <pre
          key={segIdx}
          className="my-2 p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto"
        >
          <code>{codeContent}</code>
        </pre>
      );
    }

    const lines = segment.split('\n');
    return (
      <React.Fragment key={segIdx}>
        {lines.map((rawLine, lineIdx) => {
          const line = rawLine.trimEnd();
          if (line === '---') {
            return <hr key={lineIdx} className="my-2 border-slate-300/60" />;
          }
          if (line.startsWith('### ') || line.startsWith('## ')) {
            const heading = line.replace(/^#{2,3}\s+/, '');
            return (
              <div key={lineIdx} className="font-bold mt-2 mb-0.5">
                {renderInlineParts(heading)}
              </div>
            );
          }
          return (
            <React.Fragment key={lineIdx}>
              {renderInlineParts(line)}
              {lineIdx < lines.length - 1 && <br />}
            </React.Fragment>
          );
        })}
      </React.Fragment>
    );
  });
}

export default function AnashymChatbot({ externalPrompt }: AnashymChatbotProps) {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<string>('Онлайн • AI');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const messagesRef = useRef<Message[]>([INITIAL_MESSAGE]);
  const lastExternalIdRef = useRef<number | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = useCallback(async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    const historyPayload = messagesRef.current.slice(-10).map((m) => ({
      role: m.role,
      content: m.text,
    }));

    setMessages((prev) => [...prev, { role: 'user', text: query }]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query, history: historyPayload }),
      });
      const data = await res.json();

      if (data.source === 'groq') {
        setAiStatus('Groq AI • Қосулы');
      } else if (data.source === 'gemini') {
        setAiStatus('Gemini AI • Қосулы');
      } else if (data.source === 'openai') {
        setAiStatus('OpenAI • Қосулы');
      } else if (data.source) {
        setAiStatus('Резервтік режим');
      }

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.reply || 'Жауап алу кезінде қате кетті.' },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Желіге қосылу мүмкін болмады. Қайталап көріңіз.' },
      ]);
    } finally {
      setLoading(false);
    }
  }, [input, loading]);

  useEffect(() => {
    if (externalPrompt && externalPrompt.id !== lastExternalIdRef.current) {
      lastExternalIdRef.current = externalPrompt.id;
      sendMessage(externalPrompt.text);
    }
  }, [externalPrompt, sendMessage]);

  const resetChat = () => {
    if (loading) return;
    setMessages([INITIAL_MESSAGE]);
    setAiStatus('Онлайн • AI');
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[560px] overflow-hidden">
      <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-indigo-600 to-violet-600 text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/20 rounded-xl">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-base flex items-center gap-1.5">
              «Анашым» AI Көмекші
              <Sparkles className="w-4 h-4 text-amber-300" />
            </h2>
            <p className="text-xs text-indigo-100">Педиатр-кеңесші &amp; Әмбебап AI • 24/7</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs bg-emerald-400/20 text-emerald-100 px-2.5 py-1 rounded-full font-medium border border-emerald-300/30">
            {aiStatus}
          </span>
          <button
            type="button"
            onClick={resetChat}
            title="Чатты тазалау"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex gap-2 overflow-x-auto">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => sendMessage(q)}
            disabled={loading}
            className="shrink-0 text-xs bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 px-3 py-1.5 rounded-full font-medium transition cursor-pointer disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {m.role === 'assistant' && (
              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
            )}
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-br-none'
                  : 'bg-slate-100 text-slate-800 rounded-bl-none'
              }`}
            >
              {renderFormattedText(m.text)}
            </div>
            {m.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex gap-3 items-center text-slate-400 text-sm">
            <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center">
              <Bot className="w-4 h-4 animate-pulse" />
            </div>
            <span>Жауап дайындалуда...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-3 border-t border-slate-100 bg-white flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Кез келген сұрағыңызды жазыңыз..."
          className="flex-1 bg-slate-100 text-slate-900 placeholder-slate-400 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white p-2.5 rounded-xl transition cursor-pointer"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
