<script lang="ts">
  type Props = {
    readonly reference: string;
    readonly name: string;
    readonly colour: string;
    readonly textColour: string;
    readonly round?: boolean;
    readonly small?: boolean;
  };

  const { reference, name, colour, textColour, round = false, small = false }: Props = $props();

  const coloured = (badge: HTMLElement): void => {
    badge.style.setProperty('background-color', colour);
    badge.style.setProperty('color', textColour);
  };
</script>

<span class={['badge', small && 'small', round && 'round']} role="img" aria-label={name} {@attach coloured}>{reference}</span>

<style>
  .badge {
    display: inline-grid;
    place-items: center;
    min-inline-size: 1.625rem;
    block-size: 1.5rem;
    padding: 0 0.4375rem;
    font-size: 0.8125rem;
    font-weight: 700;
    line-height: 1;
    white-space: nowrap;
    border-radius: 0.4375rem;
  }

  .badge.small {
    min-inline-size: 1.375rem;
    block-size: 1.25rem;
    padding: 0 0.375rem;
    font-size: 0.75rem;
  }

  .badge.round {
    inline-size: 1.625rem;
    min-inline-size: 1.625rem;
    block-size: 1.625rem;
    padding: 0;
    border-radius: 50%;
  }

  .badge.small.round {
    inline-size: 1.25rem;
    min-inline-size: 1.25rem;
    block-size: 1.25rem;
  }
</style>
