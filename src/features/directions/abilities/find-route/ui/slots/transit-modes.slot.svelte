<script lang="ts">
  import { m } from '#i18n/messages';
  import TogglePills from '#libraries/design/toggle-pills.svelte';
  import type { LineKind } from '../../domain/itinerary';
  import { LINE_KINDS } from '../../domain/line-kinds';

  type Props = {
    readonly chosen: readonly LineKind[];
    readonly onKind: (kind: LineKind) => void;
  };

  const { chosen, onKind }: Props = $props();

  const names: Readonly<Record<LineKind, () => string>> = {
    subway: m.directions_transit_mode_subway,
    rail: m.directions_transit_mode_rail,
    tram: m.directions_transit_mode_tram,
    bus: m.directions_transit_mode_bus
  };

  const options = $derived(LINE_KINDS.map((value) => ({ value, label: names[value]() })));
</script>

<TogglePills
  legend={m.directions_transit_modes()}
  {options}
  {chosen}
  lastNote={m.directions_transit_modes_last()}
  onToggle={onKind}
/>
