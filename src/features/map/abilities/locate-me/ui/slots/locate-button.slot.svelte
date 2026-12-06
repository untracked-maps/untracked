<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import IconButton from '#libraries/design/icon-button.svelte';
  import LocateIcon from '#libraries/design/locate-icon.svelte';
  import '#libraries/design/tokens.css';
  import type { Followed } from '../../domain/follow-visitor';
  import { isFollowed, type LocateMeStatus } from '../../domain/locate-me';

  type Props = {
    readonly status: Observable<LocateMeStatus>;
    readonly onLocate: () => void;
    readonly ready?: boolean;
  };

  const { status, onLocate, ready = true }: Props = $props();

  type Told = 'locating' | 'located' | 'permission-denied' | 'position-unavailable';

  const MESSAGES: Readonly<Record<Told, () => string>> = {
    locating: m.locate_me_locating,
    located: m.locate_me_located,
    'permission-denied': m.locate_me_permission_denied,
    'position-unavailable': m.locate_me_position_unavailable
  };

  const isTold = (kind: LocateMeStatus['kind'] | undefined): kind is Told =>
    kind !== undefined && kind !== 'quiet' && kind !== 'following';

  const followedIcon = (turn: Followed['turn']): 'following' | 'turned' => (turn === 'heading' ? 'turned' : 'following');

  const icon = $derived($status !== undefined && isFollowed($status) ? followedIcon($status.turn) : 'still');

  const LABELS = { still: m.locate_me, following: m.locate_me_turn, turned: m.locate_me_north } as const;
</script>

<div>
  <p role="status" class={{ unseen: $status?.kind === 'located' }}>
    {#if isTold($status?.kind)}
      {MESSAGES[$status.kind]()}
    {/if}
  </p>
  <IconButton label={LABELS[icon]()} onclick={onLocate} disabled={!ready}><LocateIcon state={icon} /></IconButton>
</div>

<style>
  div {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    justify-content: flex-end;
  }

  p {
    position: relative;
    max-inline-size: 22rem;
    padding: var(--space-2) var(--space-3);
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text);
    pointer-events: auto;
    background: var(--surface);
    border-radius: var(--radius-m);
    box-shadow: var(--shadow-float);
  }

  p:empty {
    padding: 0;
    box-shadow: none;
  }

  .unseen {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    padding: 0;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }
</style>
