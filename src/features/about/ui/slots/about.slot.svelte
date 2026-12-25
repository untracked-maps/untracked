<script lang="ts">
  import { BehaviorSubject, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import { whenOnline } from '#libraries/network/when-online';
  import '#libraries/design/item-list.css';
  import '#libraries/design/tokens.css';
  import { openStreetMapDetail } from '../components/about.presenter';

  type Props = {
    readonly privacyHref: string;
    readonly licenseTextsHref: string;
    readonly deliveredSourceHref: string;
    readonly releaseHref: string;
    readonly version: string;
    readonly placesDate: Observable<string | undefined>;
    readonly onInstall?: (() => void) | undefined;
    readonly onImport?: (() => void) | undefined;
    readonly languages: Snippet;
    readonly locale?: string;
  };

  const {
    privacyHref,
    licenseTextsHref,
    deliveredSourceHref,
    releaseHref,
    version,
    placesDate,
    onInstall,
    onImport,
    languages,
    locale = getLocale()
  }: Props = $props();

  type Screen = 'first' | 'sources' | 'back';

  const screen = new BehaviorSubject<Screen>('first');

  const focusedOnReturn = (button: HTMLButtonElement): void => {
    if (screen.getValue() === 'back') {
      button.focus();
    }
  };
</script>

<div class="about">
  {#if $screen === 'sources'}
    {#await whenOnline(() => import('../components/open-sources.svelte')) then { default: OpenSources }}
      <OpenSources {licenseTextsHref} {deliveredSourceHref} onBack={(): void => screen.next('back')} />
    {/await}
  {:else}
    <section>
      <h3 class="item-list-heading">{m.about_privacy()}</h3>
      <ul class="item-list">
        <li class="item">
          <span>{m.about_no_account()}</span>
          <small>{m.about_nothing_kept()}</small>
        </li>
        <li class="item"><span>{m.about_places_stay()}</span></li>
        <li class="item"><span>{m.about_transfer()}</span></li>
        <li>
          <a class="item" href={privacyHref}>
            <span>{m.privacy_title()}</span>
            <small>{m.about_check()}</small>
          </a>
        </li>
      </ul>
    </section>

    <section>
      <h3 class="item-list-heading">{m.about_sources()}</h3>
      <ul class="item-list">
        <li>
          <a class="item" href="https://www.openstreetmap.org" rel="external">
            <span>OpenStreetMap</span>
            <small>{openStreetMapDetail($placesDate, locale)}</small>
          </a>
        </li>
        <li>
          <button type="button" class="item" onclick={(): void => screen.next('sources')} {@attach focusedOnReturn}>
            <span>{m.about_other_sources()}</span>
            <small>{m.about_other_sources_detail()}</small>
          </button>
        </li>
      </ul>
    </section>

    <section>
      <h3 class="item-list-heading">{m.about_help()}</h3>
      <ul class="item-list">
        {#if onInstall !== undefined}
          <li>
            <button type="button" class="item" onclick={onInstall}>
              <span>{m.install_app_on_home_screen()}</span>
            </button>
          </li>
        {/if}
        <li>
          <a class="item" href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener"
            ><span>{m.about_report()}</span></a
          >
        </li>
        {#if onImport !== undefined}
          <li>
            <button type="button" class="item" aria-haspopup="dialog" onclick={onImport}>
              <span>{m.about_import()}</span>
            </button>
          </li>
        {/if}
        <li>
          <a class="item" href="https://github.com/untracked-maps/untracked" rel="external"
            ><span>{m.about_source_code()}</span></a
          >
        </li>
        <li>
          <a class="item" href="mailto:contact@untrackedmaps.app"><span>{m.about_write()}</span></a>
        </li>
      </ul>
    </section>

    {@render languages()}

    <p class="credits">
      <a href="https://www.openstreetmap.org/copyright" rel="external">{m.about_credits_openstreetmap()}</a>
      {m.about_credits_rest()}
    </p>
    <p class="credits">{m.about_version({ version })} · <a href={releaseHref} rel="external">{m.about_whats_new()}</a></p>
  {/if}
</div>

<style>
  .about {
    display: grid;
    gap: var(--space-4);
  }

  button.item {
    cursor: pointer;
    background: none;
    border: 0;
  }

  :is(a, button).item span {
    font-weight: var(--font-weight-strong);
    color: var(--accent);
  }

  .credits {
    margin: 0;
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }

  .credits a {
    color: inherit;
  }
</style>
