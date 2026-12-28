<script lang="ts">
  import { m } from '#i18n/messages';
  import { localizeHref } from '#i18n/runtime';
  import '#libraries/design/tokens.css';

  const title = `${m.privacy_title()} · ${m.app_name()}`;
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<a class="back" href={localizeHref('/')}>{m.privacy_back()}</a>
<h1>{m.privacy_title()}</h1>
<p class="intro">{m.privacy_intro()}</p>

{#snippet service(id: string, name: string, href: string, facts: readonly (readonly [string, string])[])}
  <section aria-labelledby={id}>
    <h2 {id}><a {href} rel="external">{name}</a></h2>
    <dl>
      {#each facts as [term, detail] (term)}
        <dt>{term}</dt>
        <dd>{detail}</dd>
      {/each}
    </dl>
  </section>
{/snippet}

{@render service('openfreemap', 'OpenFreeMap', 'https://openfreemap.org', [
  [m.privacy_sees(), m.privacy_ip_and_area()],
  [m.privacy_why(), m.privacy_openfreemap_why()]
])}

{@render service('ign', 'IGN Géoplateforme', 'https://geoservices.ign.fr', [
  [m.privacy_sees(), m.privacy_ip_and_area()],
  [m.privacy_why(), m.privacy_ign_why()],
  [m.privacy_when(), m.privacy_ign_when()],
  [m.privacy_logs(), m.privacy_ign_logs()]
])}

{@render service('idfm', 'Île-de-France Mobilités', 'https://data.iledefrance-mobilites.fr', [
  [m.privacy_sees(), m.privacy_idfm_sees()],
  [m.privacy_why(), m.privacy_idfm_why()],
  [m.privacy_when(), m.privacy_idfm_when()],
  [m.privacy_logs(), m.privacy_idfm_logs()]
])}

<section aria-labelledby="kept">
  <h2 id="kept">{m.privacy_kept_title()}</h2>
  <p>{m.privacy_kept()}</p>
  <p>{m.privacy_kept_erased()}</p>
</section>

<section aria-labelledby="voice">
  <h2 id="voice">{m.privacy_voice_title()}</h2>
  <p>{m.privacy_voice()}</p>
</section>

<section aria-labelledby="reviews">
  <h2 id="reviews">{m.privacy_reviews_title()}</h2>
  <p>{m.privacy_reviews()}</p>
</section>

<section aria-labelledby="arrivals">
  <h2 id="arrivals">{m.privacy_arrivals_title()}</h2>
  <p>{m.privacy_arrivals()}</p>
</section>

<section aria-labelledby="installation">
  <h2 id="installation">{m.privacy_installation_title()}</h2>
  <p>{m.privacy_installation()}</p>
</section>

<section aria-labelledby="last-view">
  <h2 id="last-view">{m.privacy_last_view_title()}</h2>
  <p>{m.privacy_last_view()}</p>
</section>

<section aria-labelledby="shared">
  <h2 id="shared">{m.privacy_shared_title()}</h2>
  <p>{m.privacy_shared()}</p>
</section>

<section aria-labelledby="versions">
  <h2 id="versions">{m.privacy_versions_title()}</h2>
  <p>{m.privacy_versions()}</p>
</section>

<section aria-labelledby="corrections">
  <h2 id="corrections">{m.privacy_corrections_title()}</h2>
  <p>{m.privacy_corrections()}</p>
</section>

<section aria-labelledby="reports">
  <h2 id="reports">{m.privacy_reports_title()}</h2>
  <p>{m.privacy_reports()}</p>
</section>

<section aria-labelledby="points">
  <h2 id="points">{m.privacy_points_title()}</h2>
  <p>{m.privacy_points()}</p>
</section>

<style>
  .back {
    gap: var(--space-1);
    min-block-size: 2.75rem;
    text-decoration: none;
  }

  .back::before {
    content: "‹" / "";
  }

  h1 {
    margin-block: 0.375rem 1.25rem;
    font-size: 1.75rem;
    font-weight: var(--font-weight-bold);
  }

  .intro {
    font-size: 1.125rem;
    line-height: 1.5;
  }

  section {
    margin-block-start: 1.75rem;
    font-size: var(--font-size-body);
    line-height: 1.45;
  }

  h2 {
    margin-block-end: 0.25rem;
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-bold);
  }

  h2 a {
    text-decoration: none;
  }

  dl,
  p {
    margin: 0;
  }

  dt {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  dd {
    margin: 0 0 0.375rem;
  }
</style>
