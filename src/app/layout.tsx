import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Анашым AI — Ақылды қаланың цифрлық сервистері | INNOFEST 2026",
  description:
    "Есту қабілеті нашар аналарға арналған баланың жылауын анықтау, қоңырауға ұқсас көрнекі/діріл дабылы, Smart City SOS және AI көмекші жүйесі.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="kk"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
