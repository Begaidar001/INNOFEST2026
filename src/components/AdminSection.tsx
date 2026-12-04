'use client';

import React from 'react';
import { Lang } from '@/lib/i18n';
import { G, UserAccount, lsGet } from '@/lib/storage';

interface AdminSectionProps {
  lang: Lang;
  currentUser: UserAccount;
}

export default function AdminSection({ lang, currentUser }: AdminSectionProps) {
  const users = G.get<UserAccount[]>('an_users', []);
  const isAdmin = currentUser.role === 'admin' || currentUser.email === 'admin@anashym.kz';

  const totalCriesAll = users.reduce((acc, u) => {
    const c = lsGet<number[]>(u.id, 'an_cry', []);
    return acc + c.length;
  }, 0);

  return (
    <div className="card">
      <div className="row" style={{ marginTop: 0, justifyContent: 'space-between', marginBottom: 10 }}>
        <h2 style={{ margin: 0 }}>{lang === 'kk' ? 'Админ-панель (Жүйе басқару)' : 'Админ-панель (Управление)'}</h2>
        <span
          style={{
            fontSize: 12,
            fontWeight: 800,
            padding: '4px 10px',
            borderRadius: 99,
            background: isAdmin ? 'var(--pink)' : 'var(--blue2)',
            color: isAdmin ? '#fff' : 'var(--ink)',
          }}
        >
          {isAdmin ? 'ADMIN' : 'USER'}
        </span>
      </div>

      <div className="grid" style={{ marginBottom: 14 }}>
        <div className="stat">
          <span>{users.length}</span>
          <small>{lang === 'kk' ? 'Тіркелген қолданушы' : 'Пользователей'}</small>
        </div>
        <div className="stat">
          <span>{totalCriesAll}</span>
          <small>{lang === 'kk' ? 'Жалпы дабыл саны' : 'Всего сигналов плача'}</small>
        </div>
        <div className="stat">
          <span>Groq AI</span>
          <small>{lang === 'kk' ? 'ЖИ мәртебесі: Белсенді' : 'Статус ИИ: Активен'}</small>
        </div>
      </div>

      <h3 style={{ margin: '10px 0 6px' }}>
        {lang === 'kk' ? 'Қолданушылар тізімі:' : 'Список пользователей:'}
      </h3>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--line)' }}>
              <th style={{ padding: '8px 6px' }}>{lang === 'kk' ? 'Аты' : 'Имя'}</th>
              <th style={{ padding: '8px 6px' }}>Email</th>
              <th style={{ padding: '8px 6px' }}>{lang === 'kk' ? 'Рөлі' : 'Роль'}</th>
              <th style={{ padding: '8px 6px' }}>{lang === 'kk' ? 'Дабылдар' : 'Сигналы'}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const criesCount = lsGet<number[]>(u.id, 'an_cry', []).length;
              return (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--line)' }}>
                  <td style={{ padding: '8px 6px', fontWeight: 700 }}>{u.name}</td>
                  <td style={{ padding: '8px 6px' }}>{u.email}</td>
                  <td style={{ padding: '8px 6px' }}>
                    {u.role === 'admin' || u.email === 'admin@anashym.kz' ? 'Admin' : 'Ана / Мама'}
                  </td>
                  <td style={{ padding: '8px 6px' }}>{criesCount}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
