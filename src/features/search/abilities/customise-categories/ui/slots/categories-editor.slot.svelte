<script lang="ts">
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { onceOnline } from '#libraries/network/when-online';
  import '#libraries/design/tokens.css';
  import { type Observable, of } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import type { CategoryChoice } from '../../../../domain/categories';
  import type { CategoryEdit } from '../../domain/customise-categories';

  const loadCategoryEditor = onceOnline(() => import('../components/category-editor.svelte'));

  type Props = {
    readonly id: string;
    readonly choice: Observable<CategoryChoice>;
    readonly onEdit: (edit: CategoryEdit) => void;
    readonly onTell: (text: string) => void;
    readonly open?: Observable<boolean> | undefined;
    readonly closable?: Closable;
    readonly notice?: Snippet | undefined;
  };

  const { id, choice, onEdit, onTell, open = of(false), closable = NEVER_ASKED, notice }: Props = $props();
</script>

<DialogButton
  {id}
  trigger="none"
  title={m.customise_categories_title()}
  description={m.customise_categories_intro()}
  closeLabel={m.customise_categories_close()}
  {closable}
>
  {#if $open}
    <OnDemand load={loadCategoryEditor}>
      {#snippet children({ default: CategoryEditor })}
        <CategoryEditor {choice} {onEdit} {onTell} />
      {/snippet}
    </OnDemand>
    {#if notice !== undefined}
      <div class="notice" data-window-notice>
        <div>{@render notice()}</div>
      </div>
    {/if}
  {/if}
</DialogButton>

<style>
  .notice {
    position: sticky;
    inset-block-end: max(var(--edge), env(safe-area-inset-bottom));
    z-index: 1;
    block-size: 0;
    margin-block-start: calc(var(--space-4) * -1);
  }

  .notice > div {
    position: absolute;
    inset: auto 0 0;
  }
</style>
