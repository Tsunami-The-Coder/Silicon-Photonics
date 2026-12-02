import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import './journey.css';

const geist = localFont({
  src: './fonts/Geist-Variable.woff2',
  variable: '--font-geist',
  weight: '100 900',
  display: 'swap',
});

const geistMono = localFont({
  src: './fonts/GeistMono-Variable.woff2',
  variable: '--font-geist-mono',
  weight: '100 900',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  title: '3D Visual — Silicon photonics, made visible',
  description: 'An interactive journey from a co-packaged optics assembly to silicon waveguides, microrings, WDM, and germanium photodetectors.',
};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en" className={`${geist.variable} ${geistMono.variable}`}><body>{children}</body></html>;
}
