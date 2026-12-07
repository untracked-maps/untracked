<script lang="ts">
  import type { Mode } from '../../domain/mode';

  type Props = {
    readonly mode: Mode;
  };

  const { mode }: Props = $props();

  const drawings: Readonly<Record<Mode, string>> = {
    walk: 'M13.2 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM11 7h2.6l1.5 3.5 2.8 1.3-.7 1.5-3.2-1.5-.5-1.1-.9 3.6 2.5 2.6V22h-1.8v-4.5l-2.2-2.3-1 4.4L9.4 22H7.5l1.6-4.5 1.6-7-1.5.8V14H7.4v-3.8z',
    bike: 'M6 11a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 1.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8zM18 11a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 1.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8zM9.5 6h4v1.6h-1.4l1.4 3.4-1.5.6-.5-1.3-2.7 4.5-1.4-.8L10.6 8.6 9.5 7.6z',
    transit:
      'M7.5 3h9A2.5 2.5 0 0 1 19 5.5v9a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 14.5v-9A2.5 2.5 0 0 1 7.5 3zM7 6v4h10V6zm1.8 6.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm6.4 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM8 18h2l-1.5 3H6.5zm6 0h2l1.5 3h-2z',
    car: 'M7.3 5h9.4a1.6 1.6 0 0 1 1.5 1.1L19.8 11h.2a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1v1.5a1.5 1.5 0 0 1-3 0V18H8v1.5a1.5 1.5 0 0 1-3 0V18H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h.2l1.6-4.9A1.6 1.6 0 0 1 7.3 5zm.4 1.8L6.4 11h11.2l-1.3-4.2zM6.5 13a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm11 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z'
  };
</script>

<svg class="pictogram" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <path fill-rule="evenodd" d={drawings[mode]} />
</svg>

<style>
  .pictogram {
    flex: none;
    inline-size: 1.1875rem;
    block-size: 1.1875rem;
    fill: currentcolor;
    stroke: none;
  }
</style>
