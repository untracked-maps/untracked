import type { RequestHandler } from './$types';

export const prerender: boolean = true;

export const GET: RequestHandler = () =>
  Response.json({
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'Untracked Maps places',
    dateModified: '2026-12-14'
  });
