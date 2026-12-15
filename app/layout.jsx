import { Markazi_Text, Readex_Pro } from 'next/font/google';
import Account from '@/components/Account';
import './globals.css';

const display = Markazi_Text({ subsets: ['latin', 'latin-ext'], variable: '--font-display', display: 'swap' });
const body = Readex_Pro({ subsets: ['latin', 'latin-ext'], variable: '--font-body', display: 'swap' });

export const metadata = {
  title: 'MELC 148 final drill',
  description: 'Practice questions for the MELC 148 final, drawn from every lecture deck.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#1b45b4' },
    { media: '(prefers-color-scheme: dark)', color: '#0b1330' },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Account>{children}</Account>
      </body>
    </html>
  );
}
