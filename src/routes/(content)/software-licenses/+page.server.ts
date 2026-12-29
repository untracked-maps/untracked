import { licensesListedIn, type ShippedLicense } from '#libraries/license-texts/shipped-licenses';
import { dev } from '$app/env';
import type { PageServerLoad } from './$types';

const BROWSER_OUTPUT = '.svelte-kit/output/client';

export const load: PageServerLoad = async (): Promise<{ readonly licenses: readonly ShippedLicense[] }> => ({
  licenses: dev ? [] : await licensesListedIn(BROWSER_OUTPUT)
});
