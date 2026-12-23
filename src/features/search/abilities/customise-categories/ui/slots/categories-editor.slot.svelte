<script lang="ts">
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import { whenOnline } from '#libraries/network/when-online';
  import '#libraries/design/tokens.css';
  import { type Observable, of } from 'rxjs';
  import { m } from '#i18n/messages';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import type { CategoryChoice } from '../../../../domain/categories';
  import type { CategoryEdit } from '../../domain/customise-categories';

  type Props = {
    readonly id: string;
    readonly choice: Observable<CategoryChoice>;
    readonly onEdit: (edit: CategoryEdit) => void;
    readonly onTell: (text: string) => void;
    readonly open?: Observable<boolean> | undefined;
    readonly closable?: Closable;
  };

  const { id, choice, onEdit, onTell, open = of(false), closable = NEVER_ASKED }: Props = $props();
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
    {#await whenOnline(() => import('../components/category-editor.svelte')) then { default: CategoryEditor }}
      <CategoryEditor {choice} {onEdit} {onTell} />
    {/await}
  {/if}
</DialogButton>
