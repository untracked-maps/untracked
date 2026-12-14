<script lang="ts">
  import AppLayout from '#features/about/ui/layouts/app.layout.svelte';
  import About from '#features/about/ui/slots/about.slot.svelte';
  import LanguageLinks from '#features/languages/ui/slots/language-links.slot.svelte';
  import { localizeHref } from '#i18n/runtime';
  import { version } from '$app/env';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import type { LayoutProps } from './$types';

  const { children, data }: LayoutProps = $props();

  const sheetHeight = $derived(data.sheets.height);

  const tripShown = $derived(data.trip.shown);

  $effect(() => {
    const subscription = data.closing.closings.subscribe();
    return (): void => subscription.unsubscribe();
  });
</script>

<AppLayout sheetHeight={$sheetHeight} aboutShown={!$tripShown} aboutClosable={data.closing.of('about')}>
  {@render children()}

  {#snippet about()}
    <About
      privacyHref={localizeHref(resolve('/(content)/privacy'))}
      licenseTextsHref={resolve('/licenses/[file]', { file: 'LGPL-3.0-only.txt' })}
      deliveredSourceHref={`https://github.com/untracked-maps/untracked/tree/v${version}`}
    >
      {#snippet languages()}
        <LanguageLinks path={page.url.pathname} />
      {/snippet}
    </About>
  {/snippet}
</AppLayout>
