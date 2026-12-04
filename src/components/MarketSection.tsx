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
  ['Бала киімі (кеудеше)', 'Детская одежда (комбинезон)', 5200, 'kC5'],
];

interface CityInfo {
  name: string;
  slug2gis: string;
  lat: number;
  lon: number;
  streets: [string, string, string];
}

const KZ_CITIES: CityInfo[] = [
  { name: 'Қызылорда', slug2gis: 'kyzylorda', lat: 44.8488, lon: 65.4823, streets: ['Желтоқсан көш., 18', 'Байтұрсынов көш., 45', 'Қорқыт ата көш., 12'] },
  { name: 'Астана', slug2gis: 'astana', lat: 51.1694, lon: 71.4491, streets: ['Тәуелсіздік даңғ., 14', 'Қабанбай батыр, 28', 'Достық көш., 5'] },
  { name: 'Алматы', slug2gis: 'almaty', lat: 43.2389, lon: 76.8897, streets: ['Абай даңғ., 52', 'Төле би көш., 101', 'Достық даңғ., 34'] },
  { name: 'Шымкент', slug2gis: 'shymkent', lat: 42.3417, lon: 69.5901, streets: ['Тәуке хан даңғ., 22', 'Бәйдібек би, 44', 'Республика даңғ., 15'] },
  { name: 'Түркістан', slug2gis: 'turkestan', lat: 43.2973, lon: 68.2518, streets: ['Тәуке хан даңғ., 90', 'Б. Саттарханов, 18', 'Жібек жолы, 7'] },
  { name: 'Ақтөбе', slug2gis: 'aktobe', lat: 50.2839, lon: 57.167, streets: ['Әбілқайыр хан, 46', 'Бейбітшілік даңғ., 19', 'Сәңкібай батыр, 10'] },
  { name: 'Қарағанды', slug2gis: 'karaganda', lat: 49.8047, lon: 73.1094, streets: ['Бұқар жырау, 55', 'Нұрсұлтан Назарбаев, 16', 'Гоголь көш., 31'] },
  { name: 'Тараз', slug2gis: 'taraz', lat: 42.9, lon: 71.3667, streets: ['Төле би даңғ., 38', 'Абай даңғ., 112', 'Сүлейменов көш., 9'] },
  { name: 'Атырау', slug2gis: 'atyrau', lat: 47.0945, lon: 51.9238, streets: ['Сәтпаев даңғ., 19', 'Азаттық даңғ., 41', 'Махамбет көш., 118'] },
  { name: 'Ақтау', slug2gis: 'aktau', lat: 43.6532, lon: 51.1975, streets: ['14-ші шағын аудан, 24', '11-ші шағын аудан, 8', '5-ші шағын аудан, 19'] },
  { name: 'Павлодар', slug2gis: 'pavlodar', lat: 52.2873, lon: 76.9674, streets: ['Сәтпаев көш., 65', 'Назарбаев даңғ., 40', 'Ломов көш., 152'] },
  { name: 'Өскемен', slug2gis: 'ust-kamenogorsk', lat: 49.9483, lon: 82.6285, streets: ['Қазақстан көш., 62', 'Нұрсұлтан Назарбаев, 28', 'Шәкәрім даңғ., 14'] },
  { name: 'Семей', slug2gis: 'semey', lat: 50.4111, lon: 80.2275, streets: ['Шәкәрім даңғ., 40', 'Абай көш., 92', 'Мәңгілік Ел, 21'] },
  { name: 'Қостанай', slug2gis: 'kostanay', lat: 53.2198, lon: 63.6354, streets: ['Аль-Фараби даңғ., 67', 'Тәуелсіздік көш., 85', 'Абай даңғ., 115'] },
  { name: 'Орал', slug2gis: 'uralsk', lat: 51.2333, lon: 51.3667, streets: ['Нұрсұлтан Назарбаев, 184', 'Достық даңғ., 202', 'Әбілқайыр хан, 151'] },
  { name: 'Көкшетау', slug2gis: 'kokshetau', lat: 53.2833, lon: 69.3833, streets: ['Абай көш., 88', 'Әуезов көш., 142', 'Назарбаев даңғ., 35'] },
  { name: 'Петропавл', slug2gis: 'petropavlovsk', lat: 54.8667, lon: 69.15, streets: ['Қазақстан Конституциясы, 23', 'Жұмабаев көш., 104', 'Интернационал көш., 55'] },
  { name: 'Талдықорған', slug2gis: 'taldykorgan', lat: 45.0156, lon: 78.3739, streets: ['Тәуелсіздік көш., 67', 'Қабанбай батыр, 84', 'Абылай хан, 130'] },
  { name: 'Жезқазған', slug2gis: 'zhezkazgan', lat: 47.7833, lon: 67.7667, streets: ['Бейбітшілік даңғ., 16', 'Алаша хан даңғ., 24', 'Сәтпаев көш., 11'] },
  { name: 'Қонаев', slug2gis: 'konaev', lat: 43.8668, lon: 77.0529, streets: ['Қонаев көш., 12', 'Сейфуллин көш., 25', '1-ші шағын аудан, 8'] },
  { name: 'Аудан / Ауыл / Село', slug2gis: 'kyzylorda', lat: 44.85, lon: 65.5, streets: ['Орталық көше, 10', 'Бейбітшілік көш., 4', 'Абай көш., 19'] },
];

interface NearbyStore {
  id: string;
  name: string;
  address: string;
  dist: string;
  hours: string;
  rating: string;
}

function getStoresForCity(cityName: string): NearbyStore[] {
  const info = KZ_CITIES.find((c) => c.name === cityName) || KZ_CITIES[0];
  return [
    {
      id: 'st1',
      name: 'Ана мен Бала Маркет (24/7)',
      address: `${info.name}, ${info.streets[0]}`,
      dist: '0.4 км',
      hours: '24/7',
      rating: '4.9 ★',
    },
    {
      id: 'st2',
      name: 'BabyCare & Аптека',
      address: `${info.name}, ${info.streets[1]}`,
      dist: '1.1 км',
      hours: '09:00–23:00',
      rating: '4.8 ★',
    },
    {
      id: 'st3',
      name: 'Сәби Әлемі (Ана тауарлары)',
      address: `${info.name}, ${info.streets[2]}`,
      dist: '1.8 км',
      hours: '10:00–22:00',
      rating: '4.7 ★',
    },
  ];
}

function findNearestKzCity(lat: number, lon: number): CityInfo {
  let best = KZ_CITIES[0];
  let bestDist = Infinity;
  for (const c of KZ_CITIES) {
    if (c.name === 'Аудан / Ауыл / Село') continue;
    const d = Math.hypot(c.lat - lat, c.lon - lon);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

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
  city: string;
  storeName: string;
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

  // Geolocation & 2GIS nearby stores (defaults to Қызылорда or auto-detected GPS city)
  const [city, setCity] = useState('Қызылорда');
  const [districtVillage, setDistrictVillage] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [geoLabel, setGeoLabel] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('st1');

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

  const currentCityInfo = KZ_CITIES.find((c) => c.name === city) || KZ_CITIES[0];
  const stores = getStoresForCity(city);
  const selectedStore = stores.find((s) => s.id === selectedStoreId) || stores[0];

  const detectLocation = () => {
    setGeoLoading(true);
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          setCoords({ lat, lon });
          const nearest = findNearestKzCity(lat, lon);
          setCity(nearest.name);
          try {
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&accept-language=kk`
            );
            if (res.ok) {
              const data = await res.json();
              const addr = data?.address || {};
              const place = addr.city || addr.town || addr.village || addr.county || nearest.name;
              const road = addr.road ? `, ${addr.road}` : '';
              setGeoLabel(`${place}${road} (${lat.toFixed(4)}, ${lon.toFixed(4)})`);
              setGeoLoading(false);
              return;
            }
          } catch {
            // fallback to nearest city
          }
          setGeoLabel(`${nearest.name} (${lat.toFixed(4)}, ${lon.toFixed(4)})`);
          setGeoLoading(false);
        },
        () => {
          setGeoLabel(`${city} — жақын аймақ (2ГИС)`);
          setGeoLoading(false);
        },
        { timeout: 5000 }
      );
    } else {
      setGeoLabel(`${city} — жақын аймақ (2ГИС)`);
      setGeoLoading(false);
    }
  };

  const build2GisUrl = (storeName: string) => {
    const query = encodeURIComponent(`${storeName} ана мен бала`);
    if (coords) {
      return `https://2gis.kz/${currentCityInfo.slug2gis}/search/${query}?m=${coords.lon}%2C${coords.lat}%2F14`;
    }
    return `https://2gis.kz/${currentCityInfo.slug2gis}/search/${query}`;
  };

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
      setCardErr(
        lang === 'kk' ? 'Атыңызды, телефон мен мекенжайды толтырыңыз' : 'Заполните имя, телефон и адрес'
      );
      return;
    }
    const digits = cardNum.replace(/\D/g, '');
    if (digits.length < 16 || cardExp.length < 5 || cardCvv.length < 3) {
      setCardErr(
        lang === 'kk' ? 'Банк картасының деректерін дұрыс енгізіңіз' : 'Введите корректные данные карты'
      );
      return;
    }
    const fullPlace = districtVillage.trim() ? `${city} (${districtVillage.trim()})` : city;
    const itemsCount = Object.values(cart).reduce((a, b) => a + b, 0);
    setOrders((prev) => [
      {
        id: String(Date.now()).slice(-5),
        date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        total: cartTotal,
        itemsCount,
        city: fullPlace,
        storeName: selectedStore.name,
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
      {/* 2GIS / Nearby Baby & Mother Stores Card */}
      <div className="card">
        <div className="row" style={{ marginTop: 0, justifyContent: 'space-between', marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>
            {lang === 'kk'
              ? '📍 Жақын маңдағы ана мен бала дүкендері (2ГИС)'
              : '📍 Магазины для мамы и малыша рядом (2ГИС)'}
          </h2>
          <button className="btn b" onClick={detectLocation} disabled={geoLoading}>
            {geoLoading
              ? lang === 'kk'
                ? 'Анықталуда...'
                : 'Определяю...'
              : lang === 'kk'
                ? '📍 Менің орнымды анықтау'
                : '📍 Определить моё местоположение'}
          </button>
        </div>

        <div className="grid" style={{ marginBottom: 10 }}>
          <div>
            <label>{lang === 'kk' ? 'Қала / Өңір (2ГИС)' : 'Город / Регион (2ГИС)'}</label>
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              {KZ_CITIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>{lang === 'kk' ? 'Аудан / Ауыл / Село (қаласаңыз)' : 'Район / Село (по желанию)'}</label>
            <input
              value={districtVillage}
              onChange={(e) => setDistrictVillage(e.target.value)}
              placeholder={lang === 'kk' ? 'Мысалы: Шиелі ауданы / Жалағаш' : 'Например: Шиели / аул'}
            />
          </div>
        </div>

        {geoLabel && (
          <div className="mute" style={{ marginBottom: 8, fontWeight: 700, color: 'var(--ok)' }}>
            ✓ {geoLabel}
          </div>
        )}

        <div className="grid">
          {stores.map((st) => {
            const isSel = selectedStore.id === st.id;
            return (
              <div
                key={st.id}
                className="card"
                style={{
                  margin: 0,
                  padding: 12,
                  border: isSel ? '2px solid var(--pink)' : '2px solid var(--line)',
                  background: isSel ? '#FFF6FA' : '#F7FBFF',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 15 }}>{st.name}</div>
                <div className="mute" style={{ fontSize: 13 }}>
                  {st.address} · <b>{st.dist}</b>
                </div>
                <div className="mute" style={{ fontSize: 12, marginTop: 2 }}>
                  {st.hours} · {st.rating}
                </div>
                <div className="row" style={{ marginTop: 8 }}>
                  <button
                    className={isSel ? 'btn' : 'btn g'}
                    style={{ padding: '6px 12px', fontSize: 12 }}
                    onClick={() => setSelectedStoreId(st.id)}
                  >
                    {isSel
                      ? lang === 'kk'
                        ? '✓ Таңдалды'
                        : '✓ Выбран'
                      : lang === 'kk'
                        ? 'Таңдау'
                        : 'Выбрать'}
                  </button>
                  <a
                    href={build2GisUrl(st.name)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn b"
                    style={{ padding: '6px 12px', fontSize: 12, textDecoration: 'none' }}
                  >
                    2ГИС ↗
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Products Grid */}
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
                  <img src={photos[i]} alt={nm(p)} />
                ) : i < 6 ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/products/p${i + 1}.jpg`} alt={nm(p)} />
                ) : (
                  <DefaultProductArt index={i} />
                )}
                <h3>{nm(p)}</h3>
                <div className="price">{p[2].toLocaleString('ru')} ₸</div>
                <div className="row" style={{ justifyContent: 'center' }}>
                  <button className="btn" onClick={() => addToCart(i)} style={{ width: '100%' }}>
                    {tr('mAddC')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cart & Checkout with City/Village/Store/Card */}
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

            <div className="grid" style={{ marginBottom: 8 }}>
              <div>
                <label>{lang === 'kk' ? 'Қала / Өңір' : 'Город / Регион'}</label>
                <select value={city} onChange={(e) => setCity(e.target.value)}>
                  {KZ_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label>{lang === 'kk' ? 'Аудан / Ауыл / Село' : 'Район / Село'}</label>
                <input
                  value={districtVillage}
                  onChange={(e) => setDistrictVillage(e.target.value)}
                  placeholder={lang === 'kk' ? 'Ауыл немесе аудан' : 'Село или район'}
                />
              </div>
              <div>
                <label>{lang === 'kk' ? 'Жақын дүкен' : 'Магазин рядом'}</label>
                <select value={selectedStoreId} onChange={(e) => setSelectedStoreId(e.target.value)}>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.dist})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid">
              <input value={oname} onChange={(e) => setOname(e.target.value)} placeholder={tr('mName')} />
              <input value={ophone} onChange={(e) => setOphone(e.target.value)} placeholder={tr('mPhone')} />
              <input
                value={oadr}
                onChange={(e) => setOadr(e.target.value)}
                placeholder={lang === 'kk' ? 'Мекенжай (көше, үй, пәтер)' : 'Адрес (улица, дом, кв)'}
              />
            </div>

            <div
              style={{
                marginTop: 12,
                padding: 12,
                borderRadius: 14,
                background: '#F7FBFF',
                border: '2px solid var(--line)',
              }}
            >
              <label style={{ marginBottom: 6 }}>
                {lang === 'kk'
                  ? 'Банк картасымен төлеу (Visa / Mastercard)'
                  : 'Оплата банковской картой (Visa / Mastercard)'}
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

            {cardErr && (
              <div className="amsg" style={{ marginTop: 8 }}>
                {cardErr}
              </div>
            )}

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
                  #{o.id} ({o.date}) — {o.city}, {o.storeName} → {o.address} · <b>{o.total.toLocaleString('ru')} ₸</b> · ••••{' '}
                  {o.cardLast4}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Seller Add Product */}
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
