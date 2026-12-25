<script lang="ts">
  import type { ListKey, RowKey } from '../../domain/categories';
  import './category-colours.css';

  type Props = {
    readonly category: ListKey | RowKey;
  };

  const { category }: Props = $props();
</script>

<span class="dot" data-category={category} aria-hidden="true"></span>

<style>
  .dot {
    display: block;
    flex-shrink: 0;
    inline-size: 0.625rem;
    block-size: 0.625rem;
    background: var(--category-colour);
    border-radius: 50%;
  }

  .dot[data-category="my-places"] {
    inline-size: 0.9375rem;
    block-size: 0.9375rem;
    border-radius: 0;
    mask:
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 20.3l-1.3-1.2C6 14.9 3 12.2 3 8.9 3 6.2 5.1 4 7.8 4c1.5 0 3 .7 4.2 1.9C13.2 4.7 14.7 4 16.2 4 18.9 4 21 6.2 21 8.9c0 3.3-3 6-7.7 10.2z'/%3E%3C/svg%3E")
      center / contain no-repeat;
  }
</style>
