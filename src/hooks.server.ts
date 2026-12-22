import type { Handle, ResolveOptions } from '@sveltejs/kit/hooks';
import { INSTALL_OFFER_BEFORE_START } from '#configuration/installation';
import { SHARED_TEXT_BEFORE_START } from '#configuration/share';
import { THEME_BEFORE_FIRST_PAINT } from '#configuration/theme';
import { WELCOME_BEFORE_FIRST_PAINT } from '#configuration/welcome';
import { getTextDirection } from '#i18n/runtime';
import { paraglideMiddleware } from '#i18n/server';
import { RECOVER_BEFORE_START } from '#libraries/start-recovery/start-recovery';

const preloadFontsToo: NonNullable<ResolveOptions['preload']> = ({ type }) => type !== 'asset';

const handleParaglide: Handle = ({ event, resolve }) =>
  paraglideMiddleware(event.request, ({ request, locale }) =>
    resolve(
      { ...event, request },
      {
        preload: preloadFontsToo,
        transformPageChunk: ({ html }) =>
          html
            .replaceAll('%paraglide.lang%', locale)
            .replace('%paraglide.dir%', getTextDirection(locale))
            .replace('%missing-files.script%', `<script>${RECOVER_BEFORE_START}</script>`)
            .replace('%theme.script%', `<script>${THEME_BEFORE_FIRST_PAINT}</script>`)
            .replace('%welcome.script%', `<script>${WELCOME_BEFORE_FIRST_PAINT}</script>`)
            .replace('%installation.script%', `<script>${INSTALL_OFFER_BEFORE_START}</script>`)
            .replace('%share.script%', `<script>${SHARED_TEXT_BEFORE_START}</script>`)
      }
    )
  );

export const handle: Handle = handleParaglide;
