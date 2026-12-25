<script lang="ts">
  import '#libraries/design/tokens.css';
  import { pictogramPath } from '#libraries/place-dots/place-dot';

  type Props = {
    readonly list: { readonly icon: string; readonly colour: string };
    readonly small?: boolean;
    readonly look?: 'disc' | 'drawing' | 'chosen';
  };

  const { list, small = false, look = 'disc' }: Props = $props();
</script>

<span class={['dot', small && 'small', look]} data-colour={list.colour}>
  {#if !small}
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill-rule="evenodd" d={pictogramPath(list.icon)} />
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

  .disc,
  .chosen {
    background: var(--list-colour);
  }

  [data-colour="#D63A7A"] {
    --list-colour: rgb(214 58 122);
  }

  [data-colour="#E0862F"] {
    --list-colour: rgb(224 134 47);
  }

  [data-colour="#2A5BD7"] {
    --list-colour: rgb(42 91 215);
  }

  [data-colour="#1E8E3E"] {
    --list-colour: rgb(30 142 62);
  }

  [data-colour="#7A4FC4"] {
    --list-colour: rgb(122 79 196);
  }

  [data-colour="#0E8A94"] {
    --list-colour: rgb(14 138 148);
  }

  [data-colour="#C7972B"] {
    --list-colour: rgb(199 151 43);
  }

  [data-colour="#5F6B7A"] {
    --list-colour: rgb(95 107 122);
  }

  svg {
    inline-size: 53%;
    block-size: 53%;
    fill: rgb(255 255 255);
  }

  .chosen {
    box-shadow:
      0 0 0 3px var(--surface),
      0 0 0 5px var(--list-colour);
  }

  :is(.drawing, .chosen) svg {
    inline-size: 1.5rem;
    block-size: 1.5rem;
    stroke: var(--text);
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .drawing svg {
    fill: var(--list-colour);
  }
</style>
