<script lang="ts">
  import { BehaviorSubject, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import ActionRow from '#libraries/design/action-row.svelte';
  import ActionRows from '#libraries/design/action-rows.svelte';
  import LineIcon from '#libraries/design/line-icon.svelte';
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { onceOnline } from '#libraries/network/when-online';
  import '#libraries/design/list-heading.css';
  import '#libraries/design/tokens.css';
  import { openStreetMapDetail } from '../components/about.presenter';

  const loadOpenSources = onceOnline(() => import('../components/open-sources.svelte'));

  type Props = {
    readonly privacyHref: string;
    readonly licensesHref: string;
    readonly licenseTextsHref: string;
    readonly pictogramsLicenseHref: string;
    readonly deliveredSourceHref: string;
    readonly releaseHref: string;
    readonly version: string;
    readonly placesDate: Observable<string | undefined>;
    readonly sourcesShown: Observable<boolean>;
    readonly onSources: (shown: boolean) => void;
    readonly onInstall?: (() => void) | undefined;
    readonly onImport?: (() => void) | undefined;
    readonly languages: Snippet;
    readonly locale?: string;
  };

  const {
    privacyHref,
    licensesHref,
    licenseTextsHref,
    pictogramsLicenseHref,
    deliveredSourceHref,
    releaseHref,
    version,
    placesDate,
    sourcesShown,
    onSources,
    onInstall,
    onImport,
    languages,
    locale = getLocale()
  }: Props = $props();

  const CONTACT = 'contact@untrackedmaps.app';

  const returned = new BehaviorSubject(false);

  const left = (): void => {
    returned.next(true);
    onSources(false);
  };
</script>

<div>
  {#if $sourcesShown}
    <OnDemand load={loadOpenSources}>
      {#snippet children({ default: OpenSources })}
        <OpenSources {licenseTextsHref} {pictogramsLicenseHref} {deliveredSourceHref} onBack={left} />
      {/snippet}
    </OnDemand>
  {:else}
    <h3 class="list-heading">{m.about_privacy()}</h3>
    <ActionRows look="card">
      <ActionRow label={m.about_no_account()} detail={m.about_nothing_kept()} tint="green">
        {#snippet icon()}
          <LineIcon drawing="check" />
        {/snippet}
      </ActionRow>
      <ActionRow label={m.about_places_stay()} detail={m.about_transfer()} tint="green">
        {#snippet icon()}
          <LineIcon drawing="phone" />
        {/snippet}
      </ActionRow>
      <ActionRow label={m.privacy_title()} detail={m.about_check()} href={privacyHref} tint="blue" chevron>
        {#snippet icon()}
          <LineIcon drawing="search" />
        {/snippet}
      </ActionRow>
    </ActionRows>

    <h3 class="list-heading">{m.about_sources()}</h3>
    <ActionRows look="card">
      <ActionRow
        label="OpenStreetMap"
        detail={openStreetMapDetail($placesDate, locale)}
        href="https://www.openstreetmap.org"
        tint="orange"
        chevron
      >
        {#snippet icon()}
          <LineIcon drawing="map" />
        {/snippet}
      </ActionRow>
      <ActionRow
        label={m.about_other_sources()}
        detail={m.about_other_sources_detail()}
        onclick={(): void => onSources(true)}
        focused={$returned}
        tint="purple"
        chevron
      >
        {#snippet icon()}
          <LineIcon drawing="layers" />
        {/snippet}
      </ActionRow>
    </ActionRows>

    <h3 class="list-heading">{m.about_help()}</h3>
    <ActionRows look="card">
      {#if onInstall !== undefined}
        <ActionRow label={m.install_app_on_home_screen()} onclick={onInstall} tint="grey" chevron>
          {#snippet icon()}
            <LineIcon drawing="add" />
          {/snippet}
        </ActionRow>
      {/if}
      <ActionRow label={m.about_report()} href="https://www.openstreetmap.org/fixthemap" newTab tint="grey" chevron>
        {#snippet icon()}
          <LineIcon drawing="warning" />
        {/snippet}
      </ActionRow>
      {#if onImport !== undefined}
        <ActionRow label={m.about_import()} onclick={onImport} toDialog tint="grey" chevron>
          {#snippet icon()}
            <LineIcon drawing="import" />
          {/snippet}
        </ActionRow>
      {/if}
      <ActionRow label={m.about_source_code()} href="https://github.com/untracked-maps/untracked" tint="grey" chevron>
        {#snippet icon()}
          <LineIcon drawing="code" />
        {/snippet}
      </ActionRow>
      <ActionRow label={m.licenses_title()} href={licensesHref} tint="grey" chevron>
        {#snippet icon()}
          <LineIcon drawing="layers" />
        {/snippet}
      </ActionRow>
      <ActionRow label={m.about_write()} detail={CONTACT} href="mailto:{CONTACT}" tint="grey" chevron>
        {#snippet icon()}
          <LineIcon drawing="letter" />
        {/snippet}
      </ActionRow>
    </ActionRows>

    <div class="languages">
      {@render languages()}
    </div>

    <p class="credits">
      <a href="https://www.openstreetmap.org/copyright" rel="external">{m.about_credits_openstreetmap()}</a>
      {m.about_credits_rest()}
    </p>
    <p class="credits">{m.about_version({ version })} · <a href={releaseHref} rel="external">{m.about_whats_new()}</a></p>
  {/if}
</div>

<style>
  h3:first-child {
    margin-block-start: 0.125rem;
  }

  .languages {
    margin: 0.875rem 0.125rem 0;
  }

  .credits {
    margin: 0.875rem 0.125rem 0;
    font-size: var(--font-size-small);
    line-height: 1.45;
    color: var(--text-muted);
  }

  .credits a {
    display: inline-block;
    padding-block: 0.25rem;
    margin-block: -0.25rem;
    color: inherit;
  }
</style>
