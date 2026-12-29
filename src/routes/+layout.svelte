<script lang="ts">
  import { BehaviorSubject, merge, Subject } from 'rxjs';
  import { dateThePlaces } from '#features/about/abilities/date-the-places/domain/date-the-places';
  import { prerenderedDataset } from '#features/about/abilities/date-the-places/implementation/prerendered/prerendered-dataset';
  import AppLayout from '#features/about/ui/layouts/app.layout.svelte';
  import LanguageLinks from '#features/languages/ui/slots/language-links.slot.svelte';
  import { localizeHref } from '#i18n/runtime';
  import type { Closable } from '#libraries/design/closable';
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { forgetMissedStyles } from '#libraries/network/network';
  import { onceOnline, quietlyWhenOnline } from '#libraries/network/when-online';
  import { APP_STARTED } from '#libraries/start-recovery/start-recovery';
  import { browser, version } from '$app/env';
  import { beforeNavigate } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import type { LayoutProps } from './$types';

  const loadAbout = onceOnline(() => import('#features/about/ui/slots/about.slot.svelte'));

  const { children, data }: LayoutProps = $props();

  const sheetHeight = $derived(data.sheets.height);

  const tripShown = $derived(data.trip.shown);

  $effect(() => {
    const subscription = data.closing.closings.subscribe();
    return (): void => subscription.unsubscribe();
  });

  $effect(() => {
    const subscription = forgetMissedStyles(document).subscribe();
    return (): void => subscription.unsubscribe();
  });

  $effect(() => {
    document.documentElement.dataset[APP_STARTED] = '';
  });

  const aboutOpen = new BehaviorSubject(false);

  const sourcesShown = new BehaviorSubject(false);

  const aboutLeft = new Subject<void>();

  const aboutClosing = $derived(data.closing.of('about'));

  const aboutClosable: Closable = $derived({
    onToggle: (open: boolean): void => {
      aboutClosing.onToggle(open);
      aboutOpen.next(open);
      sourcesShown.next(false);
    },
    closings: merge(aboutClosing.closings, aboutLeft)
  });

  beforeNavigate(({ willUnload, type, to, cancel }) => {
    if (aboutOpen.getValue() && type === 'link' && !willUnload && to !== null) {
      cancel();
      data.closing.leaveFor(to.url);
    }
  });

  const placesDate = dateThePlaces({
    dataset: prerenderedDataset((url) => quietlyWhenOnline(() => fetch(url)), resolve('/data/dataset.json'))
  })({ opened: aboutOpen });

  const installation = $derived(data.install.installation);

  const onMap = $derived(page.route.id === '/');

  const install = (): void => {
    aboutLeft.next();
    data.install.ask();
  };

  const importGoogle = (): void => {
    aboutLeft.next();
    data.googleImport.ask();
  };
</script>

<AppLayout sheetHeight={$sheetHeight} aboutShown={!$tripShown} {aboutClosable} sourcesShown={$sourcesShown}>
  {@render children()}

  {#snippet about()}
    {#if $aboutOpen}
      <OnDemand load={loadAbout}>
        {#snippet children({ default: About })}
          <About
            privacyHref={localizeHref(resolve('/(content)/privacy'))}
            licensesHref={localizeHref(resolve('/(content)/software-licenses'))}
            licenseTextsHref={resolve('/licenses/[file]', { file: 'LGPL-3.0-only.txt' })}
            pictogramsLicenseHref={resolve('/licenses/[file]', { file: 'Apache-2.0.txt' })}
            deliveredSourceHref={`https://github.com/untracked-maps/untracked/tree/v${version}`}
            releaseHref={`https://github.com/untracked-maps/untracked/releases/tag/v${version}`}
            {version}
            {placesDate}
            {sourcesShown}
            onSources={(shown: boolean): void => sourcesShown.next(shown)}
            onInstall={onMap && $installation.way !== undefined ? install : undefined}
            onImport={browser && onMap ? importGoogle : undefined}
          >
            {#snippet languages()}
              <LanguageLinks path={page.url.pathname} />
            {/snippet}
          </About>
        {/snippet}
      </OnDemand>
    {/if}
  {/snippet}
</AppLayout>
