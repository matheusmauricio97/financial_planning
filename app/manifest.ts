import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Organizando suas finanças',
    short_name: 'Finanças',
    description: 'Organize ganhos, gastos, contas e metas — sozinho ou a dois.',
    start_url: '/app',
    display: 'standalone',
    background_color: '#f5f5f7',
    theme_color: '#f5f5f7',
    lang: 'pt-BR',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
