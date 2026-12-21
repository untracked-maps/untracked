<script module lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/item-list.css';

  type Name = {
    readonly name: string;
    readonly href?: string;
  };

  type Source = {
    readonly names: readonly Name[];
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
  type Props = {
    readonly licenseTextsHref: string;
    readonly deliveredSourceHref: string;
    readonly onBack: () => void;
  };

  const { licenseTextsHref, deliveredSourceHref, onBack }: Props = $props();

  const uid = $props.id();

  const focused = (button: HTMLButtonElement): void => button.focus();
</script>

{#snippet rows(sources: readonly Source[])}
  {#each sources as { names, use } (use)}
    <li class="item">
      <span>
        {#each names as { name, href }, index (name)}
          {#if index > 0}
            {', '}
          {/if}
          {#if href === undefined}
            {name}
          {:else}
            <a {href} rel="external">{name}</a>
          {/if}
        {/each}
      </span>
      <small>{use}</small>
    </li>
  {/each}
{/snippet}

<button type="button" class="back" onclick={onBack} {@attach focused}>‹ {m.about_back()}</button>
<h3 class="screen">{m.about_sources_title()}</h3>
<p class="intro">{m.about_sources_intro()}</p>

<section aria-labelledby="{uid}-data">
  <h4 class="item-list-heading" id="{uid}-data">{m.about_data()}</h4>
  <ul class="item-list">
    {@render rows(dataSources())}
    <li class="item">
      <span>{m.about_opening_hours_license()}</span>
      <small class="links">
        <a href={licenseTextsHref} data-sveltekit-reload>{m.about_license_texts()}</a>
        ·
        <a href={deliveredSourceHref} rel="external">{m.about_delivered_source()}</a>
      </small>
    </li>
  </ul>
</section>

<section aria-labelledby="{uid}-services">
  <h4 class="item-list-heading" id="{uid}-services">{m.about_services()}</h4>
  <ul class="item-list">
    {@render rows(services())}
  </ul>
</section>

<style>
  .back {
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

  .screen {
    margin: 0;
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-strong);
    color: var(--text);
  }

  .intro {
    margin: 0;
    color: var(--text-muted);
  }

  .item a {
    font-weight: var(--font-weight-strong);
    color: var(--accent);
  }

  .links a {
    font-weight: normal;
  }
</style>
