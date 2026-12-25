<script lang="ts">
  import { combineLatest, from, map, type Observable, of, switchMap } from 'rxjs';
  import { m } from '#i18n/messages';
  import SuggestionButton from '#libraries/design/suggestion-button.svelte';
  import { whenOnline } from '#libraries/network/when-online';
  import { type CategoryChoice, MY_PLACES } from '../../../../domain/categories';
  import CategoryDot from '../../../../ui/components/category-dot.svelte';
  import { nameIn } from '../../../../ui/components/category-names.presenter';
  import { zoneNameOf } from '../../../../ui/components/zone-names.presenter';
  import type { WallClock } from '../../domain/moments';
  import type { Named, NamedCategory } from '../../domain/named-category';
  import { isAsked } from '../components/asked.presenter';

  type Props = {
    readonly named: Observable<Named | undefined>;
    readonly onChoose: (named: Named) => void;
    readonly onClear: () => void;
    readonly choice?: Observable<CategoryChoice>;
    readonly clock?: Observable<WallClock>;
  };

  type Row = {
    readonly chosen: Named;
    readonly name: string;
    readonly details: string;
  };

  const NO_NAME_GIVEN: CategoryChoice = [];

  const SUNDAY_MIDNIGHT: WallClock = { weekday: 0, minutes: 0 };

  const { named, onChoose, onClear, choice = of(NO_NAME_GIVEN), clock = of(SUNDAY_MIDNIGHT) }: Props = $props();

  const choose = (chosen: Named) => (): void => {
    onClear();
    onChoose(chosen);
  };

  const placeOf = (chosen: NamedCategory): string => {
    if ('zone' in chosen) {
      return zoneNameOf(chosen.zone);
    }
    return 'unknown' in chosen ? m.search_by_type_not_found({ lieu: chosen.unknown }) : m.search_by_type_near_centre();
  };

  const askedRowOf = (chosen: NamedCategory, name: string, now: WallClock): Observable<Row> =>
    from(whenOnline(() => import('../components/named-title.presenter'))).pipe(
      map(({ askedTitleOf, askedDetailsOf }) => ({
        chosen,
        name: askedTitleOf(chosen, name, now),
        details: askedDetailsOf(chosen, placeOf(chosen))
      }))
    );

  const rowOf = (chosen: Named | undefined, given: CategoryChoice, now: WallClock): Observable<Row | undefined> => {
    if (chosen === undefined) {
      return of(undefined);
    }
    const name = nameIn(given)(chosen.category);
    if (chosen.category === MY_PLACES) {
      return of({ chosen, name, details: m.search_by_type_my_places() });
    }
    if (isAsked(chosen)) {
      return askedRowOf(chosen, name, now);
    }
    const shown = 'zone' in chosen || 'unknown' in chosen ? name : m.search_by_type_near_you({ types: name });
    return of({ chosen, name: shown, details: placeOf(chosen) });
  };

  const row = $derived(combineLatest([named, choice, clock]).pipe(switchMap((asked) => rowOf(...asked))));
</script>

{#if $row !== undefined}
  <SuggestionButton name={$row.name} details={$row.details} onclick={choose($row.chosen)}>
    {#snippet icon()}
      <span class="dot-place"><CategoryDot category={$row.chosen.category} /></span>
    {/snippet}
  </SuggestionButton>
{/if}

<style>
  .dot-place {
    display: contents;
  }

  .dot-place > :global(.dot:not([data-category="my-places"])) {
    inline-size: 0.75rem;
    block-size: 0.75rem;
  }
</style>
