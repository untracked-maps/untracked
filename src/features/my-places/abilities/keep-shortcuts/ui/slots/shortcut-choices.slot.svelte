<script lang="ts">
  import type { Observable } from 'rxjs';
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { onceOnline } from '#libraries/network/when-online';
  import type { SavedPlace } from '../../../../domain/place-lists';
  import type { Shortcuts } from '../../../../domain/shortcuts';
  import type { ShortcutEdit } from '../../domain/keep-shortcuts';

  const loadShortcutChoices = onceOnline(() => import('../components/shortcut-choices.svelte'));

  type Props = {
    readonly place: SavedPlace;
    readonly shortcuts: Observable<Shortcuts>;
    readonly dialog: string;
    readonly onEdit: (edit: ShortcutEdit) => void;
    readonly onOther: (place: SavedPlace) => void;
  };

  const { place, shortcuts, dialog, onEdit, onOther }: Props = $props();
</script>

{#if $shortcuts !== undefined}
  <OnDemand load={loadShortcutChoices}>
    {#snippet children({ default: ShortcutChoices })}
      <ShortcutChoices {place} shortcuts={$shortcuts} {dialog} {onEdit} {onOther} />
    {/snippet}
  </OnDemand>
{/if}
