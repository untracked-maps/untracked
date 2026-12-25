<script lang="ts">
  import { m } from '#i18n/messages';
  import RadioRow from '#libraries/design/radio-row.svelte';
  import { BIKES, type Bike } from '../../../../domain/bike';

  type Props = {
    readonly bike: Bike;
    readonly onBike: (bike: Bike) => void;
  };

  const { bike, onBike }: Props = $props();

  const names: Readonly<Record<Bike, () => string>> = {
    regular: m.directions_bike_regular,
    electric: m.directions_bike_electric,
    shared: m.directions_bike_shared
  };

  const options = $derived(BIKES.map((value) => ({ value, label: names[value]() })));

  const uid = $props.id();
</script>

<RadioRow legend={m.directions_bike_type()} name="{uid}-bike" look="pills" {options} selected={bike} onSelect={onBike} />
