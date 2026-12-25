<script lang="ts">
  import type { Mode } from '../../domain/mode';

  type Props = {
    readonly mode: Mode;
  };

  type Drawing = { readonly lines: string; readonly dots: string };

  const { mode }: Props = $props();

  const drawings: Readonly<Record<Mode, Drawing>> = {
    walk: {
      lines: 'm9.5 21 2.2-7 2.6 2.6V21M7.5 12.5 10 8.4l3.4.4 1.9 3 2.7 1.2M11.7 14l-.9-4.7',
      dots: 'M13 2.6a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z'
    },
    bike: {
      lines:
        'M5.8 12.4a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2zM18.2 12.4a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2zM5.8 16l4-7.2h5.8L18.2 16M9.8 8.8l3.6 7.2H5.8M13.6 5.6h2.6',
      dots: ''
    },
    transit: {
      lines:
        'M9 3h6a3.5 3.5 0 0 1 3.5 3.5V13a3.5 3.5 0 0 1-3.5 3.5H9A3.5 3.5 0 0 1 5.5 13V6.5A3.5 3.5 0 0 1 9 3zM5.5 10h13M8 20.5l2-3.6M16 20.5l-2-3.6',
      dots: 'M9 12.5a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8zM15 12.5a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8z'
    },
    car: {
      lines: 'M5 16.5V12l1.8-4.6A2 2 0 0 1 8.7 6h6.6a2 2 0 0 1 1.9 1.4L19 12v4.5M3.5 12.5h17v4.5h-17zM6 17v2.2M18 17v2.2',
      dots: 'M7.5 13.8a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8zM16.5 13.8a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8z'
    }
  };
</script>

<svg class="pictogram" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <path d={drawings[mode].lines} />
  <path class="dots" d={drawings[mode].dots} />
</svg>

<style>
  .pictogram {
    flex: none;
    inline-size: 1.125rem;
    block-size: 1.125rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .dots {
    fill: currentcolor;
    stroke: none;
  }
</style>
