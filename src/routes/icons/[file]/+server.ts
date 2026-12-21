import { error } from '@sveltejs/kit';
import { appIcon, ICON_NAMES } from '#libraries/app-icon/app-icon';
import type { EntryGenerator, RequestHandler } from './$types';

const NOT_FOUND = 404;

export const prerender: boolean = true;

export const entries: EntryGenerator = () => ICON_NAMES.map((file) => ({ file }));

export const GET: RequestHandler = async ({ params }) => {
  const icon = await appIcon(params.file);
  if (icon === undefined) {
    error(NOT_FOUND);
  }
  return new Response(icon.body, { headers: { 'content-type': icon.type } });
};
