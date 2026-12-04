<script lang="ts">
  import '#libraries/design/tokens.css';
  import type { PlaceList } from '../../../../domain/place-lists';

  type Props = {
    readonly list: PlaceList;
    readonly small?: boolean;
  };

  const { list, small = false }: Props = $props();

  const DRAWINGS = {
    heart:
      'M12 20.3l-1.3-1.2C6 14.9 3 12.2 3 8.9 3 6.2 5.1 4 7.8 4c1.5 0 3 .7 4.2 1.9C13.2 4.7 14.7 4 16.2 4 18.9 4 21 6.2 21 8.9c0 3.3-3 6-7.7 10.2z',
    star: 'M12 3.2l2.6 5.5 6 .7-4.5 4.1 1.2 5.9L12 16.4l-5.3 3 1.2-5.9L3.4 9.4l6-.7z'
  } as const;
</script>

<span class={['dot', small && 'small']} data-colour={list.colour}>
  {#if !small}
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill-rule="evenodd" d={DRAWINGS[list.icon]} />
    </svg>
  {/if}
</span>

<style>
  .dot {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 2.125rem;
    block-size: 2.125rem;
    border-radius: 50%;
  }

  .small {
    inline-size: 0.5rem;
    block-size: 0.5rem;
  }

  [data-colour="#D63A7A"] {
    background: rgb(214 58 122);
  }

  [data-colour="#E0862F"] {
    background: rgb(224 134 47);
  }

  [data-colour="#2A5BD7"] {
    background: rgb(42 91 215);
  }

  [data-colour="#1E8E3E"] {
    background: rgb(30 142 62);
  }

  [data-colour="#7A4FC4"] {
    background: rgb(122 79 196);
  }

  [data-colour="#0E8A94"] {
    background: rgb(14 138 148);
  }

  [data-colour="#C7972B"] {
    background: rgb(199 151 43);
  }

  [data-colour="#5F6B7A"] {
    background: rgb(95 107 122);
  }

  svg {
    inline-size: 1.125rem;
    block-size: 1.125rem;
    fill: rgb(255 255 255);
  }
</style>
