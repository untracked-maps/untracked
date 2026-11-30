<script lang="ts">
  import { type Observable, of } from 'rxjs';
  import { m } from '#i18n/messages';
  import Suggestion from '#libraries/design/suggestion.svelte';
  import type { CategoryChoice, CategoryKey } from '../../../../domain/categories';
  import CategoryDot from '../../../../ui/components/category-dot.svelte';
  import { nameIn } from '../../../../ui/components/category-names.presenter';

  type Props = {
    readonly named: Observable<CategoryKey | undefined>;
    readonly onChoose: (category: CategoryKey) => void;
    readonly onClear: () => void;
    readonly choice?: Observable<CategoryChoice>;
  };

  const NO_NAME_GIVEN: CategoryChoice = [];

  const { named, onChoose, onClear, choice = of(NO_NAME_GIVEN) }: Props = $props();

  const choose = (category: CategoryKey) => (): void => {
    onClear();
    onChoose(category);
  };
</script>

{#if $named !== undefined}
  <button type="button" onclick={choose($named)}>
    <Suggestion name={m.search_by_type_near_you({ types: nameIn($choice)($named) })} details={m.search_by_type_near_centre()}>
      {#snippet icon()}
        <CategoryDot category={$named} />
      {/snippet}
    </Suggestion>
  </button>
{/if}

<style>
  button {
    display: block;
    inline-size: 100%;
    padding: 0;
    cursor: pointer;
    background: none;
    border: 0;
  }

  button:focus-visible {
    outline-offset: -3px;
  }
</style>
