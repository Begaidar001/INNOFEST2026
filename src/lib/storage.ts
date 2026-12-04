export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  salt: string;
  hash: string;
  role?: 'admin' | 'user';
  created: number;
}

export interface SessionData {
  uid: string;
  exp: number;
}

export interface DiaperState {
  total: number;
  hrs: number;
  t0: number;
  used: number;
}

export interface ChildProfile {
  name: string;
  bd: string;
  photos: Record<string, string>;
}

export interface TrustedContact {
  name: string;
  phone: string;
}

export interface ContactsConfig {
  wait: number;
  ring: number;
  list: TrustedContact[];
}

export type MarketProduct = [string, string, number, string];

export const G = {
  get<T>(k: string, d: T): T {
    if (typeof window === 'undefined') return d;
    try {
      const v = localStorage.getItem(k);
      return v ? (JSON.parse(v) as T) : d;
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown): boolean {
    if (typeof window === 'undefined') return false;
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
  del(k: string): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  },
};

export function lsGet<T>(uid: string, k: string, d: T): T {
  return G.get(k === 'an_l' ? k : `a_${uid}_${k}`, d);
}

export function lsSet(uid: string, k: string, v: unknown): boolean {
  return G.set(k === 'an_l' ? k : `a_${uid}_${k}`, v);
}

const enc = new TextEncoder();
export const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
export const unb = (x: string) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));

export async function hashPw(pw: string, salt: Uint8Array): Promise<string> {
  if (!(typeof window !== 'undefined' && window.crypto && crypto.subtle)) {
    throw new Error('No WebCrypto');
  }
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 210000, hash: 'SHA-256' },
    key,
    256
  );
  return b64(new Uint8Array(bits));
}

export const normPh = (x: string) => {
  const d = String(x).replace(/[^\d+]/g, '');
  return d[0] === '+' ? '+' + d.slice(1).replace(/\+/g, '') : d.replace(/\+/g, '');
};
export const phOk = (x: string) => /^\+?\d{10,15}$/.test(x);
export const emOk = (x: string) => x.length <= 120 && /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(x);

const COMMON_PWS = [
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'qwerty123',
  '11111111',
  '00000000',
  '87654321',
  'password1',
  'qwertyuiop',
  '12345678a',
  'a1234567',
];
const HAS_LETTER = /[A-Za-zА-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]/;

export function pwErr(pw: string, u?: { email?: string; phone?: string } | null): string {
  if (pw.length < 8 || pw.length > 72 || !HAS_LETTER.test(pw) || !/\d/.test(pw)) return 'ePass';
  if (COMMON_PWS.includes(pw.toLowerCase())) return 'ePassC';
  if (u) {
    const local = (u.email || '').split('@')[0].toLowerCase();
    if (local.length >= 4 && pw.toLowerCase().includes(local)) return 'ePassC';
    if (u.phone && u.phone.length >= 7 && pw.includes(u.phone.replace('+', ''))) return 'ePassC';
  }
  return '';
}

export function pwScore(pw: string): number {
  let n = 0;
  if (pw.length >= 8) n++;
  if (pw.length >= 12) n++;
  if (/[a-zа-я]/.test(pw) && /[A-ZА-Я]/.test(pw)) n++;
  if (/\d/.test(pw) && /[^\w\s]/.test(pw)) n++;
  return n;
}

export function shrinkImage(file: File, cb: (dataUrl: string) => void): void {
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => {
      const s = Math.min(1, 360 / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.width * s));
      c.height = Math.max(1, Math.round(im.height * s));
      c.getContext('2d')?.drawImage(im, 0, 0, c.width, c.height);
      cb(c.toDataURL('image/jpeg', 0.65));
    };
    im.onerror = () => {
      if (typeof r.result === 'string') cb(r.result);
    };
    im.src = String(r.result || '');
  };
  r.readAsDataURL(file);
}
