<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import Button from '#libraries/design/button.svelte';
  import Floating from '#libraries/design/floating.svelte';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly offered: Observable<boolean>;
    readonly onUpdate: () => void;
  };

  const { offered, onUpdate }: Props = $props();
</script>

<div role="status">
  {#if $offered}
    <Floating tone="inverse">
      <div class="banner">
        <p>{m.update_available()}</p>
        <Button tone="strong" onclick={onUpdate}>{m.update_now()}</Button>
      </div>
    </Floating>
  {/if}
</div>

<style>
  [role="status"] {
    max-inline-size: 23.75rem;
  }

  .banner {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-3);
    align-items: center;
    justify-content: space-between;
  }

  p {
    margin: 0;
    font-weight: var(--font-weight-strong);
  }
</style>
