<script lang="ts">
  import LineIcon from '#libraries/design/line-icon.svelte';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject } from 'rxjs';
  import { m } from '#i18n/messages';

  type Props = {
    readonly onMake: (name: string) => string | undefined;
    readonly id?: string | undefined;
    readonly closesDialog?: boolean;
    readonly renaming?: { readonly name: string; readonly label: string } | undefined;
  };

  const { id, onMake, closesDialog = false, renaming }: Props = $props();

  const uid = $props.id();

  const LONGEST_NAME = 40;

  type Submitting = SubmitEvent & { readonly currentTarget: HTMLFormElement };

  const refusal = new BehaviorSubject<string | undefined>(undefined);

  const made = (event: Submitting): void => {
    const name = String(new FormData(event.currentTarget).get('name')).trim();
    const refused = name === '' ? m.save_place_name_missing() : onMake(name);
    if (refused !== undefined || !closesDialog) {
      event.preventDefault();
    }
    refusal.next(refused);
    if (refused === undefined && renaming === undefined) {
      event.currentTarget.reset();
    }
  };
</script>

<form {id} class={renaming === undefined ? 'making' : 'renaming'} method={closesDialog ? 'dialog' : undefined} onsubmit={made}>
  <label for="{uid}-name" class="label">{renaming?.label ?? m.save_place_new_list_name()}</label>
  <input
    id="{uid}-name"
    name="name"
    type="text"
    maxlength={LONGEST_NAME}
    value={renaming?.name}
    placeholder={renaming === undefined ? m.save_place_new_list() : undefined}
    autocomplete="off"
    aria-invalid={$refusal !== undefined}
    aria-describedby={$refusal === undefined ? undefined : `${uid}-refusal`}
    oninput={(): void => refusal.next(undefined)}
  />
  {#if renaming === undefined}
    <button type="submit">{m.save_place_create()}</button>
  {:else}
    <LineIcon drawing="edit" />
  {/if}
  <p id="{uid}-refusal" class="refusal" aria-live="polite">{$refusal ?? ''}</p>
</form>

<style>
  form {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
  }

  .making {
    column-gap: var(--space-2);
    min-block-size: 3.125rem;
    border-block-end: 1px solid var(--line);
  }

  .label {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  input {
    box-sizing: border-box;
    inline-size: 100%;
    min-inline-size: 0;
    padding: 0.625rem 0;
    font: inherit;
    font-size: 1rem;
    color: var(--text);
    background: none;
    border: 0;
  }

  .renaming input {
    grid-area: 1 / 1 / auto / -1;
    padding: 0.625rem 2.625rem 0.625rem 0.75rem;
    font-size: 1.25rem;
    font-weight: var(--font-weight-bold);
    background: var(--surface-sunken);
    border-radius: 0.75rem;
  }

  .renaming :global(svg) {
    grid-area: 1 / 2;
    inline-size: 1.125rem;
    block-size: 1.125rem;
    margin-inline-end: 0.75rem;
    color: var(--text-muted);
    pointer-events: none;
  }

  button {
    min-block-size: 2.75rem;
    padding: 0;
    font: inherit;
    font-size: 1rem;
    font-weight: var(--font-weight-medium);
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .refusal {
    grid-column: 1 / -1;
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--closed);
  }
</style>
