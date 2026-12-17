import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Organizando suas finanças',
    short_name: 'Finanças',
    description: 'Organize receitas, gastos, contas e metas — sozinho ou a dois.',
    start_url: '/app',
    display: 'standalone',
    background_color: '#e9e9e7',
    theme_color: '#111111',
    lang: 'pt-BR',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
