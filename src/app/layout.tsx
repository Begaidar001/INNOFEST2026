import type { Metadata } from 'next';
import { Outfit } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  variable: '--font-outfit',
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: 'Анашым — Сәбиіңізге қамқор ақылды көмекші',
  description:
    'Жөргек есебі, баланың жылауын анықтау, шұғыл қоңырау, өсу галереясы, бала тауарлары және AI көмекші.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="kk" className={`${outfit.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
