<script lang="ts">
  import { BehaviorSubject, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import '#libraries/design/tokens.css';
  import { openStreetMapDetail } from '../components/about.presenter';
  import OpenSources from '../components/open-sources.svelte';

  type Props = {
    readonly privacyHref: string;
    readonly licenseTextsHref: string;
    readonly deliveredSourceHref: string;
    readonly releaseHref: string;
    readonly version: string;
    readonly placesDate: Observable<string | undefined>;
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
    <OpenSources {licenseTextsHref} {deliveredSourceHref} onBack={(): void => screen.next('back')} />
  {:else}
    <section>
      <h3>{m.about_privacy()}</h3>
      <ul>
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
      <h3>{m.about_sources()}</h3>
      <ul>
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
      <h3>{m.about_help()}</h3>
      <ul>
        <li>
          <a class="item" href="https://www.openstreetmap.org/fixthemap" rel="external"><span>{m.about_report()}</span></a>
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

  .about :global(h3),
  .about :global(h4) {
    margin: 0 0 var(--space-2);
    font-size: var(--font-size-small);
    font-weight: var(--font-weight-strong);
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .about :global(.screen) {
    margin: 0;
    font-size: var(--font-size-body);
    color: var(--text);
    text-transform: none;
    letter-spacing: normal;
  }

  .about :global(ul) {
    padding: 0;
    margin: 0;
    overflow: hidden;
    list-style: none;
    background: var(--surface-sunken);
    border-radius: var(--radius-m);
  }

  .about :global(li + li) {
    border-block-start: 1px solid var(--line);
  }

  .about :global(.item) {
    box-sizing: border-box;
    display: grid;
    gap: 2px;
    align-content: center;
    inline-size: 100%;
    min-block-size: 3rem;
    padding: var(--space-2) var(--space-4);
    font: inherit;
    color: var(--text);
    text-align: start;
    text-decoration: none;
  }

  .about :global(button.item) {
    cursor: pointer;
    background: none;
    border: 0;
  }

  .about :global(:is(a, button).item span),
  .about :global(li.item a) {
    font-weight: var(--font-weight-strong);
    color: var(--accent);
  }

  .about :global(small) {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .about :global(.links a) {
    font-weight: normal;
  }

  .about :global(.intro) {
    margin: 0;
    color: var(--text-muted);
  }

  .about :global(.back) {
    justify-self: start;
    min-block-size: 2.75rem;
    padding: 0 var(--space-2);
    font: inherit;
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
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
