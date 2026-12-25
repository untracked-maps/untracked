<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import Button from '#libraries/design/button.svelte';
  import Floating from '#libraries/design/floating.svelte';
  import InstallIcon from '#libraries/design/install-icon.svelte';
  import LockIcon from '#libraries/design/lock-icon.svelte';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly welcome: Observable<boolean>;
    readonly privacyHref: string;
    readonly onAcknowledge: () => void;
    readonly ready: boolean;
    readonly onInstall?: (() => void) | undefined;
  };

  const { welcome, privacyHref, onAcknowledge, ready, onInstall }: Props = $props();

  const uid = $props.id();
</script>

{#if $welcome}
  <section aria-labelledby="{uid}-title" data-offers-install={onInstall === undefined ? undefined : true}>
    <Floating>
      <h2 id="{uid}-title"><LockIcon />{m.welcome_title()}</h2>
      <p>{m.welcome_text()}</p>
      <ul>
        <li>{m.welcome_no_tracker()}</li>
        <li>{m.welcome_no_cookie()}</li>
        <li>{m.welcome_open_source()}</li>
      </ul>
      <div class={['actions', onInstall !== undefined && 'halves']}>
        {#if onInstall === undefined}
          <p class="more">{m.welcome_learn_more()} <a href={privacyHref}>{m.privacy_title()}</a></p>
          <Button tone="strong" onclick={onAcknowledge} disabled={!ready}>{m.welcome_acknowledge()}</Button>
        {:else}
          <Button onclick={onAcknowledge}>{m.install_reminder_later()}</Button>
          <Button tone="strong" onclick={onInstall}><InstallIcon />{m.install_app()}</Button>
        {/if}
      </div>
    </Floating>
  </section>
{/if}

<style>
  section {
    display: flex;
    flex-direction: column;
    inline-size: 100%;
    max-inline-size: 26.25rem;
    max-block-size: 100%;
  }

  :global(:root[data-welcomed]) section {
    display: none;
  }

  section > :global(*) {
    min-block-size: 0;
    padding: var(--space-4);
    overflow-y: auto;
    line-height: 1.4;
    border-radius: var(--radius-l);
  }

  h2 {
    display: flex;
    gap: 0.625rem;
    align-items: center;
    margin-block-end: 0.375rem;
    font-size: 1.03125rem;
    font-weight: var(--font-weight-bold);
    line-height: 1.4;
    color: var(--text);
  }

  h2 :global(svg) {
    inline-size: 1.5rem;
    block-size: 1.5rem;
    color: var(--accent);
    stroke-width: 1.9;
  }

  p {
    margin: 0;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    padding: 0;
    margin: 0.625rem 0 var(--space-3);
    list-style: none;
  }

  li {
    padding: 0.3125rem 0.625rem;
    font-size: 0.8125rem;
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 12%, var(--surface));
    border-radius: var(--radius-s);
  }

  .actions {
    position: sticky;
    inset-block-end: calc(-1 * var(--space-4));
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-1);
    align-items: center;
    justify-content: space-between;
    padding-block-end: var(--space-4);
    margin-block-end: calc(-1 * var(--space-4));
    background: var(--surface);
  }

  .halves {
    flex-wrap: nowrap;
    gap: 0.625rem;
  }

  .halves :global(button) {
    display: inline-flex;
    flex: 1;
    gap: var(--space-2);
    align-items: center;
    justify-content: center;
    min-block-size: 2.75rem;
    padding: 0 var(--space-2);
  }

  .halves :global(button:first-child) {
    background: var(--surface-sunken);
  }

  .halves :global(svg) {
    flex: none;
    inline-size: 1.1875rem;
    block-size: 1.1875rem;
  }

  .more {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .more a {
    font-weight: var(--font-weight-strong);
  }

  @media (width >= 700px), (width >= 560px) and (orientation: landscape) {
    section {
      inline-size: 23.75rem;
    }
  }

  @media (width <= 36rem) and (height <= 40rem) {
    ul {
      display: none;
    }

    .actions {
      margin-block-start: var(--space-3);
    }
  }
</style>
