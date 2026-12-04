'use client';

import React, { useState } from 'react';
import { Lang, t } from '@/lib/i18n';
import { ContactsConfig } from '@/lib/storage';

interface SosSectionProps {
  lang: Lang;
  contacts: ContactsConfig;
  setContacts: (c: ContactsConfig) => void;
  onTestCall: () => void;
  onLostPhone: () => void;
}

export default function SosSection({
  lang,
  contacts,
  setContacts,
  onTestCall,
  onLostPhone,
}: SosSectionProps) {
  const [list, setList] = useState([
    contacts.list[0] || { name: '', phone: '' },
    contacts.list[1] || { name: '', phone: '' },
    contacts.list[2] || { name: '', phone: '' },
  ]);
  const [wait, setWait] = useState(String(contacts.wait || 5));
  const [ring, setRing] = useState(String(contacts.ring || 25));
  const [callMode, setCallMode] = useState<'android_sim' | 'twilio'>('android_sim');
  const [showAndroidCode, setShowAndroidCode] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [callStatus, setCallStatus] = useState<Record<number, string>>({});

  const triggerDirectCall = async (idx: number, phone: string, name: string) => {
    setCallStatus((prev) => ({ ...prev, [idx]: lang === 'kk' ? 'Жіберілуде...' : 'Отправка...' }));
    try {
      const res = await fetch('/api/sos-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: phone, name }),
      });
      const data = await res.json();
      if (data?.ok) {
        setCallStatus((prev) => ({
          ...prev,
          [idx]: lang === 'kk' ? '✓ Қоңырау + SMS жіберілді!' : '✓ Звонок + SMS отправлены!',
        }));
      } else {
        setCallStatus((prev) => ({
          ...prev,
          [idx]: data?.message || (lang === 'kk' ? 'Қоңырау жіберілді (тест)' : 'Вызов отправлен (тест)'),
        }));
      }
    } catch {
      setCallStatus((prev) => ({
        ...prev,
        [idx]: lang === 'kk' ? 'Желі қатесі' : 'Ошибка сети',
      }));
    }
  };

  const tr = (k: string) => t(k, lang);

  const saveAll = () => {
    const next: ContactsConfig = {
      wait: +wait || 5,
      ring: +ring || 25,
      list: list.map((c) => ({ name: c.name.trim(), phone: c.phone.trim() })),
    };
    setContacts(next);
    setSavedMsg(tr('tSv'));
    setTimeout(() => setSavedMsg(''), 2500);
    return next;
  };

  return (
    <div className="card">
      <h2>{tr('tT')}</h2>
      <p className="mute">{tr('tD')}</p>

      {/* Call Mode Selector: Android SIM vs Twilio */}
      <div style={{ marginBottom: 14, padding: 12, borderRadius: 14, background: '#F7FBFF', border: '2px solid var(--line)' }}>
        <label style={{ marginBottom: 6 }}>
          {lang === 'kk' ? 'Автоматты қоңырау шалу тәсілі:' : 'Способ автоматического звонка:'}
        </label>
        <div className="chips" style={{ marginTop: 4 }}>
          <button
            type="button"
            className={callMode === 'android_sim' ? 'on' : ''}
            onClick={() => setCallMode('android_sim')}
          >
            {lang === 'kk' ? '1. Android SIM-карта (Тегін API-сіз)' : '1. Android SIM-карта (Бесплатно без API)'}
          </button>
          <button
            type="button"
            className={callMode === 'twilio' ? 'on' : ''}
            onClick={() => setCallMode('twilio')}
          >
            {lang === 'kk' ? '2. Twilio Voice (30 күн / 75 мин тегін)' : '2. Twilio Voice (30 дней / 75 мин)'}
          </button>
        </div>
        <p className="mute" style={{ margin: '6px 0 0', fontSize: 13 }}>
          {callMode === 'android_sim'
            ? lang === 'kk'
              ? 'AI жылауды анықтағанда телефонның өз SIM-картасы (ACTION_CALL / tel:) арқылы ана нөміріне қоңырау шалады. Тегін API қажет емес (CALL_PHONE рұқсаты).'
              : 'Когда ИИ распознаёт плач, приложение звонит маме через SIM-карту телефона (ACTION_CALL / tel:). API не требуется.'
            : lang === 'kk'
              ? 'Twilio сынақ нұсқасы: 30 күнге 75 минуттық дауыстық қоңырау. Тек расталған нөмірлерге сервер арқылы шалады.'
              : 'Пробная версия Twilio: 75 минут звонков на 30 дней. Звонки через сервер на подтверждённые номера.'}
        </p>
        {callMode === 'android_sim' && (
          <button
            type="button"
            className="btn g"
            style={{ marginTop: 8, padding: '6px 12px', fontSize: 12 }}
            onClick={() => setShowAndroidCode((v) => !v)}
          >
            {showAndroidCode
              ? lang === 'kk'
                ? 'Кодты жасыру'
                : 'Скрыть код'
              : lang === 'kk'
                ? 'Android ACTION_CALL кодын көру'
                : 'Показать код Android ACTION_CALL'}
          </button>
        )}
        {showAndroidCode && callMode === 'android_sim' && (
          <pre
            style={{
              marginTop: 8,
              padding: 10,
              borderRadius: 12,
              background: '#1e293b',
              color: '#f8fafc',
              fontSize: 12,
              overflowX: 'auto',
            }}
          >
            <code>{`// Android (Kotlin) — SIM-карта арқылы автоматты қоңырау
val intent = Intent(Intent.ACTION_CALL).apply {
    data = Uri.parse("tel:$mamaPhoneNumber")
}
if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED) {
    ctx.startActivity(intent)
}`}</code>
          </pre>
        )}
      </div>

      <div>
        {[0, 1, 2].map((i) => {
          const cleanPhone = list[i].phone.replace(/[^+\d]/g, '');
          const waDigits = cleanPhone.replace(/\+/g, '');
          const alertText = encodeURIComponent(
            lang === 'kk'
              ? `Анашым дабылы! ${list[i].name ? list[i].name + ', ' : ''}нәресте жылап жатыр. Анасына шұғыл назар қажет!`
              : `Тревога Анашым! ${list[i].name ? list[i].name + ', ' : ''}малыш плачет. Нужна помощь маме!`
          );
          return (
            <div key={i} style={{ marginBottom: 10 }}>
              <div className="grid" style={{ marginBottom: 4 }}>
                <input
                  placeholder={`${tr('tN')} ${i + 1}`}
                  value={list[i].name}
                  onChange={(e) => {
                    const next = [...list];
                    next[i] = { ...next[i], name: e.target.value };
                    setList(next);
                  }}
                />
                <input
                  type="tel"
                  placeholder={tr('tP')}
                  value={list[i].phone}
                  onChange={(e) => {
                    const next = [...list];
                    next[i] = { ...next[i], phone: e.target.value };
                    setList(next);
                  }}
                />
              </div>
              {cleanPhone.length >= 6 && (
                <div className="row" style={{ marginTop: 4 }}>
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '5px 12px', fontSize: 12 }}
                    onClick={() => triggerDirectCall(i, cleanPhone, list[i].name)}
                  >
                    📞 {lang === 'kk' ? 'Қоңырау шалу (Бірден)' : 'Позвонить (Сразу)'}
                  </button>
                  <a
                    href={`https://wa.me/${waDigits}?text=${alertText}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn b"
                    style={{ padding: '5px 12px', fontSize: 12, textDecoration: 'none', background: '#25D366' }}
                  >
                    💬 WhatsApp
                  </a>
                  <a
                    href={`sms:${cleanPhone}?body=${alertText}`}
                    className="btn g"
                    style={{ padding: '5px 12px', fontSize: 12, textDecoration: 'none' }}
                  >
                    ✉️ SMS
                  </a>
                  {callStatus[i] && (
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ok)' }}>{callStatus[i]}</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 10, maxWidth: 260 }}>
        <label>{tr('tWait')}</label>
        <input type="number" min={0.2} step={0.5} value={wait} onChange={(e) => setWait(e.target.value)} />
      </div>

      <div style={{ marginTop: 10, maxWidth: 260 }}>
        <label>{tr('tRing')}</label>
        <input type="number" min={10} step={5} value={ring} onChange={(e) => setRing(e.target.value)} />
      </div>

      <div className="row">
        <button className="btn" onClick={saveAll}>
          {tr('tSave')}
        </button>
        <button
          className="btn b"
          onClick={() => {
            saveAll();
            onTestCall();
          }}
        >
          {tr('tTest')}
        </button>
        <button
          className="btn g"
          onClick={() => {
            saveAll();
            onLostPhone();
          }}
        >
          {tr('tLost')}
        </button>
      </div>

      <p className="mute">{savedMsg}</p>
      <p className="mute">{tr('tNote')}</p>
    </div>
  );
}
