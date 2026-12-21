import { describe, expect, it } from 'vitest';
import { webAppManifest } from './web-app-manifest';

const APP: Parameters<typeof webAppManifest>[0] = {
  name: 'Some Maps',
  lang: 'fr',
  home: '/base/',
  start: '/base/fr/',
  icon: (file) => `/base/icons/${file}`,
  share: (start) => ({ action: `${start}?shared` })
};

const MANIFEST = webAppManifest(APP);

describe('the manifest of the app', () => {
  it('is the same app in every language', () => {
    expect(MANIFEST).toMatchObject({ id: '/base/', scope: '/base/' });
  });

  it.each([
    ['/base/fr/', '/base/fr'],
    ['/base/fr', '/base/fr'],
    ['/base/', '/base/']
  ])('opens %s as the site serves it, at %s', (start, served) => {
    expect(webAppManifest({ ...APP, start })).toHaveProperty('start_url', served);
  });

  it('receives the texts shared to it, in its language', () => {
    expect(MANIFEST).toHaveProperty('share_target.action', '/base/fr?shared');
  });

  it('gives the name under the icon', () => {
    expect(MANIFEST).toHaveProperty('short_name', 'Some Maps');
  });

  it('gives the name and the language of the app', () => {
    expect(MANIFEST).toMatchObject({ name: 'Some Maps', lang: 'fr' });
  });

  it('opens the app without the bar of the browser', () => {
    expect(MANIFEST.display).toBe('standalone');
  });

  it.each(['background_color', 'theme_color'])('is white: %s', (colour) => {
    expect(MANIFEST).toHaveProperty(colour, '#ffffff');
  });

  it('names each icon with its size', () => {
    expect(MANIFEST.icons).toEqual([
      { src: '/base/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/base/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/base/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]);
  });
});
