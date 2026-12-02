<script lang="ts">
  import { type Observable, of } from 'rxjs';
  import { m } from '#i18n/messages';
  import SuggestionButton from '#libraries/design/suggestion-button.svelte';
  import type { CategoryChoice } from '../../../../domain/categories';
  import CategoryDot from '../../../../ui/components/category-dot.svelte';
  import { nameIn } from '../../../../ui/components/category-names.presenter';
  import { zoneNameOf } from '../../../../ui/components/zone-names.presenter';
  import type { NamedCategory } from '../../domain/named-category';

  type Props = {
    readonly named: Observable<NamedCategory | undefined>;
    readonly onChoose: (named: NamedCategory) => void;
    readonly onClear: () => void;
    readonly choice?: Observable<CategoryChoice>;
  };

  const NO_NAME_GIVEN: CategoryChoice = [];

  const { named, onChoose, onClear, choice = of(NO_NAME_GIVEN) }: Props = $props();

  const choose = (chosen: NamedCategory) => (): void => {
    onClear();
    onChoose(chosen);
  };

  const detailsOf = (chosen: NamedCategory): string => {
    if ('zone' in chosen) {
      return zoneNameOf(chosen.zone);
    }
    return 'unknown' in chosen ? m.search_by_type_not_found({ lieu: chosen.unknown }) : m.search_by_type_near_centre();
  };
</script>

{#if $named !== undefined}
  <SuggestionButton
    name={'zone' in $named || 'unknown' in $named
      ? nameIn($choice)($named.category)
      : m.search_by_type_near_you({ types: nameIn($choice)($named.category) })}
    details={detailsOf($named)}
    onclick={choose($named)}
  >
    {#snippet icon()}
      <CategoryDot category={$named.category} />
    {/snippet}
  </SuggestionButton>
{/if}
