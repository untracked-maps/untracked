<script lang="ts">
  import { type Observable, of } from 'rxjs';
  import { m } from '#i18n/messages';
  import SuggestionButton from '#libraries/design/suggestion-button.svelte';
  import type { CategoryChoice } from '../../../../domain/categories';
  import CategoryDot from '../../../../ui/components/category-dot.svelte';
  import { nameIn } from '../../../../ui/components/category-names.presenter';
  import { zoneNameOf } from '../../../../ui/components/zone-names.presenter';
  import type { WallClock } from '../../domain/moments';
  import type { NamedCategory } from '../../domain/named-category';
  import { askedDetailsOf, askedTitleOf, isAsked } from '../components/named-title.presenter';

  type Props = {
    readonly named: Observable<NamedCategory | undefined>;
    readonly onChoose: (named: NamedCategory) => void;
    readonly onClear: () => void;
    readonly choice?: Observable<CategoryChoice>;
    readonly clock?: Observable<WallClock>;
  };

  const NO_NAME_GIVEN: CategoryChoice = [];

  const SUNDAY_MIDNIGHT: WallClock = { weekday: 0, minutes: 0 };

  const { named, onChoose, onClear, choice = of(NO_NAME_GIVEN), clock = of(SUNDAY_MIDNIGHT) }: Props = $props();

  const choose = (chosen: NamedCategory) => (): void => {
    onClear();
    onChoose(chosen);
  };

  const placeOf = (chosen: NamedCategory): string => {
    if ('zone' in chosen) {
      return zoneNameOf(chosen.zone);
    }
    return 'unknown' in chosen ? m.search_by_type_not_found({ lieu: chosen.unknown }) : m.search_by_type_near_centre();
  };

  const nameOf = (chosen: NamedCategory, given: CategoryChoice, now: WallClock): string => {
    const name = nameIn(given)(chosen.category);
    if (isAsked(chosen)) {
      return askedTitleOf(chosen, name, now);
    }
    return 'zone' in chosen || 'unknown' in chosen ? name : m.search_by_type_near_you({ types: name });
  };
</script>

{#if $named !== undefined}
  <SuggestionButton
    name={nameOf($named, $choice, $clock)}
    details={askedDetailsOf($named, placeOf($named))}
    onclick={choose($named)}
  >
    {#snippet icon()}
      <CategoryDot category={$named.category} />
    {/snippet}
  </SuggestionButton>
{/if}
