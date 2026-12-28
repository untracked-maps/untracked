<script module lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/list-heading.css';
  import '#libraries/design/tokens.css';

  type Name = {
    readonly name: string;
    readonly href?: string;
  };

  type Source = {
    readonly names: readonly [Name, ...Name[]];
    readonly use: string;
  };

  const dataSources = (): readonly Source[] => [
    { names: [{ name: 'OpenStreetMap', href: 'https://www.openstreetmap.org' }], use: m.about_s_openstreetmap() },
    { names: [{ name: 'OpenFreeMap', href: 'https://openfreemap.org' }], use: m.about_openfreemap() },
    { names: [{ name: 'IGN, BD ORTHO', href: 'https://geoservices.ign.fr' }], use: m.about_ign() },
    { names: [{ name: 'Île-de-France Mobilités', href: 'https://data.iledefrance-mobilites.fr' }], use: m.about_idfm() },
    { names: [{ name: 'Overture Maps', href: 'https://overturemaps.org' }], use: m.about_s_overture() },
    { names: [{ name: 'All The Places', href: 'https://www.alltheplaces.xyz' }], use: m.about_s_chains() },
    { names: [{ name: 'Mangrove', href: 'https://mangrove.reviews' }], use: m.about_s_mangrove() },
    { names: [{ name: m.about_n_paris(), href: 'https://opendata.paris.fr' }], use: m.about_s_paris() },
    { names: [{ name: m.about_n_directory(), href: 'https://lannuaire.service-public.fr' }], use: m.about_s_directory() },
    { names: [{ name: m.about_n_websites() }], use: m.about_s_websites() },
    {
      names: [
        { name: 'Panoramax', href: 'https://panoramax.fr' },
        { name: 'Wikimedia Commons', href: 'https://commons.wikimedia.org' }
      ],
      use: m.about_s_photos()
    },
    {
      names: [
        { name: 'Wikidata', href: 'https://www.wikidata.org' },
        { name: 'QRank', href: 'https://qrank.toolforge.org' }
      ],
      use: m.about_s_qrank()
    },
    { names: [{ name: m.about_n_zones(), href: 'https://www.insee.fr' }], use: m.about_s_zones() },
    { names: [{ name: m.about_n_types(), href: 'https://github.com/openstreetmap/id-tagging-schema' }], use: m.about_s_types() }
  ];

  const services = (): readonly Source[] => [
    { names: [{ name: 'Photon (komoot)', href: 'https://photon.komoot.io' }], use: m.about_s_photon() },
    { names: [{ name: 'Valhalla (FOSSGIS)', href: 'https://valhalla.openstreetmap.de' }], use: m.about_s_valhalla() },
    { names: [{ name: 'Transitous', href: 'https://transitous.org' }], use: m.about_s_transitous() }
  ];
</script>

<script lang="ts">
  import ActionRow from '#libraries/design/action-row.svelte';
  import ActionRows from '#libraries/design/action-rows.svelte';
  import LineIcon from '#libraries/design/line-icon.svelte';

  type Props = {
    readonly licenseTextsHref: string;
    readonly pictogramsLicenseHref: string;
    readonly deliveredSourceHref: string;
    readonly onBack: () => void;
  };

  const { licenseTextsHref, pictogramsLicenseHref, deliveredSourceHref, onBack }: Props = $props();

  const uid = $props.id();

  const focused = (button: HTMLButtonElement): void => button.focus();
</script>

{#snippet rows(sources: readonly Source[])}
  {#each sources as { names, use } (use)}
    {const [{ name, href }, ...others] = $derived(names)}
    {#if others.length > 0}
      <ActionRow detail={use}>
        {#snippet label()}
          {#each names as named, index (named.name)}
            {index > 0 ? ', ' : ''}<a class="name" href={named.href} rel="external">{named.name}</a>
          {/each}
        {/snippet}
      </ActionRow>
    {:else if href === undefined}
      <ActionRow label={name} detail={use} />
    {:else}
      <ActionRow label={name} detail={use} {href} chevron />
    {/if}
  {/each}
{/snippet}

<button type="button" class="back" onclick={onBack} {@attach focused}><LineIcon drawing="back" />{m.about_back()}</button>
<p class="intro">{m.about_sources_intro()}</p>

<section aria-labelledby="{uid}-data">
  <h3 class="list-heading" id="{uid}-data">{m.about_data()}</h3>
  <ActionRows look="card">
    {@render rows(dataSources())}
    <ActionRow label={m.about_opening_hours_license()}>
      {#snippet detail()}
        <a href={licenseTextsHref} data-sveltekit-reload>{m.about_license_texts()}</a>
        ·
        <a href={deliveredSourceHref} rel="external">{m.about_delivered_source()}</a>
      {/snippet}
    </ActionRow>
    <ActionRow label={m.about_pictograms_license()}>
      {#snippet detail()}
        <a href={pictogramsLicenseHref} data-sveltekit-reload>{m.about_pictograms_license_text()}</a>
      {/snippet}
    </ActionRow>
  </ActionRows>
</section>

<section aria-labelledby="{uid}-services">
  <h3 class="list-heading" id="{uid}-services">{m.about_services()}</h3>
  <ActionRows look="card"> {@render rows(services())} </ActionRows>
</section>

<style>
  .back {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    min-block-size: 2.75rem;
    padding: 0 var(--space-2) 0 0.125rem;
    margin: -0.25rem 0 0.25rem -0.375rem;
    font: inherit;
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .back :global(svg) {
    inline-size: 1.25rem;
    block-size: 1.25rem;
    stroke-width: 2.2;
  }

  .intro {
    margin: 0;
    font-size: 0.875rem;
    line-height: 1.45;
    color: var(--text-muted);
  }

  a {
    display: inline;
    color: inherit;
  }

  .name {
    text-decoration-color: var(--text-muted);
  }
</style>
