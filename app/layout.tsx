import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/outfit';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Organizando suas finanças', template: '%s · Organizando suas finanças' },
  description: 'Organize receitas, gastos, contas fixas e metas em um só lugar — sozinho ou a dois.',
  appleWebApp: { capable: true, title: 'Finanças', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#e9e9e7' },
    { media: '(prefers-color-scheme: dark)', color: '#0e0e0f' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
