<script lang="ts">
  import { map, type Observable, Subject, startWith, switchMap } from 'rxjs';
  import { m } from '#i18n/messages';
  import Button from '#libraries/design/button.svelte';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import WarningIcon from '#libraries/design/warning-icon.svelte';
  import '#libraries/design/tokens.css';
  import type { Installation, System } from '../../domain/install-app';
  import { type Guide, guideOf } from '../components/install-steps.presenter';

  type Props = {
    readonly explained: Observable<Installation>;
    readonly system: System;
    readonly hasPlaces: Observable<boolean>;
    readonly copyLink: () => Observable<unknown>;
    readonly closable?: Closable;
  };

  const { explained, system, hasPlaces, copyLink, closable = NEVER_ASKED }: Props = $props();

  const guide: Observable<Guide | undefined> = $derived(explained.pipe(map(({ way }) => guideOf(way, system))));

  const copies = new Subject<string>();

  const copying: Observable<string> = $derived(explained.pipe(switchMap(() => copies.pipe(startWith('')))));

  const copied = (): void => {
    copyLink().subscribe({
      next: () => copies.next(m.install_steps_copied()),
      error: () => copies.next(m.share_link_not_copied())
    });
  };
</script>

{#if $guide !== undefined}
  <DialogButton
    title={$guide.title}
    description={$guide.subtitle}
    closeLabel={m.install_steps_close()}
    trigger="none"
    openings={explained}
    {closable}
  >
    {#if $guide.elsewhere === undefined}
      <ol>
        {#each $guide.steps as step (step)}
          <li>
            <span>
              {#each step as { text, strong } (text)}
                {#if strong}
                  <strong>{text}</strong>
                {:else}
                  {text}
                {/if}
              {/each}
            </span>
          </li>
        {/each}
      </ol>
    {:else}
      <p>{$guide.elsewhere}</p>
      <Button tone="strong" onclick={copied}>{m.install_steps_copy()}</Button>
      <p role="status">{$copying}</p>
    {/if}
    {#if $guide.losesPlaces && $hasPlaces}
      <p class="warning"><WarningIcon />{m.install_steps_places()}</p>
    {/if}
  </DialogButton>
{/if}

<style>
  ol {
    display: grid;
    gap: var(--space-3);
    padding: 0;
    margin: 0;
    list-style: none;
    counter-reset: step;
  }

  li {
    display: grid;
    grid-template-columns: 1.75rem minmax(0, 1fr);
    gap: var(--space-3);
    align-items: center;
    counter-increment: step;
  }

  li::before {
    display: grid;
    place-items: center;
    block-size: 1.75rem;
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    content: counter(step);
    background: var(--accent-soft);
    border-radius: 50%;
  }

  p {
    margin: 0;
  }

  [role="status"]:empty {
    margin-block-start: calc(-1 * var(--space-4));
  }

  .warning {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--space-2);
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }
</style>
