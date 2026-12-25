<script lang="ts">
  import { m } from '#i18n/messages';
  import { localizeHref } from '#i18n/runtime';
  import '#libraries/design/form-controls.css';
  import '#libraries/design/tokens.css';

  const title = `${m.openstreetmap_title()} · ${m.app_name()}`;
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<h1>{m.openstreetmap_title()}</h1>
<p>{m.openstreetmap_text()}</p>
<div class="answers">
  <a class="main-action" href={localizeHref('/?openstreetmap=granted')} data-sveltekit-reload>{m.openstreetmap_continue()}</a>
  <a class="cancel" href={localizeHref('/?openstreetmap=denied')} data-sveltekit-reload>{m.openstreetmap_cancel()}</a>
</div>

<style>
  .answers {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
  }

  a {
    display: inline-grid;
    place-items: center;
    min-block-size: 2.75rem;
    text-decoration: none;
  }

  .cancel {
    padding: 0 var(--space-4);
    font-weight: var(--font-weight-strong);
    color: var(--text);
    background: var(--surface-sunken);
    border-radius: var(--radius-full);
  }
</style>
