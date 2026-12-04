'use client';

import React, { useState, useRef } from 'react';
import { Lang, t } from '@/lib/i18n';
import { MarketProduct, shrinkImage } from '@/lib/storage';

export const DEFAULT_PRODUCTS: MarketProduct[] = [
  ['Жөргек 3-тік (60 дана)', 'Подгузники размер 3 (60 шт)', 6500, 'kC1'],
  ['Жөргек 4-тік (52 дана)', 'Подгузники размер 4 (52 шт)', 6900, 'kC1'],
  ['Дымқыл майлықтар', 'Влажные салфетки', 1800, 'kC2'],
  ['Балалар шампуні', 'Детский шампунь', 2400, 'kC2'],
  ['Бөтелке 240 мл', 'Бутылочка 240 мл', 3200, 'kC3'],
  ['Балалар пюресі (6 дана)', 'Детское пюре (6 шт)', 3600, 'kC3'],
  ['Жұмсақ ойыншық', 'Мягкая игрушка', 4500, 'kC4'],
  ['Бала киімі (боди)', 'Детское боди', 5200, 'kC5'],
];

function DefaultProductArt({ index }: { index: number }) {
  const configs = [
    { bg: '#E0F2FE', fg: '#0284C7', label: '3', emoji: '🧷' },
    { bg: '#FCE7F3', fg: '#DB2777', label: '4', emoji: '🧷' },
    { bg: '#DCFCE7', fg: '#16A34A', label: '72', emoji: '🧻' },
    { bg: '#FEF3C7', fg: '#D97706', label: '0+', emoji: '🧴' },
    { bg: '#E0E7FF', fg: '#4F46E5', label: '240ml', emoji: '🍼' },
    { bg: '#FFEDD5', fg: '#EA580C', label: '6x', emoji: '🥣' },
    { bg: '#F3E8FF', fg: '#9333EA', label: '0+', emoji: '🧸' },
    { bg: '#FFE4E6', fg: '#E11D48', label: '62cm', emoji: '👶' },
  ];
  const cfg = configs[index % configs.length];
  return (
    <div
      style={{
        width: '100%',
        aspectRatio: '1',
        borderRadius: 16,
        background: `linear-gradient(135deg, ${cfg.bg}, #ffffff)`,
        border: `2px solid ${cfg.bg}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
      }}
    >
      <span style={{ fontSize: 48, lineHeight: 1 }}>{cfg.emoji}</span>
      <span
        style={{
          fontSize: 12,
          fontWeight: 800,
          color: cfg.fg,
          background: '#fff',
          padding: '2px 10px',
          borderRadius: 99,
        }}
      >
        {cfg.label}
      </span>
    </div>
  );
}

interface OrderRecord {
  id: string;
  date: string;
  total: number;
  itemsCount: number;
  address: string;
  cardLast4: string;
}

interface MarketSectionProps {
  lang: Lang;
  customProducts: MarketProduct[];
  setCustomProducts: (p: MarketProduct[]) => void;
  photos: Record<number, string>;
  setPhotos: (p: Record<number, string>) => void;
  cart: Record<number, number>;
  setCart: (c: Record<number, number>) => void;
}

export default function MarketSection({
  lang,
  customProducts,
  setCustomProducts,
  photos,
  setPhotos,
  cart,
  setCart,
}: MarketSectionProps) {
  const [cat, setCat] = useState('all');
  const [search, setSearch] = useState('');
  const [fav, setFav] = useState<Set<number>>(new Set());
  const [orderDone, setOrderDone] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [oname, setOname] = useState('');
  const [ophone, setOphone] = useState('');
  const [oadr, setOadr] = useState('');
  const [cardNum, setCardNum] = useState('');
  const [cardExp, setCardExp] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardErr, setCardErr] = useState('');

  const [sname, setSname] = useState('');
  const [sprice, setSprice] = useState('');
  const [scat, setScat] = useState('kC1');
  const sfileRef = useRef<HTMLInputElement | null>(null);

  const tr = (k: string) => t(k, lang);
  const allProducts = [...DEFAULT_PRODUCTS, ...customProducts];
  const cats = ['all', 'kC1', 'kC2', 'kC3', 'kC4', 'kC5'];
  const nm = (p: MarketProduct) => (lang === 'kk' ? p[0] : p[1]);

  const toggleFav = (i: number) => {
    const next = new Set(fav);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setFav(next);
  };

  const addToCart = (i: number) => {
    setOrderDone(false);
    setCart({ ...cart, [i]: (cart[i] || 0) + 1 });
  };

  const changeQty = (i: number, delta: number) => {
    const next = { ...cart, [i]: (cart[i] || 0) + delta };
    if (next[i] <= 0) delete next[i];
    setCart(next);
  };

  const formatCard = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExp = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const handleOrder = () => {
    setCardErr('');
    if (!oname.trim() || !ophone.trim() || !oadr.trim()) {
      setCardErr(lang === 'kk' ? 'Атыңызды, телефон мен мекенжайды толтырыңыз' : 'Заполните имя, телефон и адрес');
      return;
    }
    const digits = cardNum.replace(/\D/g, '');
    if (digits.length < 16 || cardExp.length < 5 || cardCvv.length < 3) {
      setCardErr(lang === 'kk' ? 'Банк картасының деректерін дұрыс енгізіңіз' : 'Введите корректные данные карты');
      return;
    }
    const itemsCount = Object.values(cart).reduce((a, b) => a + b, 0);
    setOrders((prev) => [
      {
        id: String(Date.now()).slice(-5),
        date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        total: cartTotal,
        itemsCount,
        address: oadr.trim(),
        cardLast4: digits.slice(-4),
      },
      ...prev,
    ]);
    setCart({});
    setCardNum('');
    setCardExp('');
    setCardCvv('');
    setOrderDone(true);
  };

  const handleAddSellerProduct = () => {
    const n = sname.trim();
    const pr = +sprice;
    if (!n || !pr) return;
    const f = sfileRef.current?.files?.[0];
    const finish = (u: string | null) => {
      const nextCustom: MarketProduct[] = [...customProducts, [n, n, pr, scat]];
      setCustomProducts(nextCustom);
      if (u) {
        setPhotos({ ...photos, [DEFAULT_PRODUCTS.length + nextCustom.length - 1]: u });
      }
      setSname('');
      setSprice('');
      if (sfileRef.current) sfileRef.current.value = '';
    };
    if (f) shrinkImage(f, finish);
    else finish(null);
  };

  const cartKeys = Object.keys(cart).map(Number);
  const cartTotal = cartKeys.reduce((acc, i) => acc + (allProducts[i]?.[2] || 0) * cart[i], 0);

  return (
    <>
      <div className="card">
        <div className="row" style={{ marginTop: 0, justifyContent: 'space-between', marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>{tr('mT')}</h2>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'kk' ? 'Тауар іздеу...' : 'Поиск товара...'}
            style={{ maxWidth: 220 }}
          />
        </div>
        <div className="chips">
          {cats.map((k) => (
            <button key={k} className={k === cat ? 'on' : ''} onClick={() => setCat(k)}>
              {k === 'all' ? tr('mAll') : tr(k)}
            </button>
          ))}
        </div>
        <div className="grid">
          {allProducts.map((p, i) => {
            const matchCat = cat === 'all' || p[3] === cat;
            const matchSearch = !search.trim() || nm(p).toLowerCase().includes(search.toLowerCase());
            if (!matchCat || !matchSearch) return null;
            return (
              <div className="card prod" key={i} style={{ margin: 0 }}>
                <button className="fav" onClick={() => toggleFav(i)}>
                  {fav.has(i) ? '♥' : '♡'}
                </button>
                {photos[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photos[i]} alt="" />
                ) : (
                  <DefaultProductArt index={i} />
                )}
                <h3>{nm(p)}</h3>
                <div className="price">{p[2].toLocaleString('ru')} ₸</div>
                <div className="row" style={{ justifyContent: 'center' }}>
                  <button className="btn" onClick={() => addToCart(i)}>
                    {tr('mAddC')}
                  </button>
                  <label className="btn g" style={{ cursor: 'pointer', margin: 0 }}>
                    {tr('mPhoto')}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) shrinkImage(file, (u) => setPhotos({ ...photos, [i]: u }));
                      }}
                    />
                  </label>
                </div>
                {photos[i] && (
                  <button
                    className="btn g"
                    style={{ marginTop: 6 }}
                    onClick={() => {
                      const next = { ...photos };
                      delete next[i];
                      setPhotos(next);
                    }}
                  >
                    {tr('mRm')}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2>{tr('mCart')}</h2>
        {!cartKeys.length ? (
          <div>{orderDone ? tr('mDone') : tr('mEmpty')}</div>
        ) : (
          <>
            {cartKeys.map((i) => (
              <div className="row" key={i} style={{ alignItems: 'center', margin: '4px 0' }}>
                <span style={{ flex: 1 }}>{nm(allProducts[i])}</span>
                <button className="btn g" onClick={() => changeQty(i, -1)}>
                  −
                </button>
                <b>{cart[i]}</b>
                <button className="btn g" onClick={() => changeQty(i, 1)}>
                  +
                </button>
              </div>
            ))}
            <p className="price">
              {tr('mTot')} {cartTotal.toLocaleString('ru')} ₸
            </p>
            <div className="grid">
              <input value={oname} onChange={(e) => setOname(e.target.value)} placeholder={tr('mName')} />
              <input value={ophone} onChange={(e) => setOphone(e.target.value)} placeholder={tr('mPhone')} />
              <input value={oadr} onChange={(e) => setOadr(e.target.value)} placeholder={tr('mAdr')} />
            </div>

            <div style={{ marginTop: 12, padding: 12, borderRadius: 14, background: '#F7FBFF', border: '2px solid var(--line)' }}>
              <label style={{ marginBottom: 6 }}>
                {lang === 'kk' ? 'Банк картасымен төлеу (Visa / Mastercard)' : 'Оплата банковской картой (Visa / Mastercard)'}
              </label>
              <div className="grid">
                <input
                  value={cardNum}
                  onChange={(e) => setCardNum(formatCard(e.target.value))}
                  placeholder="0000 0000 0000 0000"
                  inputMode="numeric"
                  maxLength={19}
                />
                <input
                  value={cardExp}
                  onChange={(e) => setCardExp(formatExp(e.target.value))}
                  placeholder="MM/YY"
                  inputMode="numeric"
                  maxLength={5}
                />
                <input
                  value={cardCvv}
                  onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 3))}
                  placeholder="CVV"
                  type="password"
                  inputMode="numeric"
                  maxLength={3}
                />
              </div>
            </div>

            {cardErr && <div className="amsg" style={{ marginTop: 8 }}>{cardErr}</div>}

            <div className="row">
              <button className="btn" onClick={handleOrder}>
                {tr('mOrd')}
              </button>
              <button className="btn g" onClick={() => setCart({})}>
                {tr('mClr')}
              </button>
            </div>
          </>
        )}

        {orders.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <b>{lang === 'kk' ? 'Менің тапсырыстарым:' : 'Мои заказы:'}</b>
            <ul className="log">
              {orders.map((o) => (
                <li key={o.id}>
                  #{o.id} ({o.date}) — {o.itemsCount} шт · <b>{o.total.toLocaleString('ru')} ₸</b> · •••• {o.cardLast4} ({o.address})
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="card">
        <h2>{tr('mSell')}</h2>
        <div className="grid">
          <input value={sname} onChange={(e) => setSname(e.target.value)} placeholder={tr('mSn')} />
          <input type="number" value={sprice} onChange={(e) => setSprice(e.target.value)} placeholder={tr('mSp')} />
          <select value={scat} onChange={(e) => setScat(e.target.value)}>
            <option value="kC1">{tr('kC1')}</option>
            <option value="kC2">{tr('kC2')}</option>
            <option value="kC3">{tr('kC3')}</option>
            <option value="kC4">{tr('kC4')}</option>
            <option value="kC5">{tr('kC5')}</option>
          </select>
          <input ref={sfileRef} type="file" accept="image/*" />
        </div>
        <div className="row">
          <button className="btn b" onClick={handleAddSellerProduct}>
            {tr('mSadd')}
          </button>
        </div>
      </div>
    </>
  );
}
