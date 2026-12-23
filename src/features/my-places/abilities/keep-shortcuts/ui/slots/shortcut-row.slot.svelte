<script lang="ts">
  import type { Observable } from 'rxjs';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import { longPress, type Vibrate } from '#libraries/design/long-press';
  import { menuPlace } from '#libraries/design/menu-place';
  import { whenOnline } from '#libraries/network/when-online';
  import type { SavedPlace } from '../../../../domain/place-lists';
  import type { Shortcuts } from '../../../../domain/shortcuts';
  import type { ShortcutEdit } from '../../domain/keep-shortcuts';
  import type { WindowMode } from '../components/shortcuts.presenter';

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
  {#await whenOnline(() => import('../components/shortcut-row.svelte')) then { default: ShortcutRow }}
    <ShortcutRow
      shortcuts={$shortcuts}
      {onEdit}
      {onOpen}
      {onWindow}
      {vibrate}
      press={longPress}
      place={menuPlace}
      menuClosable={menu}
    />
  {/await}
{/if}
