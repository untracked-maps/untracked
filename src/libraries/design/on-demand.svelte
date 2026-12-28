<script lang="ts" generics="Loaded">
  import { BehaviorSubject, catchError, from, map, type Observable, of, startWith, switchMap } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import Button from './button.svelte';
  import './sheet-action.css';
  import './tokens.css';

  type Props = {
    readonly load: () => Promise<Loaded>;
    readonly children: Snippet<[Loaded]>;
    readonly otherwise?: Snippet;
    readonly look?: 'card' | 'tile' | 'none';
  };

  type Shown = { readonly kind: 'awaited' } | { readonly kind: 'missed' } | { readonly kind: 'here'; readonly loaded: Loaded };

  const { load, children, otherwise, look = 'card' }: Props = $props();

  const asked = new BehaviorSubject<undefined>(undefined);

  const shown: Observable<Shown> = asked.pipe(
    switchMap(() =>
      from(load()).pipe(
        map((loaded): Shown => ({ kind: 'here', loaded })),
        catchError(() => of<Shown>({ kind: 'missed' })),
        startWith<Shown>({ kind: 'awaited' })
      )
    )
  );

  const retry = (): void => asked.next(undefined);
</script>

{#if $shown.kind === 'here'}
  {@render children($shown.loaded)}
{:else if otherwise !== undefined}
  {@render otherwise()}
{:else if $shown.kind === 'missed' && look === 'tile'}
  <button type="button" class="sheet-action" aria-label={`${m.load_missed()} ${m.load_retry()}`} onclick={retry}>
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 3.5v4h-4" />
    </svg>
    {m.load_retry()}
  </button>
{:else if $shown.kind === 'missed' && look === 'card'}
  <div class="missed" role="alert">
    <p>{m.load_missed()}</p>
    <Button onclick={retry}>{m.load_retry()}</Button>
  </div>
{/if}

<style>
  .missed {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-3);
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) var(--space-4);
    font-size: var(--font-size-body);
    color: var(--text);
    pointer-events: auto;
    background: var(--surface);
    border-radius: var(--radius-m);
  }

  .sheet-action {
    inline-size: 100%;
    color: var(--accent);
    background: var(--surface-action);
  }

  p {
    margin: 0;
  }
</style>
