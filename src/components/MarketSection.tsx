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
  const [fav, setFav] = useState<Set<number>>(new Set());
  const [orderDone, setOrderDone] = useState(false);
  const [oname, setOname] = useState('');
  const [ophone, setOphone] = useState('');
  const [oadr, setOadr] = useState('');
  const [sname, setSname] = useState('');
  const [sprice, setSprice] = useState('');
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

  const handleOrder = () => {
    if (!oname.trim() || !ophone.trim()) return;
    setCart({});
    setOrderDone(true);
  };

  const handleAddSellerProduct = () => {
    const n = sname.trim();
    const pr = +sprice;
    if (!n || !pr) return;
    const f = sfileRef.current?.files?.[0];
    const finish = (u: string | null) => {
      const nextCustom: MarketProduct[] = [...customProducts, [n, n, pr, 'kC1']];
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
        <h2>{tr('mT')}</h2>
        <div className="chips">
          {cats.map((k) => (
            <button key={k} className={k === cat ? 'on' : ''} onClick={() => setCat(k)}>
              {k === 'all' ? tr('mAll') : tr(k)}
            </button>
          ))}
        </div>
        <div className="grid">
          {allProducts.map((p, i) =>
            cat === 'all' || p[3] === cat ? (
              <div className="card prod" key={i} style={{ margin: 0 }}>
                <button className="fav" onClick={() => toggleFav(i)}>
                  {fav.has(i) ? '♥' : '♡'}
                </button>
                {photos[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photos[i]} alt="" />
                ) : (
                  <div className="ph">{tr('mNoPh')}</div>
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
            ) : null
          )}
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
      </div>

      <div className="card">
        <h2>{tr('mSell')}</h2>
        <div className="grid">
          <input value={sname} onChange={(e) => setSname(e.target.value)} placeholder={tr('mSn')} />
          <input type="number" value={sprice} onChange={(e) => setSprice(e.target.value)} placeholder={tr('mSp')} />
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
