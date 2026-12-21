import type { WebAppManifest } from 'web-app-manifest';

type App = {
  readonly name: string;
  readonly lang: string;
  readonly home: string;
  readonly start: string;
  readonly icon: (file: string) => string;
};

const WHITE = '#ffffff';

const LAST_SLASH = /\/$/u;

const webAppManifest = ({ name, lang, home, start, icon }: App): WebAppManifest => ({
  id: home,
  name,
  short_name: name,
  lang,
  start_url: start === home ? home : start.replace(LAST_SLASH, ''),
  scope: home,
  display: 'standalone',
  background_color: WHITE,
  theme_color: WHITE,
  icons: [
    { src: icon('icon-192.png'), sizes: '192x192', type: 'image/png' },
    { src: icon('icon-512.png'), sizes: '512x512', type: 'image/png' },
    { src: icon('icon-maskable-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]
});

export { webAppManifest };
