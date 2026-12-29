<script lang="ts">
  import { m } from '#i18n/messages';
  import { localizeHref } from '#i18n/runtime';
  import PageHeading from '#libraries/design/page-heading.svelte';
  import '#libraries/design/tokens.css';

  type License = {
    readonly name: string;
    readonly version: string;
    readonly license?: string | undefined;
    readonly text: string;
  };

  type Props = {
    readonly licenses: readonly License[];
    readonly licenseTextsHref: string;
    readonly deliveredSourceHref: string;
  };

  const { licenses, licenseTextsHref, deliveredSourceHref }: Props = $props();

  const title = `${m.licenses_title()} · ${m.app_name()}`;
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<PageHeading title={m.licenses_title()} backHref={localizeHref('/')} backLabel={m.privacy_back()} />
<p>{m.licenses_app()} <a href={deliveredSourceHref} rel="external">{m.about_delivered_source()}</a></p>
<p>{m.about_opening_hours_license()}. <a href={licenseTextsHref} data-sveltekit-reload>{m.about_license_texts()}</a></p>
<p>{m.licenses_intro()}</p>

<ul>
  {#each licenses as { name, version, license, text } (`${name} ${version}`)}
    <li>
      <details>
        <summary>
          <span class="name">{name}</span>
          <span class="version">{[version, license].filter(Boolean).join(' · ')}</span>
        </summary>
        <p class="text" lang="en">{text}</p>
      </details>
    </li>
  {/each}
</ul>

<style>
  p {
    margin: 0 0 var(--space-2);
    font-size: var(--font-size-body);
    line-height: 1.45;
  }

  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li {
    border-block-start: 1px solid var(--line);
  }

  summary {
    box-sizing: border-box;
    min-block-size: 2.75rem;
    padding-block: 0.625rem;
    cursor: pointer;
  }

  .name {
    font-weight: var(--font-weight-strong);
    overflow-wrap: anywhere;
  }

  .version {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .text {
    font-size: var(--font-size-meta);
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }
</style>
