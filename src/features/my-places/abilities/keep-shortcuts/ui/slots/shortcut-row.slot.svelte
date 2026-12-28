<script lang="ts">
  import type { Observable } from 'rxjs';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import { longPress, type Vibrate } from '#libraries/design/long-press';
  import { menuBelow } from '#libraries/design/menu-below';
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { onceOnline } from '#libraries/network/when-online';
  import type { SavedPlace } from '../../../../domain/place-lists';
  import type { Shortcuts } from '../../../../domain/shortcuts';
  import type { ShortcutEdit } from '../../domain/keep-shortcuts';
  import type { WindowMode } from '../components/shortcuts.presenter';

  const loadShortcutRow = onceOnline(() => import('../components/shortcut-row.svelte'));

  type Props = {
    readonly shortcuts: Observable<Shortcuts>;
    readonly onEdit: (edit: ShortcutEdit) => void;
    readonly onOpen: (place: SavedPlace) => void;
    readonly onWindow: (mode: WindowMode) => void;
    readonly vibrate: Vibrate;
    readonly menu?: Closable | undefined;
  };

  const { shortcuts, onEdit, onOpen, onWindow, vibrate, menu = NEVER_ASKED }: Props = $props();
</script>

{#if $shortcuts !== undefined}
  <OnDemand load={loadShortcutRow}>
    {#snippet children({ default: ShortcutRow })}
      <ShortcutRow
        shortcuts={$shortcuts}
        {onEdit}
        {onOpen}
        {onWindow}
        {vibrate}
        press={longPress}
        place={menuBelow}
        menuClosable={menu}
      />
    {/snippet}
  </OnDemand>
{/if}
