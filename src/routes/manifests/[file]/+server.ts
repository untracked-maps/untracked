import { error } from '@sveltejs/kit';
import { m } from '#i18n/messages';
import { locales, localizeHref } from '#i18n/runtime';
import { shareTarget } from '#libraries/share-target/share-target';
import { webAppManifest } from '#libraries/web-app-manifest/web-app-manifest';
import { resolve } from '$app/paths';
import type { EntryGenerator, RequestHandler } from './$types';

const NOT_FOUND = 404;

const EXTENSION = '.webmanifest';

export const prerender: boolean = true;

export const entries: EntryGenerator = () => locales.map((locale) => ({ file: `${locale}${EXTENSION}` }));

export const GET: RequestHandler = ({ params }) => {
  const locale = locales.find((known) => params.file === `${known}${EXTENSION}`);
  if (locale === undefined) {
    error(NOT_FOUND);
  }
  const manifest = webAppManifest({
    name: m.app_name({}, { locale }),
    lang: locale,
    home: resolve('/'),
    start: localizeHref(resolve('/'), { locale }),
    icon: (file) => resolve('/icons/[file]', { file }),
    share: (start) => shareTarget(resolve('/'), start)
  });
  return new Response(JSON.stringify(manifest), { headers: { 'content-type': 'application/manifest+json' } });
};
