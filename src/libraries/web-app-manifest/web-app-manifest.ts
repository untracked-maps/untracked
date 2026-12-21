import type { WebAppManifest } from 'web-app-manifest';

type App = {
  readonly name: string;
  readonly lang: string;
  readonly home: string;
  readonly start: string;
  readonly icon: (file: string) => string;
  readonly share: (start: string) => object;
};

type SharedManifest = WebAppManifest & {
  readonly share_target: object;
};

const WHITE = '#ffffff';

const LAST_SLASH = /\/$/u;

const servedAt = (start: string, home: string): string => (start === home ? home : start.replace(LAST_SLASH, ''));

const webAppManifest = ({ name, lang, home, start, icon, share }: App): SharedManifest => ({
  id: home,
  name,
  short_name: name,
  lang,
  start_url: servedAt(start, home),
  share_target: share(servedAt(start, home)),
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
