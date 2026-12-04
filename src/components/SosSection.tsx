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
  const [savedMsg, setSavedMsg] = useState('');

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

      <div>
        {[0, 1, 2].map((i) => (
          <div className="grid" key={i} style={{ marginBottom: 8 }}>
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
        ))}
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
